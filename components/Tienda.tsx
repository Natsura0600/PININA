"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Categoria, Extra, Producto } from "@/lib/orders";
import Carrito from "./Carrito";
import type { Item, Zona } from "./tipos";
import { Precio, Reveal, money } from "./ui";

const CLAVE = "pinina_cart_v3";

export const opcionDe = (p: Producto, id?: string) => p.opciones.find((o) => o.id === id) ?? p.opciones.find((o) => o.def) ?? p.opciones[0];

export function precioUnit(it: Item, productos: Producto[], extras: Extra[]) {
  const p = productos.find((x) => x.id === it.producto);
  if (!p) return 0;
  return opcionDe(p, it.opcion).precio + it.extras.reduce((s, id) => s + (extras.find((e) => e.id === id)?.precio ?? 0), 0);
}
const claveItem = (x: Item) => [x.producto, x.opcion, [...x.extras].sort().join(","), x.nota].join("|");

export default function Tienda({ categorias, productos, extras, zonas, abierto, estadoTexto, horario }: {
  categorias: Categoria[]; productos: Producto[]; extras: Extra[]; zonas: Zona[]; abierto: boolean; estadoTexto: string; horario: string;
}) {
  const [carrito, setCarrito] = useState<Item[]>([]);
  const [abrir, setAbrir] = useState(false);
  const listo = useRef(false);

  // El pedido queda guardado en el dispositivo; al volver se recalcula con los precios de hoy
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const raw = JSON.parse(localStorage.getItem(CLAVE) || "[]") as Item[];
        const ok = raw.filter((i) => productos.some((p) => p.id === i.producto && p.disponible && p.opciones.some((o) => o.id === i.opcion)) && i.cantidad > 0 && i.extras.every((e) => extras.some((x) => x.id === e && x.disponible)));
        if (ok.length) setCarrito(ok);
      } catch {}
      listo.current = true;
    }, 0);
    return () => clearTimeout(t);
  }, [productos, extras]);
  useEffect(() => {
    if (!listo.current) return;
    try { localStorage.setItem(CLAVE, JSON.stringify(carrito)); } catch {}
  }, [carrito]);

  const agregar = useCallback((it: Item) => {
    setCarrito((c) => {
      const i = c.findIndex((x) => claveItem(x) === claveItem(it));
      return i >= 0 ? c.map((x, j) => (j === i ? { ...x, cantidad: Math.min(20, x.cantidad + it.cantidad) } : x)) : [...c, it];
    });
  }, []);

  const unidades = carrito.reduce((s, i) => s + i.cantidad, 0);
  const subtotal = carrito.reduce((s, i) => s + precioUnit(i, productos, extras) * i.cantidad, 0);
  const cats = categorias.filter((c) => productos.some((p) => p.cat === c.id));

  return (
    <section id="carta" className="mx-auto max-w-5xl scroll-mt-16 px-4 pb-36 pt-14">
      <Reveal>
        <h2 className="text-4xl font-bold text-azul">La carta</h2>
        <p className="mt-1 text-tinta/70">Elegí y armala a tu gusto. El precio se actualiza mientras elegís.</p>
      </Reveal>
      {!abierto && (
        <p className="mt-4 rounded-2xl bg-red-100 px-4 py-3 text-sm font-semibold text-red-800">
          {estadoTexto}. {horario}. Podés ir armando tu pedido y confirmarlo cuando abramos.
        </p>
      )}

      {cats.length > 1 && (
        <nav className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4" aria-label="Categorías">
          {cats.map((c) => <a key={c.id} href={`#cat-${c.id}`} className="flex-none rounded-full border-2 border-linea bg-white px-4 py-1.5 text-sm font-bold text-azul hover:border-azul">{c.nombre}</a>)}
        </nav>
      )}

      {cats.map((c) => (
        <div key={c.id} id={`cat-${c.id}`} className="scroll-mt-20 pt-8">
          <Reveal>
            <h3 className="text-2xl font-bold text-tinta">{c.nombre}</h3>
            {c.nota && <p className="text-sm text-tinta/65">{c.nota}</p>}
          </Reveal>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {productos.filter((p) => p.cat === c.id).map((p, i) => (
              <Reveal key={p.id} delay={(i % 2) * 60}><Tarjeta p={p} extras={extras} onAdd={agregar} /></Reveal>
            ))}
          </div>
        </div>
      ))}

      {unidades > 0 && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-4">
          <button id="cart-target" onClick={() => setAbrir(true)}
            className="bar-in pointer-events-auto grid w-full max-w-md grid-cols-[auto_1fr_auto] items-center gap-3 rounded-full bg-tinta px-3 py-2.5 text-white shadow-xl shadow-tinta/30 transition-colors hover:bg-azul-osc">
            <span className="relative grid h-11 w-11 place-items-center rounded-full bg-sol text-xl text-tinta">
              🛍<b className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-azul px-1 text-xs text-white">{unidades}</b>
            </span>
            <span className="text-center text-base font-bold">Ver mi pedido</span>
            <Precio value={subtotal} className="pr-3 text-lg font-bold" />
          </button>
        </div>
      )}

      {abrir && <Carrito items={carrito} setItems={setCarrito} productos={productos} extras={extras} zonas={zonas} abierto={abierto} onClose={() => setAbrir(false)} />}
    </section>
  );
}

function Tarjeta({ p, extras, onAdd }: { p: Producto; extras: Extra[]; onAdd: (i: Item) => void }) {
  const [opc, setOpc] = useState(opcionDe(p).id);
  const [ex, setEx] = useState<Record<string, number>>({});
  const [ok, setOk] = useState(false);
  const disp = p.con_extras ? extras.filter((e) => e.disponible) : [];
  const op = opcionDe(p, opc);
  const total = op.precio + disp.reduce((s, e) => s + (ex[e.id] || 0) * e.precio, 0);
  const agotada = !p.disponible;

  return (
    <article className={`relative flex h-full flex-col rounded-3xl border-2 border-linea bg-white p-5 ${agotada ? "opacity-60" : ""}`}>
      {p.etiqueta && !agotada && <span className="absolute right-4 top-4 rounded-full bg-sol px-3 py-1 text-xs font-bold">{p.etiqueta}</span>}
      {agotada && <span className="absolute right-4 top-4 rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white">Agotado hoy</span>}
      <h4 className="pr-24 text-xl font-bold text-azul">{p.nombre}</h4>
      {p.descr && <p className="mt-1 text-sm text-tinta/70">{p.descr}</p>}

      {p.opciones.length > 1 && (
        <div className="mt-4 flex gap-1 rounded-full bg-crema p-1" role="radiogroup" aria-label={`Opciones de ${p.nombre}`}>
          {p.opciones.map((o) => (
            <button key={o.id} role="radio" aria-checked={opc === o.id} disabled={agotada} onClick={() => setOpc(o.id)}
              className={`min-w-0 flex-1 rounded-full px-2 py-2 text-sm font-bold transition-colors ${opc === o.id ? "bg-azul text-white" : "text-tinta/70 hover:bg-white"}`}>
              {o.nombre} <span className="font-medium opacity-80">· {money(o.precio)}</span>
            </button>
          ))}
        </div>
      )}

      {disp.length > 0 && !agotada && (
        <div className="mt-3 flex flex-wrap gap-2">
          {disp.map((e) => {
            const n = ex[e.id] || 0;
            return n === 0 ? (
              <button key={e.id} onClick={() => setEx({ ...ex, [e.id]: 1 })} className="rounded-full border-2 border-dashed border-azul/30 px-3 py-1.5 text-sm font-semibold text-azul hover:border-azul hover:bg-azul/5">
                + {e.nombre.replace(/^Extra /i, "")} <span className="opacity-60">{money(e.precio)}</span>
              </button>
            ) : (
              <span key={e.id} className="inline-flex items-center gap-1 rounded-full bg-azul py-1 pl-3 pr-1 text-sm font-semibold text-white">
                {e.nombre.replace(/^Extra /i, "")}
                <button aria-label={`Quitar ${e.nombre}`} onClick={() => setEx({ ...ex, [e.id]: n - 1 })} className="grid h-6 w-6 place-items-center rounded-full bg-white/20">−</button>
                <b className="w-4 text-center">{n}</b>
                <button aria-label={`Sumar ${e.nombre}`} onClick={() => setEx({ ...ex, [e.id]: Math.min(5, n + 1) })} className="grid h-6 w-6 place-items-center rounded-full bg-white/20">+</button>
              </span>
            );
          })}
        </div>
      )}

      <div className="mt-auto flex items-center justify-between gap-3 pt-5">
        <Precio value={total} className="text-3xl font-bold text-tinta" />
        <button disabled={agotada}
          onClick={() => {
            onAdd({ producto: p.id, nombre: p.nombre, opcion: op.id, opcionNombre: op.nombre, cantidad: 1, nota: "", extras: Object.entries(ex).flatMap(([id, n]) => Array(n).fill(id)) });
            setEx({}); setOk(true); setTimeout(() => setOk(false), 1000);
          }}
          className={`btn !px-6 transition-colors ${ok ? "bg-green-600 text-white" : "btn-azul"}`}>
          {ok ? "✓ Agregado" : "Agregar +"}
        </button>
      </div>
    </article>
  );
}
