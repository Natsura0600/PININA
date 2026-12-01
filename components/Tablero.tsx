"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import PanelNav from "./PanelNav";
import Mostrador from "./Mostrador";
import type { Pedido } from "@/lib/orders";

type Estado = Pedido["estado"];
type Datos = { pedidos: Pedido[]; local: { abierto: boolean; modo: "auto" | "abierto" | "cerrado"; texto: string }; bot: boolean };

const money = (n: number) => "$" + n.toLocaleString("es-AR");
const COLS: { id: string; titulo: string; estados: Estado[] }[] = [
  { id: "pago", titulo: "Pagos", estados: ["esperando_pago"] },
  { id: "cocina", titulo: "En cocina", estados: ["preparando"] },
  { id: "listos", titulo: "Listos / en camino", estados: ["listo", "en_camino"] },
  { id: "fin", titulo: "Cerrados", estados: ["entregado", "cancelado"] },
];
const ACTIVOS: Estado[] = ["esperando_pago", "preparando", "listo", "en_camino"];
const BORDE: Record<Estado, string> = {
  esperando_pago: "border-l-sol", preparando: "border-l-green-600", listo: "border-l-azul", en_camino: "border-l-azul",
  entregado: "border-l-gray-300", cancelado: "border-l-gray-300",
};

function hace(t: string, ahora: number) {
  const m = Math.max(0, Math.floor((ahora - new Date(t).getTime()) / 60000));
  return { m, txt: m < 1 ? "recién" : m < 60 ? `hace ${m} min` : `hace ${Math.floor(m / 60)} h ${m % 60} min` };
}

export default function Tablero() {
  const router = useRouter();
  const [d, setD] = useState<Datos | null>(null);
  const [ahora, setAhora] = useState(() => Date.now());
  const [sonido, setSonido] = useState(false);
  const [col, setCol] = useState("cocina");
  const [soloCocina, setSoloCocina] = useState(false);
  const [buscar, setBuscar] = useState("");
  const [mostrador, setMostrador] = useState(false);
  const [offline, setOffline] = useState(false);
  const [aviso, setAviso] = useState("");
  const conocidos = useRef<Set<number> | null>(null);
  const actx = useRef<AudioContext | null>(null);
  const sonidoRef = useRef(false);
  useEffect(() => { sonidoRef.current = sonido; }, [sonido]);

  const ding = useCallback(() => {
    if (!sonidoRef.current) return;
    actx.current ??= new AudioContext();
    const a = actx.current;
    [0, 0.18, 0.36].forEach((t, i) => {
      const o = a.createOscillator(), g = a.createGain();
      o.type = "triangle"; o.frequency.value = [880, 1175, 1568][i];
      g.gain.setValueAtTime(0.0001, a.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.4, a.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + t + 0.3);
      o.connect(g).connect(a.destination); o.start(a.currentTime + t); o.stop(a.currentTime + t + 0.32);
    });
  }, []);

  const cargar = useCallback(async () => {
    try {
      const r = await fetch("/api/panel/orders", { cache: "no-store" });
      if (r.status === 401) { router.replace("/panel/login"); return; }
      if (!r.ok) throw new Error();
      const nuevo: Datos = await r.json();
      const ids = new Set(nuevo.pedidos.map((p) => p.id));
      if (conocidos.current) {
        const hayNuevo = [...ids].some((id) => !conocidos.current!.has(id));
        if (hayNuevo) { ding(); document.title = "🔔 Nuevo pedido · Pinina"; }
      }
      conocidos.current = ids;
      setD(nuevo); setOffline(false);
    } catch { setOffline(true); }
  }, [ding, router]);

  useEffect(() => {
    const t0 = setTimeout(cargar, 0);
    const t = setInterval(() => { if (!document.hidden) cargar(); setAhora(Date.now()); }, 5000);
    const vis = () => { if (!document.hidden) { document.title = "Panel · Pinina"; cargar(); } };
    document.addEventListener("visibilitychange", vis);
    return () => { clearTimeout(t0); clearInterval(t); document.removeEventListener("visibilitychange", vis); };
  }, [cargar]);

  function toast(t: string) { setAviso(t); setTimeout(() => setAviso(""), 2500); }

  async function estado(id: number, e: Estado) {
    const r = await fetch("/api/panel/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, estado: e }) });
    if (!r.ok) toast((await r.json().catch(() => ({}))).error || "No se pudo actualizar");
    cargar();
  }
  async function ajuste(body: object) {
    await fetch("/api/panel/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    cargar();
  }

  const pedidos = (d?.pedidos ?? []).filter((p) => {
    const q = buscar.trim().toLowerCase().replace(/^#/, "");
    return !q || String(p.id) === q || p.nombre.toLowerCase().includes(q);
  });
  const activos = (d?.pedidos ?? []).filter((p) => ACTIVOS.includes(p.estado)).length;
  const esperando = (d?.pedidos ?? []).filter((p) => p.estado === "esperando_pago").length;
  const entregados = (d?.pedidos ?? []).filter((p) => p.estado === "entregado").length;

  const modoTxt = d?.local.modo === "auto" ? "Local: automático" : d?.local.modo === "abierto" ? "Local: abierto (manual)" : "Local: cerrado (manual)";
  const siguienteModo = d?.local.modo === "auto" ? "cerrado" : d?.local.modo === "cerrado" ? "abierto" : "auto";

  const columnas = soloCocina ? COLS.filter((c) => c.id === "cocina") : COLS;

  return (
    <>
      <PanelNav>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${offline ? "bg-red-600" : "bg-white/15"}`}>{offline ? "Sin conexión" : "● En vivo"}</span>
        <button onClick={() => ajuste({ local_modo: siguienteModo })} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${d?.local.abierto ? "bg-green-600" : "bg-red-600"}`} title="Tocá para cambiar: automático → cerrado → abierto">
          {d ? `${d.local.abierto ? "🟢" : "🔴"} ${modoTxt}` : "…"}
        </button>
        <button onClick={() => { if (d?.bot && !confirm("¿Apagar el bot? Los clientes van a recibir: 'En un ratito te responde alguien del local'.")) return; ajuste({ bot: d?.bot ? "off" : "on" }); }}
          className={`rounded-full px-3 py-1.5 text-sm font-semibold ${d?.bot ? "bg-white/15" : "bg-red-600"}`}>{d?.bot ? "🤖 Bot prendido" : "⛔ Bot apagado"}</button>
        <button onClick={() => { setSonido((s) => !s); if (!sonido) { actx.current ??= new AudioContext(); } }} className="rounded-full bg-white/15 px-3 py-1.5 text-sm font-semibold">{sonido ? "🔔 Sonido on" : "🔇 Sonido"}</button>
        <button onClick={() => setMostrador(true)} className="btn btn-sol !min-h-0 !py-1.5 text-sm">＋ Venta mostrador</button>
      </PanelNav>

      <section className="grid grid-cols-3 gap-3 px-4 pt-4" aria-label="Resumen">
        {[["En curso", activos, "bg-sol"], ["Esperando pago", esperando, "bg-white"], ["Entregados (12 h)", entregados, "bg-white"]].map(([t, n, c]) => (
          <div key={t as string} className={`rounded-2xl border border-linea p-3 ${c}`}><span className="text-xs font-bold uppercase tracking-wide text-tinta/70">{t}</span><b className="block text-3xl">{n}</b></div>
        ))}
      </section>

      <div className="flex flex-wrap gap-2 px-4 pt-3">
        <input value={buscar} onChange={(e) => setBuscar(e.target.value)} type="search" placeholder="Buscar por # o nombre" aria-label="Buscar" className="min-w-0 flex-1 basis-60 rounded-full border-2 border-linea bg-white px-4 py-2" />
        <button aria-pressed={soloCocina} onClick={() => setSoloCocina((s) => !s)} className={`rounded-full border-2 px-4 py-2 font-semibold ${soloCocina ? "border-azul bg-azul text-white" : "border-linea bg-white"}`}>Solo cocina</button>
      </div>

      {!soloCocina && (
        <nav className="flex gap-2 overflow-x-auto px-4 pt-3 lg:hidden" role="tablist" aria-label="Columnas">
          {COLS.map((c) => {
            const n = pedidos.filter((p) => c.estados.includes(p.estado)).length;
            return <button key={c.id} role="tab" aria-selected={col === c.id} onClick={() => setCol(c.id)} className={`flex-none rounded-full border-2 px-4 py-2 font-semibold ${col === c.id ? "border-tinta bg-tinta text-white" : "border-linea bg-white"}`}>{c.titulo} <span className="ml-1 rounded-full bg-black/10 px-2 text-sm">{n}</span></button>;
          })}
        </nav>
      )}

      <main className={`grid gap-3 p-4 ${soloCocina ? "grid-cols-1" : "lg:grid-cols-4"}`}>
        {columnas.map((c) => {
          const items = pedidos.filter((p) => c.estados.includes(p.estado));
          if (c.id === "fin") items.reverse();
          return (
            <section key={c.id} className={`${soloCocina || col === c.id ? "block" : "hidden"} min-w-0 rounded-3xl border border-linea bg-white/60 p-3 lg:block`}>
              <h2 className="mb-3 flex items-center justify-between text-lg font-bold">{c.titulo}<span className="rounded-lg bg-white px-2 py-0.5 text-sm text-azul">{items.length}</span></h2>
              <div className={soloCocina ? "grid gap-3 sm:grid-cols-2 xl:grid-cols-3" : "space-y-3"}>
                {items.length === 0 && <p className="rounded-2xl border-2 border-dashed border-linea p-6 text-center text-tinta/60">Sin pedidos por ahora</p>}
                {items.map((p) => <Tarjeta key={p.id} p={p} ahora={ahora} onEstado={estado} />)}
              </div>
            </section>
          );
        })}
      </main>

      {mostrador && <Mostrador onClose={() => setMostrador(false)} onHecho={(id, total) => { setMostrador(false); toast(`✓ Venta #${id} a cocina · ${money(total)}`); cargar(); }} />}
      {aviso && <div role="status" className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-tinta px-5 py-3 font-bold text-white shadow-xl">{aviso}</div>}
    </>
  );
}

function imprimir(p: Pedido) {
  const w = window.open("", "_blank", "width=320,height=600");
  if (!w) return;
  const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);
  w.document.write(`<pre style="font:14px monospace;width:280px;white-space:pre-wrap">PININA · Pedido #${p.id}
${new Date(p.created_at).toLocaleString("es-AR")}
${p.entrega === "delivery" ? "DELIVERY" : p.canal === "mostrador" ? "MOSTRADOR" : "RETIRO"}  ${esc(p.nombre)}
${p.entrega === "delivery" ? esc(p.direccion) + "\n" + esc(p.zona) + "\n" : ""}${p.telefono ? "Tel: " + esc(p.telefono) + "\n" : ""}--------------------------------
${p.items.map((l) => esc(l.texto)).join("\n")}
--------------------------------
${p.comentarios ? "NOTA: " + esc(p.comentarios) + "\n" : ""}${p.envio ? "Envío: " + money(p.envio) + "\n" : ""}TOTAL: ${money(p.total)}
Pago: ${p.pago}${p.pago_ok ? " (cobrado)" : " (a cobrar)"}</pre>`);
  w.document.close(); w.focus(); w.print();
}

function Tarjeta({ p, ahora, onEstado }: { p: Pedido; ahora: number; onEstado: (id: number, e: Estado) => void }) {
  const t = hace(p.created_at, ahora);
  const activo = ACTIVOS.includes(p.estado);
  const siguiente: Record<string, [string, Estado, boolean?]> = {
    esperando_pago: ["Pago OK → cocina", "preparando"],
    preparando: p.entrega === "delivery" ? ["🛵 Salió el delivery", "en_camino"] : ["✓ Listo para retirar", "listo"],
    listo: ["Entregado", "entregado", true],
    en_camino: ["Entregado", "entregado", true],
  };
  const sig = siguiente[p.estado];
  const mapa = p.geo ? `https://www.google.com/maps/search/?api=1&query=${p.geo.lat},${p.geo.lng}` : p.direccion ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.direccion)}` : "";
  return (
    <article className={`rounded-2xl border border-l-4 border-linea bg-white p-3.5 ${BORDE[p.estado]} ${p.estado === "cancelado" ? "opacity-50" : p.estado === "entregado" ? "opacity-75" : ""}`}>
      <div className="flex items-start justify-between gap-2">
        <b className={`text-3xl leading-none ${p.estado === "cancelado" ? "line-through" : ""}`}>#{p.id}</b>
        <div className="flex flex-col items-end gap-1 text-xs font-bold">
          <span className={`rounded-md px-2 py-1 ${p.canal === "mostrador" ? "bg-green-100 text-green-800" : p.entrega === "delivery" ? "bg-blue-100 text-blue-800" : "bg-yellow-100 text-yellow-800"}`}>
            {p.canal === "mostrador" ? `🧾 Mostrador · ${p.pago}` : p.entrega === "delivery" ? "🛵 Delivery" : "🏪 Retiro"}
          </span>
          <span className={`rounded-md px-2 py-0.5 ${activo && t.m >= 30 ? "bg-red-700 text-white" : activo && t.m >= 20 ? "bg-orange-100 text-orange-800" : "text-tinta/60"}`}>
            {p.canal === "whatsapp" ? "💬 " : p.canal === "web" ? "🌐 " : ""}{t.txt}
          </span>
        </div>
      </div>
      {!(p.canal === "mostrador" && p.nombre === "Mostrador") && <p className="mt-2 text-lg font-bold">{p.nombre || "Sin nombre"}</p>}
      {p.entrega === "delivery" && (
        <p className="flex items-baseline justify-between gap-2 text-sm text-tinta/80">
          <span>📍 {p.direccion} <span className="text-tinta/60">· {p.zona}{p.geo ? ` · ${String(p.geo.km).replace(".", ",")} km` : ""}</span></span>
          {mapa && <a href={mapa} target="_blank" rel="noopener" className="flex-none rounded-md border border-azul/40 px-2 text-xs font-bold text-azul">Mapa ↗</a>}
        </p>
      )}
      {p.entrega === "delivery" && p.zona_confirmar && <p className="mt-1 rounded-lg bg-yellow-50 px-2 py-1 text-sm font-bold text-yellow-800">⚠ Ubicación aproximada: confirmá la zona con el cliente</p>}
      {p.telefono && <p className="text-sm text-tinta/70">📱 +{p.telefono}</p>}
      <ul className="my-2.5 space-y-1.5 rounded-xl bg-crema p-2.5 text-[15px]">
        {p.items.map((l, i) => {
          const m = l.texto.match(/^(\d+)x (.+)$/);
          return <li key={i} className="flex gap-2"><b className="min-w-7 text-azul">{m ? m[1] + "×" : ""}</b><span>{m ? m[2] : l.texto}</span></li>;
        })}
      </ul>
      {p.comentarios && <p className="mb-2 rounded-lg border-l-4 border-sol bg-yellow-50 p-2 text-sm">📝 {p.comentarios}</p>}
      <p className="flex items-baseline justify-between font-bold">
        <span>Total {p.envio > 0 && <small className="font-normal text-tinta/60">(envío {money(p.envio)})</small>}</span>
        <span className="text-2xl">{money(p.total)}</span>
      </p>
      <p className={`mt-2 rounded-lg px-2.5 py-1.5 text-sm font-bold ${p.estado === "esperando_pago" ? (p.comprobante ? "bg-red-50 text-red-700" : "bg-yellow-50 text-yellow-800") : p.pago_ok ? "bg-green-50 text-green-700" : "bg-yellow-50 text-yellow-800"}`}>
        {p.estado === "esperando_pago" ? (p.comprobante ? "⚠️ Comprobante recibido: verificalo en el banco" : "⏳ Esperando comprobante") : p.pago_ok ? `✓ Cobrado · ${p.pago}` : `💵 Cobrar al entregar · ${p.pago}`}
      </p>
      {sig && (
        <button onClick={() => onEstado(p.id, sig[1])} className={`mt-3 min-h-14 w-full rounded-xl text-base font-extrabold uppercase tracking-wide ${sig[2] ? "bg-green-600 text-white" : "bg-sol text-tinta"} active:scale-[.98]`}>{sig[0]}</button>
      )}
      <div className="mt-2 flex items-center justify-between">
        <button onClick={() => imprimir(p)} className="text-sm text-tinta/60 underline underline-offset-2">🖨 Ticket</button>
        {activo && <button onClick={() => { if (confirm(`¿Cancelar el pedido #${p.id}?`)) onEstado(p.id, "cancelado"); }} className="min-h-8 text-sm text-tinta/60 underline underline-offset-2 hover:text-red-700">Cancelar pedido</button>}
      </div>
    </article>
  );
}
