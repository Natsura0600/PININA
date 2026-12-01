"use client";

import { useEffect, useState } from "react";
import type { Categoria, Extra, Producto } from "@/lib/orders";

type Linea = { producto: string; nombre: string; opcion: string; cantidad: number; extras: Record<string, number> };
const money = (n: number) => "$" + n.toLocaleString("es-AR");
const def = (p: Producto) => p.opciones.find((o) => o.def) ?? p.opciones[0];

export default function Mostrador({ onClose, onHecho }: { onClose: () => void; onHecho: (id: number, total: number) => void }) {
  const [menu, setMenu] = useState<{ categorias: Categoria[]; productos: Producto[]; extras: Extra[] } | null>(null);
  const [ticket, setTicket] = useState<Linea[]>([]);
  const [pago, setPago] = useState<"efectivo" | "transferencia" | "tarjeta">("efectivo");
  const [nombre, setNombre] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => { fetch("/api/menu").then((r) => r.json()).then(setMenu); }, []);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [onClose]);

  const prod = (id: string) => menu?.productos.find((x) => x.id === id);
  const precio = (l: Linea) => {
    const p = prod(l.producto);
    if (!p || !menu) return 0;
    const base = (p.opciones.find((o) => o.id === l.opcion) ?? def(p)).precio;
    return (base + Object.entries(l.extras).reduce((s, [id, n]) => s + n * (menu.extras.find((e) => e.id === id)?.precio ?? 0), 0)) * l.cantidad;
  };
  const total = ticket.reduce((s, l) => s + precio(l), 0);
  const upd = (i: number, f: (l: Linea) => Linea) => setTicket((t) => t.map((l, j) => (j === i ? f(l) : l)));

  async function cobrar() {
    setEnviando(true); setError("");
    const items = ticket.map((l) => ({ producto: l.producto, opcion: l.opcion, cantidad: l.cantidad, extras: Object.entries(l.extras).flatMap(([id, n]) => Array(n).fill(id)) }));
    const r = await fetch("/api/panel/mostrador", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items, pago, nombre }) });
    const d = await r.json();
    setEnviando(false);
    if (!r.ok) return setError(d.error || "Error");
    onHecho(d.id, d.total);
  }

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Venta de mostrador">
      <div className="absolute inset-0 bg-tinta/70" onClick={onClose} />
      <div className="absolute inset-y-0 right-0 grid w-full max-w-4xl grid-rows-[1fr_auto] overflow-hidden border-l-4 border-sol bg-crema md:grid-cols-[1.2fr_1fr] md:grid-rows-1">
        <div className="overflow-y-auto p-4">
          <h2 className="mb-3 text-2xl font-bold text-azul">Venta de mostrador</h2>
          {!menu && <p>Cargando carta…</p>}
          {menu?.categorias.map((c) => {
            const ps = menu.productos.filter((p) => p.cat === c.id);
            if (!ps.length) return null;
            return (
              <div key={c.id} className="mb-4">
                <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-azul">{c.nombre}</h3>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {ps.map((p) => (
                    <button key={p.id} disabled={!p.disponible} onClick={() => setTicket((t) => [...t, { producto: p.id, nombre: p.nombre, opcion: def(p).id, cantidad: 1, extras: {} }])}
                      className="flex min-h-20 flex-col justify-between rounded-2xl border-2 border-linea bg-white p-3 text-left font-bold hover:border-azul disabled:opacity-40">
                      <span>{p.nombre}</span><small className="text-azul">{p.disponible ? money(def(p).precio) : "Agotado"}</small>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex max-h-[60dvh] min-h-0 flex-col border-t-2 border-linea bg-white md:max-h-none md:border-l-2 md:border-t-0">
          <div className="flex items-center justify-between p-4"><h3 className="text-xl font-bold">Ticket</h3><button onClick={onClose} aria-label="Cerrar" className="h-10 w-10 rounded-full bg-crema text-xl">✕</button></div>
          <div className="flex-1 overflow-y-auto px-4">
            {ticket.length === 0 && <p className="py-8 text-center text-tinta/60">Tocá los productos para armar la venta.</p>}
            {ticket.map((l, i) => {
              const p = prod(l.producto);
              return (
                <div key={i} className="border-b border-linea py-3">
                  <div className="flex justify-between font-bold"><span>{l.nombre}{p && p.opciones.length > 1 ? ` · ${(p.opciones.find((o) => o.id === l.opcion) ?? def(p)).nombre}` : ""}</span><span>{money(precio(l))}</span></div>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                    <span className="flex items-center rounded-full border border-linea">
                      <button aria-label="Una menos" className="h-8 w-8 font-bold" onClick={() => (l.cantidad > 1 ? upd(i, (x) => ({ ...x, cantidad: x.cantidad - 1 })) : setTicket((t) => t.filter((_, j) => j !== i)))}>−</button>
                      <b className="w-5 text-center">{l.cantidad}</b>
                      <button aria-label="Una más" className="h-8 w-8 font-bold" onClick={() => upd(i, (x) => ({ ...x, cantidad: x.cantidad + 1 }))}>+</button>
                    </span>
                    {p && p.opciones.length > 1 && p.opciones.map((o) => (
                      <button key={o.id} aria-pressed={l.opcion === o.id} onClick={() => upd(i, (x) => ({ ...x, opcion: o.id }))} className={`rounded-full border px-3 py-1 font-semibold ${l.opcion === o.id ? "border-tinta bg-tinta text-white" : "border-linea"}`}>{o.nombre}</button>
                    ))}
                    {p?.con_extras && menu?.extras.filter((e) => e.disponible).map((e) => (
                      <span key={e.id} className="flex items-center rounded-full border border-linea">
                        <button aria-label={`Quitar ${e.nombre}`} className="h-8 w-7" onClick={() => upd(i, (x) => ({ ...x, extras: { ...x.extras, [e.id]: Math.max(0, (x.extras[e.id] || 0) - 1) } }))}>−</button>
                        <span className="px-1 text-xs">{e.nombre.replace(/^Extra /i, "+")} <b>{l.extras[e.id] || 0}</b></span>
                        <button aria-label={`Sumar ${e.nombre}`} className="h-8 w-7" onClick={() => upd(i, (x) => ({ ...x, extras: { ...x.extras, [e.id]: (x.extras[e.id] || 0) + 1 } }))}>+</button>
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="space-y-3 border-t-2 border-linea bg-crema p-4">
            <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={40} placeholder="Nombre o mesa (opcional)" aria-label="Nombre o mesa" className="w-full rounded-xl border-2 border-linea bg-white px-3 py-2.5" />
            <div className="flex items-baseline justify-between"><span className="text-sm font-bold uppercase text-tinta/70">Total</span><b className="text-4xl text-azul">{money(total)}</b></div>
            <div className="grid grid-cols-3 overflow-hidden rounded-xl border-2 border-linea" role="group" aria-label="Forma de pago">
              {([["efectivo", "💵 Efectivo"], ["transferencia", "🏦 Transf."], ["tarjeta", "💳 Tarjeta"]] as const).map(([v, t]) => (
                <button key={v} aria-pressed={pago === v} onClick={() => setPago(v)} className={`min-h-12 font-bold ${pago === v ? "bg-tinta text-white" : "bg-white"}`}>{t}</button>
              ))}
            </div>
            {error && <p role="alert" className="font-semibold text-red-700">{error}</p>}
            <button disabled={!ticket.length || enviando} onClick={cobrar} className="min-h-14 w-full rounded-xl bg-green-600 text-base font-extrabold text-white disabled:opacity-50">Cobrado → mandar a cocina</button>
          </div>
        </div>
      </div>
    </div>
  );
}
