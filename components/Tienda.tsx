"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Extra, Producto } from "@/lib/orders";
import Carrito from "./Carrito";
import type { Item, Zona } from "./tipos";
import { Precio, Reveal, fly, money } from "./ui";

const CLAVE = "pinina_cart_v2";

export function precioUnit(it: Item, productos: Producto[], extras: Extra[]) {
  const p = productos.find((x) => x.id === it.producto);
  if (!p) return 0;
  const base = it.tamano === "simple" && p.precio_simple != null ? p.precio_simple : p.precio_doble;
  return base + it.extras.reduce((s, id) => s + (extras.find((e) => e.id === id)?.precio ?? 0), 0);
}
const claveItem = (x: Item) => [x.producto, x.tamano, [...x.extras].sort().join(","), x.nota].join("|");

export default function Tienda({ productos, extras, zonas, abierto, estadoTexto }: { productos: Producto[]; extras: Extra[]; zonas: Zona[]; abierto: boolean; estadoTexto: string }) {
  const [carrito, setCarrito] = useState<Item[]>([]);
  const [abrir, setAbrir] = useState(false);
  const [bump, setBump] = useState(0);
  const listo = useRef(false);

  // El pedido se guarda en el dispositivo; al volver se recalcula con los precios de hoy
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const raw = JSON.parse(localStorage.getItem(CLAVE) || "[]") as Item[];
        const ok = raw.filter((i) => productos.some((p) => p.id === i.producto && p.disponible) && i.cantidad > 0 && i.extras.every((e) => extras.some((x) => x.id === e && x.disponible)));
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

  const agregar = useCallback((it: Item, boton?: HTMLElement | null) => {
    setCarrito((c) => {
      const i = c.findIndex((x) => claveItem(x) === claveItem(it));
      return i >= 0 ? c.map((x, j) => (j === i ? { ...x, cantidad: Math.min(20, x.cantidad + it.cantidad) } : x)) : [...c, it];
    });
    setBump((b) => b + 1);
    if (boton) fly(boton);
  }, []);

  const unidades = carrito.reduce((s, i) => s + i.cantidad, 0);
  const subtotal = carrito.reduce((s, i) => s + precioUnit(i, productos, extras) * i.cantidad, 0);

  return (
    <section id="carta" className="mx-auto max-w-5xl scroll-mt-16 px-4 pb-36 pt-16">
      <Reveal>
        <p className="mb-1 text-sm font-bold uppercase tracking-widest text-azul/70">La carta</p>
        <h2 className="text-4xl font-bold text-azul sm:text-5xl">Elegí, armala a tu gusto</h2>
        <p className="mt-2 max-w-xl text-tinta/75">Todas llevan <b>doble medallón, cheddar y porción de papas incluida</b>. El precio se actualiza mientras elegís.</p>
      </Reveal>
      {!abierto && (
        <Reveal delay={80}>
          <p className="mt-5 flex items-center gap-2 rounded-2xl bg-red-100 px-4 py-3 text-sm font-semibold text-red-800">
            <span className="text-lg">😴</span> {estadoTexto}. Abrimos de martes a domingo de 20 a 00 hs: podés ir armando tu pedido y confirmarlo cuando abramos.
          </p>
        </Reveal>
      )}

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        {productos.map((p, i) => (
          <Reveal key={p.id} delay={(i % 2) * 90}>
            <Tarjeta p={p} extras={extras} onAdd={agregar} />
          </Reveal>
        ))}
      </div>

      {unidades > 0 && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-4">
          <button id="cart-target" onClick={() => setAbrir(true)}
            className="bar-in shine pointer-events-auto grid w-full max-w-md grid-cols-[auto_1fr_auto] items-center gap-3 rounded-full bg-tinta px-3 py-2.5 text-white shadow-2xl shadow-tinta/40 transition-transform hover:scale-[1.02] active:scale-[.97]">
            <span key={bump} className="pop relative grid h-11 w-11 place-items-center rounded-full bg-sol text-xl text-tinta">
              🛍<b className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-azul px-1 text-xs text-white">{unidades}</b>
            </span>
            <span className="text-center text-base font-bold">Ver mi pedido</span>
            <Precio value={subtotal} className="pr-3 text-lg font-bold" />
          </button>
        </div>
      )}

      {abrir && (
        <Carrito items={carrito} setItems={setCarrito} productos={productos} extras={extras} zonas={zonas} abierto={abierto}
          onClose={() => setAbrir(false)} />
      )}
    </section>
  );
}

function Tarjeta({ p, extras, onAdd }: { p: Producto; extras: Extra[]; onAdd: (i: Item, b?: HTMLElement | null) => void }) {
  const [tamano, setTamano] = useState<"simple" | "doble">("doble");
  const [ex, setEx] = useState<Record<string, number>>({});
  const [ok, setOk] = useState(false);
  const disp = extras.filter((e) => e.disponible);
  const base = tamano === "simple" && p.precio_simple != null ? p.precio_simple : p.precio_doble;
  const total = base + disp.reduce((s, e) => s + (ex[e.id] || 0) * e.precio, 0);
  const agotada = !p.disponible;

  return (
    <article className={`group relative flex h-full flex-col overflow-hidden rounded-[1.75rem] border-2 border-linea bg-white p-5 transition-all duration-300 hover:-translate-y-1.5 hover:border-azul/40 hover:shadow-xl hover:shadow-azul/10 ${agotada ? "opacity-60" : ""}`}>
      <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-sol/25 transition-transform duration-500 group-hover:scale-150" />
      {p.etiqueta && !agotada && <span className="absolute right-4 top-4 rounded-full bg-sol px-3 py-1 text-xs font-bold shadow-sm">{p.etiqueta}</span>}
      {agotada && <span className="absolute right-4 top-4 rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white">Agotada hoy</span>}

      <h3 className="relative pr-24 text-2xl font-bold text-azul">{p.nombre}</h3>
      <p className="relative mt-1 text-sm text-tinta/70">{p.descr}</p>

      {p.precio_simple != null && (
        <div className="relative mt-4 grid grid-cols-2 gap-1 rounded-full bg-crema p-1" role="radiogroup" aria-label={`Tamaño de ${p.nombre}`}>
          {(["simple", "doble"] as const).map((t) => (
            <button key={t} role="radio" aria-checked={tamano === t} disabled={agotada} onClick={() => setTamano(t)}
              className={`rounded-full px-3 py-2 text-sm font-bold capitalize transition-all duration-300 ${tamano === t ? "bg-azul text-white shadow-md" : "text-tinta/70 hover:bg-white"}`}>
              {t} <span className="font-medium opacity-80">· {money(t === "simple" ? p.precio_simple! : p.precio_doble)}</span>
            </button>
          ))}
        </div>
      )}

      {disp.length > 0 && !agotada && (
        <div className="relative mt-3 flex flex-wrap gap-2">
          {disp.map((e) => {
            const n = ex[e.id] || 0;
            return n === 0 ? (
              <button key={e.id} onClick={() => setEx({ ...ex, [e.id]: 1 })} className="rounded-full border-2 border-dashed border-azul/30 px-3 py-1.5 text-sm font-semibold text-azul transition hover:border-azul hover:bg-azul/5 active:scale-95">
                + {e.nombre.replace(/^Extra /, "")} <span className="opacity-60">{money(e.precio)}</span>
              </button>
            ) : (
              <span key={e.id} className="pop inline-flex items-center gap-1 rounded-full bg-azul py-1 pl-3 pr-1 text-sm font-semibold text-white">
                {e.nombre.replace(/^Extra /, "")}
                <button aria-label={`Quitar ${e.nombre}`} onClick={() => setEx({ ...ex, [e.id]: n - 1 })} className="grid h-6 w-6 place-items-center rounded-full bg-white/20">−</button>
                <b className="w-4 text-center">{n}</b>
                <button aria-label={`Sumar ${e.nombre}`} onClick={() => setEx({ ...ex, [e.id]: Math.min(5, n + 1) })} className="grid h-6 w-6 place-items-center rounded-full bg-white/20">+</button>
              </span>
            );
          })}
        </div>
      )}

      <div className="relative mt-auto flex items-center justify-between gap-3 pt-5">
        <Precio value={total} className="text-3xl font-bold text-tinta" />
        <button disabled={agotada}
          onClick={(e) => {
            onAdd({ producto: p.id, nombre: p.nombre, tamano, cantidad: 1, nota: "", extras: Object.entries(ex).flatMap(([id, n]) => Array(n).fill(id)) }, e.currentTarget);
            setEx({}); setOk(true); setTimeout(() => setOk(false), 1100);
          }}
          className={`btn !px-6 transition-colors duration-300 ${ok ? "bg-green-600 text-white" : "btn-azul"}`}>
          {ok ? "✓ Agregada" : "Agregar +"}
        </button>
      </div>
    </article>
  );
}
