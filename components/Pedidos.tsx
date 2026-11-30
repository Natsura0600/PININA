"use client";

import { useMemo, useState } from "react";
import type { Extra, Producto } from "@/lib/orders";

type Zona = { id: string; nombre: string; precio: number };
type Item = { producto: string; nombre: string; tamano: "simple" | "doble"; cantidad: number; extras: string[]; nota: string; unit: number };

const money = (n: number) => "$" + n.toLocaleString("es-AR");

export default function Pedidos({ productos, extras, zonas, abierto, estadoTexto }: { productos: Producto[]; extras: Extra[]; zonas: Zona[]; abierto: boolean; estadoTexto: string }) {
  const [carrito, setCarrito] = useState<Item[]>([]);
  const [ficha, setFicha] = useState<Producto | null>(null);
  const [checkout, setCheckout] = useState(false);
  const [hecho, setHecho] = useState<{ id: number; total: number; alias: string | null; pago: string } | null>(null);

  const subtotal = carrito.reduce((s, i) => s + i.unit * i.cantidad, 0);
  const unidades = carrito.reduce((s, i) => s + i.cantidad, 0);

  function agregar(it: Item) {
    setCarrito((c) => {
      const k = (x: Item) => [x.producto, x.tamano, [...x.extras].sort().join(","), x.nota].join("|");
      const i = c.findIndex((x) => k(x) === k(it));
      if (i >= 0) return c.map((x, j) => (j === i ? { ...x, cantidad: x.cantidad + it.cantidad } : x));
      return [...c, it];
    });
    setFicha(null);
  }

  return (
    <section id="carta" className="mx-auto max-w-5xl px-4 pb-32 pt-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-3xl font-bold text-azul">La carta</h2>
          <p className="text-tinta/70">Todas llevan doble medallón, cheddar y <b>porción de papas incluida</b>.</p>
        </div>
        {!abierto && <p className="rounded-xl bg-red-100 px-3 py-2 text-sm font-semibold text-red-800">{estadoTexto}. Podés mirar la carta; los pedidos abren en el horario.</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {productos.map((p) => (
          <article key={p.id} className={`relative flex flex-col rounded-3xl border-2 border-linea bg-white p-5 ${p.disponible ? "" : "opacity-60"}`}>
            {p.etiqueta && p.disponible && <span className="absolute -top-3 right-4 rounded-full bg-sol px-3 py-1 text-xs font-bold">{p.etiqueta}</span>}
            {!p.disponible && <span className="absolute -top-3 right-4 rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white">Agotada hoy</span>}
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-xl font-bold text-azul">{p.nombre}</h3>
              <span className="whitespace-nowrap text-lg font-bold">{money(p.precio_doble)}</span>
            </div>
            <p className="mt-1 flex-1 text-sm text-tinta/75">{p.descr}</p>
            <div className="mt-4 flex items-center justify-between gap-2">
              {p.precio_simple != null ? <span className="text-xs text-tinta/60">Simple {money(p.precio_simple)}</span> : <span />}
              <button className="btn btn-azul !py-2" disabled={!p.disponible} onClick={() => setFicha(p)}>Agregar +</button>
            </div>
          </article>
        ))}
      </div>

      <div className="mt-8 rounded-3xl bg-white p-5 text-sm">
        <b className="text-azul">Extras:</b>{" "}
        {extras.map((e) => `${e.nombre} ${money(e.precio)}`).join(" · ")}
      </div>

      {unidades > 0 && !checkout && !ficha && (
        <div className="fixed inset-x-0 bottom-0 z-40 p-3 pr-[4.75rem] sm:pr-3">
          <button onClick={() => setCheckout(true)} className="btn btn-sol mx-auto flex w-full max-w-xl justify-between shadow-xl shadow-black/20">
            <span>🛍 Ver mi pedido · {unidades}</span>
            <span>{money(subtotal)}</span>
          </button>
        </div>
      )}

      {ficha && <Ficha p={ficha} extras={extras} onClose={() => setFicha(null)} onAdd={agregar} />}
      {checkout && (
        <Checkout
          carrito={carrito} setCarrito={setCarrito} zonas={zonas} extras={extras} abierto={abierto} subtotal={subtotal} hecho={hecho}
          onClose={() => setCheckout(false)}
          onHecho={(h) => { setHecho(h); setCarrito([]); }}
        />
      )}
    </section>
  );
}

function Sheet({ children, onClose, titulo }: { children: React.ReactNode; onClose: () => void; titulo: string }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={titulo}>
      <div className="absolute inset-0 bg-tinta/60" onClick={onClose} />
      <div className="relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-crema p-5 sm:rounded-3xl">
        <button onClick={onClose} aria-label="Cerrar" className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white text-xl">×</button>
        {children}
      </div>
    </div>
  );
}

function Ficha({ p, extras, onClose, onAdd }: { p: Producto; extras: Extra[]; onClose: () => void; onAdd: (i: Item) => void }) {
  const [tamano, setTamano] = useState<"simple" | "doble">("doble");
  const [ex, setEx] = useState<Record<string, number>>({});
  const [nota, setNota] = useState("");
  const [cant, setCant] = useState(1);
  const disp = extras.filter((e) => e.disponible);
  const unit = (tamano === "simple" && p.precio_simple != null ? p.precio_simple : p.precio_doble) + disp.reduce((s, e) => s + (ex[e.id] || 0) * e.precio, 0);
  return (
    <Sheet onClose={onClose} titulo={p.nombre}>
      <h3 className="pr-12 text-2xl font-bold text-azul">{p.nombre}</h3>
      <p className="mb-4 text-sm text-tinta/75">{p.descr}</p>
      {p.precio_simple != null && (
        <div className="mb-4 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tamaño">
          {(["simple", "doble"] as const).map((t) => (
            <button key={t} role="radio" aria-checked={tamano === t} onClick={() => setTamano(t)}
              className={`rounded-2xl border-2 p-3 text-left ${tamano === t ? "border-azul bg-azul text-white" : "border-linea bg-white"}`}>
              <b className="block capitalize">{t}</b>
              <span className="text-sm">{t === "simple" ? "1 medallón" : "2 medallones"} · {money(t === "simple" ? p.precio_simple! : p.precio_doble)}</span>
            </button>
          ))}
        </div>
      )}
      {disp.length > 0 && <h4 className="mb-2 font-bold">Extras</h4>}
      {disp.map((e) => (
        <div key={e.id} className="mb-2 flex items-center justify-between rounded-2xl bg-white p-3">
          <span>{e.nombre} <small className="text-tinta/60">+{money(e.precio)}</small></span>
          <span className="flex items-center gap-2">
            <button aria-label={`Quitar ${e.nombre}`} className="h-9 w-9 rounded-full bg-crema text-lg font-bold" onClick={() => setEx({ ...ex, [e.id]: Math.max(0, (ex[e.id] || 0) - 1) })}>−</button>
            <b className="w-4 text-center">{ex[e.id] || 0}</b>
            <button aria-label={`Sumar ${e.nombre}`} className="h-9 w-9 rounded-full bg-azul text-lg font-bold text-white" onClick={() => setEx({ ...ex, [e.id]: Math.min(5, (ex[e.id] || 0) + 1) })}>+</button>
          </span>
        </div>
      ))}
      <label className="mt-3 block text-sm font-bold" htmlFor="nota">¿Algo para aclarar?</label>
      <input id="nota" value={nota} maxLength={80} onChange={(e) => setNota(e.target.value)} placeholder="Ej: sin cebolla, sin pepinillos…" className="mt-1 w-full rounded-2xl border-2 border-linea bg-white px-4 py-3" />
      <div className="mt-5 flex items-center gap-3">
        <span className="flex items-center gap-2 rounded-full bg-white p-1">
          <button aria-label="Una menos" className="h-10 w-10 rounded-full text-lg font-bold" onClick={() => setCant(Math.max(1, cant - 1))}>−</button>
          <b className="w-5 text-center">{cant}</b>
          <button aria-label="Una más" className="h-10 w-10 rounded-full text-lg font-bold" onClick={() => setCant(Math.min(20, cant + 1))}>+</button>
        </span>
        <button className="btn btn-azul flex-1 justify-between" onClick={() => onAdd({
          producto: p.id, nombre: p.nombre, tamano, cantidad: cant, nota: nota.trim(),
          extras: Object.entries(ex).flatMap(([id, n]) => Array(n).fill(id)), unit,
        })}>
          <span>Agregar</span><span>{money(unit * cant)}</span>
        </button>
      </div>
    </Sheet>
  );
}

function Checkout({ carrito, setCarrito, zonas, extras, abierto, subtotal, hecho, onClose, onHecho }: {
  extras: Extra[]; carrito: Item[]; setCarrito: (f: (c: Item[]) => Item[]) => void; zonas: Zona[]; abierto: boolean; subtotal: number;
  hecho: { id: number; total: number; alias: string | null; pago: string } | null; onClose: () => void;
  onHecho: (h: { id: number; total: number; alias: string | null; pago: string }) => void;
}) {
  const [entrega, setEntrega] = useState<"retiro" | "delivery">("retiro");
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [direccion, setDireccion] = useState("");
  const [zona, setZona] = useState("");
  const [pago, setPago] = useState<"efectivo" | "transferencia">("efectivo");
  const [comentarios, setComentarios] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const envio = useMemo(() => (entrega === "delivery" ? zonas.find((z) => z.id === zona)?.precio ?? 0 : 0), [entrega, zona, zonas]);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setEnviando(true);
    try {
      const r = await fetch("/api/pedidos", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: carrito.map(({ producto, tamano, cantidad, extras, nota }) => ({ producto, tamano, cantidad, extras, nota })),
          entrega, nombre, telefono, direccion, zona, pago, comentarios,
        }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "No pudimos cargar el pedido");
      onHecho({ id: d.id, total: d.total, alias: d.alias, pago: d.pago });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally { setEnviando(false); }
  }

  if (hecho) {
    return (
      <Sheet onClose={onClose} titulo="Pedido enviado">
        <div className="py-4 text-center">
          <p className="text-5xl">🎉</p>
          <h3 className="mt-2 text-2xl font-bold text-azul">¡Pedido #{hecho.id} recibido!</h3>
          <p className="mt-1 text-lg">Total: <b>{money(hecho.total)}</b></p>
          {hecho.pago === "transferencia" ? (
            <div className="mt-4 rounded-2xl bg-white p-4 text-left text-sm">
              <p className="font-bold">Para que arranque, transferí {money(hecho.total)} al alias:</p>
              <p className="my-2 select-all rounded-xl bg-crema px-3 py-2 text-center text-lg font-bold text-azul">{hecho.alias}</p>
              <p>Después mandanos el comprobante con el número de pedido por el chat o WhatsApp. En cuanto lo confirmamos, entra a la plancha 🔥</p>
            </div>
          ) : (
            <p className="mt-4 rounded-2xl bg-white p-4 text-sm">Pagás en efectivo al recibirlo. Ya está en cocina 🔥</p>
          )}
          <a href={`/pedido/${hecho.id}`} className="btn btn-azul mt-5 w-full">Seguir mi pedido</a>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet onClose={onClose} titulo="Tu pedido">
      <h3 className="pr-12 text-2xl font-bold text-azul">Tu pedido</h3>
      <ul className="my-3 divide-y divide-linea rounded-2xl bg-white px-4">
        {carrito.map((i, idx) => (
          <li key={idx} className="flex items-center gap-3 py-3 text-sm">
            <span className="flex-1">
              <b>{i.cantidad}× {i.nombre}</b> <span className="capitalize">{i.tamano}</span>
              {i.extras.length > 0 && <span className="block text-tinta/70">+ {i.extras.map((x) => extras.find((e) => e.id === x)?.nombre.toLowerCase() ?? x).join(", ")}</span>}
              {i.nota && <span className="block text-tinta/70">“{i.nota}”</span>}
            </span>
            <b>{money(i.unit * i.cantidad)}</b>
            <button aria-label={`Quitar ${i.nombre}`} className="h-8 w-8 rounded-full bg-crema" onClick={() => setCarrito((c) => c.filter((_, j) => j !== idx))}>×</button>
          </li>
        ))}
        {carrito.length === 0 && <li className="py-6 text-center text-tinta/60">Tu pedido está vacío</li>}
      </ul>

      <form onSubmit={enviar} className="space-y-3">
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Entrega">
          {([["retiro", "🏪 Retiro"], ["delivery", "🛵 Delivery"]] as const).map(([v, t]) => (
            <button type="button" key={v} role="radio" aria-checked={entrega === v} onClick={() => setEntrega(v)}
              className={`rounded-2xl border-2 p-3 font-bold ${entrega === v ? "border-azul bg-azul text-white" : "border-linea bg-white"}`}>{t}</button>
          ))}
        </div>
        <input required value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Tu nombre" aria-label="Nombre" maxLength={60} className="w-full rounded-2xl border-2 border-linea bg-white px-4 py-3" />
        <input value={telefono} onChange={(e) => setTelefono(e.target.value)} placeholder="Teléfono (opcional)" aria-label="Teléfono" inputMode="tel" maxLength={30} className="w-full rounded-2xl border-2 border-linea bg-white px-4 py-3" />
        {entrega === "delivery" && (
          <>
            <input required value={direccion} onChange={(e) => setDireccion(e.target.value)} placeholder="Dirección (calle y número)" aria-label="Dirección" maxLength={160} className="w-full rounded-2xl border-2 border-linea bg-white px-4 py-3" />
            <select required value={zona} onChange={(e) => setZona(e.target.value)} aria-label="Zona" className="w-full rounded-2xl border-2 border-linea bg-white px-4 py-3">
              <option value="">Elegí tu zona</option>
              {zonas.map((z) => <option key={z.id} value={z.id}>{z.nombre} · envío {money(z.precio)}</option>)}
            </select>
          </>
        )}
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Forma de pago">
          {([["efectivo", "💵 Efectivo"], ["transferencia", "🏦 Transferencia"]] as const).map(([v, t]) => (
            <button type="button" key={v} role="radio" aria-checked={pago === v} onClick={() => setPago(v)}
              className={`rounded-2xl border-2 p-3 font-bold ${pago === v ? "border-azul bg-azul text-white" : "border-linea bg-white"}`}>{t}</button>
          ))}
        </div>
        <input value={comentarios} onChange={(e) => setComentarios(e.target.value)} placeholder="Comentarios (timbre, referencias…)" aria-label="Comentarios" maxLength={200} className="w-full rounded-2xl border-2 border-linea bg-white px-4 py-3" />

        <dl className="space-y-1 rounded-2xl bg-white p-4 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(subtotal)}</dd></div>
          <div className="flex justify-between"><dt>Envío</dt><dd>{entrega === "delivery" ? (zona ? money(envio) : "elegí zona") : "—"}</dd></div>
          <div className="flex justify-between border-t border-linea pt-2 text-lg font-bold text-azul"><dt>Total</dt><dd>{money(subtotal + envio)}</dd></div>
        </dl>
        {error && <p role="alert" className="rounded-xl bg-red-100 px-3 py-2 text-sm font-semibold text-red-800">{error}</p>}
        <button className="btn btn-sol w-full" disabled={enviando || !carrito.length || !abierto}>
          {!abierto ? "Cerrado por ahora" : enviando ? "Enviando…" : "Confirmar pedido"}
        </button>
      </form>
    </Sheet>
  );
}
