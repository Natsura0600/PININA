"use client";

import { useEffect, useMemo, useState } from "react";
import type { Extra, Producto } from "@/lib/orders";
import { precioUnit } from "./Tienda";
import type { Item, Zona } from "./tipos";
import { Precio, money } from "./ui";

type Hecho = { id: number; total: number; alias: string | null; pago: string };
const DATOS = "pinina_datos_v1";

const campo = "w-full rounded-2xl border-2 border-linea bg-white px-4 py-3 outline-none transition focus:border-azul";

function Opcion({ activa, onClick, children, className = "" }: { activa: boolean; onClick: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button type="button" role="radio" aria-checked={activa} onClick={onClick}
      className={`rounded-2xl border-2 p-3 text-left transition-all duration-300 active:scale-[.97] ${activa ? "border-azul bg-azul text-white shadow-lg shadow-azul/25" : "border-linea bg-white hover:border-azul/40"} ${className}`}>
      {children}
    </button>
  );
}

function Seccion({ n, titulo, children }: { n: number; titulo: string; children: React.ReactNode }) {
  return (
    <section className="rise mt-6" style={{ "--d": `${n * 60}ms` } as React.CSSProperties}>
      <h3 className="mb-2 flex items-center gap-2 text-lg font-bold">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-sol text-sm">{n}</span>{titulo}
      </h3>
      {children}
    </section>
  );
}

export default function Carrito({ items, setItems, productos, extras, zonas, abierto, onClose }: {
  items: Item[]; setItems: (f: (c: Item[]) => Item[]) => void; productos: Producto[]; extras: Extra[]; zonas: Zona[]; abierto: boolean; onClose: () => void;
}) {
  const [saliendo, setSaliendo] = useState(false);
  const [entrega, setEntrega] = useState<"retiro" | "delivery">("retiro");
  const [zona, setZona] = useState("");
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [direccion, setDireccion] = useState("");
  const [pago, setPago] = useState<"efectivo" | "transferencia">("efectivo");
  const [comentarios, setComentarios] = useState("");
  const [notaAbierta, setNotaAbierta] = useState<number | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [hecho, setHecho] = useState<Hecho | null>(null);
  const [copiado, setCopiado] = useState(false);

  const cerrar = () => { setSaliendo(true); setTimeout(onClose, 230); };

  useEffect(() => {
    document.body.style.overflow = "hidden";
    const k = (e: KeyboardEvent) => e.key === "Escape" && cerrar();
    addEventListener("keydown", k);
    const t = setTimeout(() => {
      try { const d = JSON.parse(localStorage.getItem(DATOS) || "{}"); setNombre(d.nombre ?? ""); setTelefono(d.telefono ?? ""); setDireccion(d.direccion ?? ""); } catch {}
    }, 0);
    return () => { document.body.style.overflow = ""; removeEventListener("keydown", k); clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const subtotal = items.reduce((s, i) => s + precioUnit(i, productos, extras) * i.cantidad, 0);
  const envio = entrega === "delivery" ? zonas.find((z) => z.id === zona)?.precio ?? 0 : 0;
  const total = subtotal + envio;
  const faltante = useMemo(() => {
    if (!abierto) return "Estamos cerrados por ahora";
    if (!items.length) return "Tu pedido está vacío";
    if (entrega === "delivery" && !zona) return "Elegí tu zona de entrega";
    if (entrega === "delivery" && direccion.trim().length < 4) return "Falta la dirección";
    if (!nombre.trim()) return "Falta tu nombre";
    return "";
  }, [abierto, items.length, entrega, zona, direccion, nombre]);

  const cambiar = (idx: number, f: (i: Item) => Item | null) =>
    setItems((c) => c.flatMap((x, j) => (j !== idx ? [x] : (() => { const r = f(x); return r ? [r] : []; })())));

  async function confirmar() {
    if (faltante) return setError(faltante);
    setError(""); setEnviando(true);
    try {
      const r = await fetch("/api/pedidos", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map(({ producto, tamano, cantidad, extras, nota }) => ({ producto, tamano, cantidad, extras, nota })),
          entrega, nombre, telefono, direccion: entrega === "delivery" ? direccion : "", zona: entrega === "delivery" ? zona : "", pago, comentarios,
        }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "No pudimos cargar el pedido");
      try { localStorage.setItem(DATOS, JSON.stringify({ nombre, telefono, direccion })); } catch {}
      setHecho({ id: d.id, total: d.total, alias: d.alias, pago: d.pago });
      setItems(() => []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    } finally { setEnviando(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-stretch sm:justify-end" role="dialog" aria-modal="true" aria-label="Tu pedido">
      <div className={`scrim absolute inset-0 bg-tinta/60 backdrop-blur-[2px] ${saliendo ? "out" : ""}`} onClick={cerrar} />
      <div className={`sheet ${saliendo ? "out" : ""} relative flex max-h-[94dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[2rem] bg-crema sm:max-h-none sm:max-w-md sm:rounded-none sm:rounded-l-[2rem]`}>
        <div className="flex items-center justify-between px-5 pb-2 pt-4">
          <h2 className="text-2xl font-bold text-azul">{hecho ? "¡Listo!" : "Tu pedido"}</h2>
          <button onClick={cerrar} aria-label="Cerrar" className="grid h-10 w-10 place-items-center rounded-full bg-white text-2xl leading-none transition hover:rotate-90 hover:bg-linea">×</button>
        </div>

        {hecho ? (
          <Exito hecho={hecho} copiado={copiado} onCopiar={() => { navigator.clipboard?.writeText(hecho.alias ?? "").then(() => { setCopiado(true); setTimeout(() => setCopiado(false), 1600); }); }} onCerrar={cerrar} />
        ) : items.length === 0 ? (
          <div className="grid flex-1 place-items-center p-10 text-center">
            <div>
              <p className="text-6xl">🍔</p>
              <p className="mt-3 text-xl font-bold">Tu pedido está vacío</p>
              <p className="text-tinta/70">Sumá unas burgers y volvé acá.</p>
              <button onClick={cerrar} className="btn btn-azul mt-5">Ver la carta</button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-5 pb-4">
              <ul className="space-y-2">
                {items.map((it, idx) => (
                  <li key={idx} className="rise rounded-2xl bg-white p-3" style={{ "--d": `${idx * 40}ms` } as React.CSSProperties}>
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <b className="block leading-tight">{it.nombre} <span className="font-medium capitalize text-tinta/60">· {it.tamano}</span></b>
                        {it.extras.length > 0 && <span className="block text-sm text-tinta/65">+ {it.extras.map((x) => extras.find((e) => e.id === x)?.nombre.replace(/^Extra /, "").toLowerCase() ?? x).join(", ")}</span>}
                        {it.nota && notaAbierta !== idx && <span className="block text-sm italic text-tinta/65">“{it.nota}”</span>}
                        <button onClick={() => setNotaAbierta(notaAbierta === idx ? null : idx)} className="mt-1 text-xs font-semibold text-azul underline underline-offset-2">{it.nota ? "Editar aclaración" : "+ Aclaración (sin cebolla…)"}</button>
                      </div>
                      <Precio value={precioUnit(it, productos, extras) * it.cantidad} className="font-bold" />
                    </div>
                    {notaAbierta === idx && (
                      <input autoFocus value={it.nota} maxLength={80} onChange={(e) => cambiar(idx, (x) => ({ ...x, nota: e.target.value }))} onBlur={() => setNotaAbierta(null)} onKeyDown={(e) => e.key === "Enter" && setNotaAbierta(null)}
                        placeholder="Ej: sin cebolla, sin pepinillos…" aria-label="Aclaración" className={`${campo} mt-2 !py-2 text-sm`} />
                    )}
                    <div className="mt-2 flex items-center justify-between">
                      <span className="flex items-center rounded-full bg-crema">
                        <button aria-label="Una menos" onClick={() => cambiar(idx, (x) => (x.cantidad > 1 ? { ...x, cantidad: x.cantidad - 1 } : null))} className="grid h-9 w-9 place-items-center rounded-full text-lg font-bold transition active:scale-90">{it.cantidad === 1 ? "🗑" : "−"}</button>
                        <b className="w-6 text-center">{it.cantidad}</b>
                        <button aria-label="Una más" onClick={() => cambiar(idx, (x) => ({ ...x, cantidad: Math.min(20, x.cantidad + 1) }))} className="grid h-9 w-9 place-items-center rounded-full text-lg font-bold transition active:scale-90">+</button>
                      </span>
                      <span className="text-sm text-tinta/60">{money(precioUnit(it, productos, extras))} c/u</span>
                    </div>
                  </li>
                ))}
              </ul>

              <Seccion n={1} titulo="¿Cómo lo querés?">
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Entrega">
                  <Opcion activa={entrega === "retiro"} onClick={() => setEntrega("retiro")}><span className="text-2xl">🏪</span><b className="block">Retiro</b><small className={entrega === "retiro" ? "opacity-80" : "text-tinta/60"}>Sin costo</small></Opcion>
                  <Opcion activa={entrega === "delivery"} onClick={() => setEntrega("delivery")}><span className="text-2xl">🛵</span><b className="block">Delivery</b><small className={entrega === "delivery" ? "opacity-80" : "text-tinta/60"}>Desde {money(Math.min(...zonas.map((z) => z.precio)))}</small></Opcion>
                </div>
                {entrega === "delivery" && (
                  <div className="rise mt-3 space-y-2">
                    <input value={direccion} onChange={(e) => setDireccion(e.target.value)} placeholder="Dirección (calle y número)" aria-label="Dirección" maxLength={160} autoComplete="street-address" className={campo} />
                    <div className="grid gap-2" role="radiogroup" aria-label="Zona de entrega">
                      {zonas.map((z) => (
                        <Opcion key={z.id} activa={zona === z.id} onClick={() => setZona(z.id)} className="flex items-center justify-between gap-3">
                          <span className="text-sm font-semibold">{z.nombre}</span><b className="whitespace-nowrap">{money(z.precio)}</b>
                        </Opcion>
                      ))}
                    </div>
                  </div>
                )}
              </Seccion>

              <Seccion n={2} titulo="Tus datos">
                <div className="space-y-2">
                  <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Tu nombre" aria-label="Nombre" maxLength={60} autoComplete="name" className={campo} />
                  <input value={telefono} onChange={(e) => setTelefono(e.target.value)} placeholder="Teléfono (por si hay que avisarte)" aria-label="Teléfono" inputMode="tel" maxLength={30} autoComplete="tel" className={campo} />
                </div>
              </Seccion>

              <Seccion n={3} titulo="¿Cómo pagás?">
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Forma de pago">
                  <Opcion activa={pago === "efectivo"} onClick={() => setPago("efectivo")}><span className="text-2xl">💵</span><b className="block">Efectivo</b><small className={pago === "efectivo" ? "opacity-80" : "text-tinta/60"}>Al recibir</small></Opcion>
                  <Opcion activa={pago === "transferencia"} onClick={() => setPago("transferencia")}><span className="text-2xl">🏦</span><b className="block">Transferencia</b><small className={pago === "transferencia" ? "opacity-80" : "text-tinta/60"}>Te pasamos el alias</small></Opcion>
                </div>
                <input value={comentarios} onChange={(e) => setComentarios(e.target.value)} placeholder="Comentarios (timbre, referencias…)" aria-label="Comentarios" maxLength={200} className={`${campo} mt-2`} />
              </Seccion>
            </div>

            <div className="border-t-2 border-linea bg-white px-5 pb-5 pt-4">
              <dl className="space-y-1 text-sm">
                <div className="flex justify-between"><dt className="text-tinta/70">Subtotal</dt><dd><Precio value={subtotal} /></dd></div>
                <div className="flex justify-between"><dt className="text-tinta/70">Envío</dt><dd>{entrega === "retiro" ? "Sin costo" : zona ? <Precio value={envio} /> : <span className="text-tinta/50">elegí tu zona</span>}</dd></div>
                <div className="flex items-baseline justify-between pt-1 text-azul"><dt className="text-lg font-bold">Total</dt><dd><Precio value={total} className="text-3xl font-bold" /></dd></div>
              </dl>
              {error && <p role="alert" className="rise mt-2 rounded-xl bg-red-100 px-3 py-2 text-sm font-semibold text-red-800">{error}</p>}
              <button onClick={confirmar} disabled={enviando} className={`btn btn-sol shine mt-3 w-full !min-h-14 text-lg ${faltante ? "opacity-60" : "pulse-ring"}`}>
                {enviando ? "Enviando…" : faltante ? faltante : `Confirmar pedido · ${money(total)}`}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const CONFETI = Array.from({ length: 26 }, (_, i) => ({ x: Math.cos(i * 2.4) * (90 + (i % 5) * 28), y: -60 - ((i * 37) % 160), rot: (i * 97) % 540, c: ["#FFC83D", "#1B4FB0", "#FF6B4A", "#3BB273"][i % 4], d: (i % 7) * 40 }));

function Exito({ hecho, copiado, onCopiar, onCerrar }: { hecho: Hecho; copiado: boolean; onCopiar: () => void; onCerrar: () => void }) {
  return (
    <div className="relative flex-1 overflow-y-auto px-5 pb-6 text-center">
      <div className="pointer-events-none absolute left-1/2 top-20" aria-hidden>
        {CONFETI.map((c, i) => <span key={i} className="absolute h-2.5 w-1.5 rounded-sm" style={{ background: c.c, "--x": `${c.x}px`, "--y": `${c.y}px`, "--rot": `${c.rot}deg`, animation: `confetti 1.3s ${c.d}ms cubic-bezier(.2,.8,.3,1) both` } as React.CSSProperties} />)}
      </div>
      <svg viewBox="0 0 80 80" className="mx-auto mt-4 h-24 w-24" aria-hidden>
        <circle cx="40" cy="40" r="36" fill="#3BB273" className="pop" />
        <path d="M24 41 l11 11 l22 -24" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="60" strokeDashoffset="60" style={{ animation: "draw .6s .25s ease-out forwards" }} />
      </svg>
      <h3 className="rise mt-3 text-3xl font-bold text-azul" style={{ "--d": "200ms" } as React.CSSProperties}>Pedido #{hecho.id}</h3>
      <p className="rise text-lg" style={{ "--d": "260ms" } as React.CSSProperties}>Total: <b>{money(hecho.total)}</b></p>
      {hecho.pago === "transferencia" ? (
        <div className="rise mt-4 rounded-3xl bg-white p-4 text-left" style={{ "--d": "320ms" } as React.CSSProperties}>
          <p className="font-bold">Para que arranque, transferí {money(hecho.total)} al alias:</p>
          <button onClick={onCopiar} className="my-3 flex w-full items-center justify-between gap-2 rounded-2xl bg-crema px-4 py-3 text-lg font-bold text-azul transition active:scale-[.98]">
            <span className="select-all break-all">{hecho.alias}</span><span className="text-sm">{copiado ? "✓ Copiado" : "Copiar"}</span>
          </button>
          <p className="text-sm text-tinta/75">Después mandanos el comprobante con el número de pedido por el chat o por WhatsApp. En cuanto lo confirmamos, entra a la plancha 🔥</p>
        </div>
      ) : (
        <p className="rise mt-4 rounded-3xl bg-white p-4 text-sm" style={{ "--d": "320ms" } as React.CSSProperties}>Pagás en efectivo al recibirlo. <b>Ya está en cocina</b> 🔥</p>
      )}
      <a href={`/pedido/${hecho.id}`} className="btn btn-azul mt-5 w-full">Seguir mi pedido en vivo</a>
      <button onClick={onCerrar} className="btn btn-linea mt-2 w-full">Volver a la carta</button>
    </div>
  );
}
