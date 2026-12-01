"use client";

import { useState } from "react";
import type { Categoria, Extra, Opcion, Producto } from "@/lib/orders";

type Menu = { categorias: Categoria[]; productos: Producto[]; extras: Extra[] };
type Llamar = (body: object) => Promise<boolean>;

const campo = "w-full rounded-xl border-2 border-linea bg-white px-3 py-2 outline-none focus:border-azul";
const btn = "rounded-full border-2 border-linea bg-white px-3 py-1.5 text-sm font-bold hover:border-azul disabled:opacity-40";
const money = (n: number) => "$" + n.toLocaleString("es-AR");

export default function MenuEditor({ inicial }: { inicial: Menu }) {
  const [menu, setMenu] = useState(inicial);
  const [aviso, setAviso] = useState<{ t: string; error?: boolean } | null>(null);
  const [nuevaCat, setNuevaCat] = useState(false);

  const llamar: Llamar = async (body) => {
    const r = await fetch("/api/panel/menu", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setAviso({ t: d.error || "No se pudo guardar", error: true }); setTimeout(() => setAviso(null), 3500); return false; }
    setMenu(d.menu); setAviso({ t: "✓ Guardado" }); setTimeout(() => setAviso(null), 1500);
    return true;
  };

  return (
    <div className="space-y-8">
      {aviso && <div role="status" className={`fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full px-5 py-3 font-bold text-white shadow-xl ${aviso.error ? "bg-red-600" : "bg-green-600"}`}>{aviso.t}</div>}

      {menu.categorias.map((c, i) => (
        <section key={c.id} className="rounded-3xl border-2 border-linea bg-white/60 p-4">
          <CategoriaForm c={c} llamar={llamar} primera={i === 0} ultima={i === menu.categorias.length - 1} />
          <div className="mt-4 space-y-3">
            {menu.productos.filter((p) => p.cat === c.id).map((p, k, arr) => (
              <ProductoFila key={p.id} p={p} categorias={menu.categorias} llamar={llamar} primero={k === 0} ultimo={k === arr.length - 1} />
            ))}
            <ProductoFila nuevo cat={c.id} categorias={menu.categorias} llamar={llamar} />
          </div>
        </section>
      ))}

      {nuevaCat ? (
        <section className="rounded-3xl border-2 border-dashed border-azul/40 p-4">
          <CategoriaForm nueva llamar={async (b) => { const ok = await llamar(b); if (ok) setNuevaCat(false); return ok; }} onCancelar={() => setNuevaCat(false)} />
        </section>
      ) : (
        <button onClick={() => setNuevaCat(true)} className="btn btn-azul">＋ Nueva categoría</button>
      )}

      <section>
        <h2 className="mb-1 text-2xl font-bold text-azul">Extras</h2>
        <p className="mb-3 text-sm text-tinta/70">Se pueden sumar a los productos que admiten extras (por ejemplo medallón o papas extra).</p>
        <div className="space-y-2">
          {menu.extras.map((e) => <ExtraFila key={e.id} e={e} llamar={llamar} />)}
          <ExtraFila nuevo llamar={llamar} />
        </div>
      </section>
    </div>
  );
}

function CategoriaForm({ c, nueva, llamar, primera, ultima, onCancelar }: { c?: Categoria; nueva?: boolean; llamar: Llamar; primera?: boolean; ultima?: boolean; onCancelar?: () => void }) {
  const [nombre, setNombre] = useState(c?.nombre ?? "");
  const [nota, setNota] = useState(c?.nota ?? "");
  return (
    <div className="grid gap-2 sm:grid-cols-[1fr_1.5fr_auto]">
      <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Nombre de la categoría (ej: Bebidas)" aria-label="Nombre de la categoría" className={`${campo} text-lg font-bold`} />
      <input value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Aclaración opcional (ej: Todas llevan papas)" aria-label="Aclaración de la categoría" className={campo} />
      <div className="flex flex-wrap items-center gap-1">
        <button className={btn} disabled={!nombre.trim()} onClick={() => llamar({ op: "cat.save", id: c?.id, nombre, nota })}>{nueva ? "Crear" : "Guardar"}</button>
        {c && <>
          <button className={btn} disabled={primera} aria-label="Subir categoría" onClick={() => llamar({ op: "cat.move", id: c.id, dir: -1 })}>↑</button>
          <button className={btn} disabled={ultima} aria-label="Bajar categoría" onClick={() => llamar({ op: "cat.move", id: c.id, dir: 1 })}>↓</button>
          <button className={`${btn} text-red-700`} onClick={() => { if (confirm(`¿Borrar la categoría "${c.nombre}"?`)) llamar({ op: "cat.delete", id: c.id }); }}>Borrar</button>
        </>}
        {onCancelar && <button className={btn} onClick={onCancelar}>Cancelar</button>}
      </div>
    </div>
  );
}

function ProductoFila({ p, nuevo, cat, categorias, llamar, primero, ultimo }: { p?: Producto; nuevo?: boolean; cat?: string; categorias: Categoria[]; llamar: Llamar; primero?: boolean; ultimo?: boolean }) {
  const [abierto, setAbierto] = useState(false);
  if (nuevo && !abierto) return <button onClick={() => setAbierto(true)} className="w-full rounded-2xl border-2 border-dashed border-azul/40 py-3 font-bold text-azul hover:bg-azul/5">＋ Agregar producto</button>;
  if (abierto || nuevo) return <ProductoForm p={p} cat={cat ?? p!.cat} categorias={categorias} llamar={llamar} onCerrar={() => setAbierto(false)} />;
  const pr = p!;
  return (
    <div className={`flex flex-wrap items-center gap-3 rounded-2xl border-2 border-linea bg-white p-3 ${pr.disponible ? "" : "opacity-60"}`}>
      <div className="min-w-48 flex-1">
        <b className="text-lg">{pr.nombre}</b>{pr.etiqueta && <span className="ml-2 rounded-full bg-sol px-2 py-0.5 text-xs font-bold">{pr.etiqueta}</span>}
        <p className="text-sm text-tinta/65">{pr.opciones.map((o) => (pr.opciones.length > 1 ? `${o.nombre} ${money(o.precio)}` : money(o.precio))).join(" · ")}{pr.con_extras ? "" : " · sin extras"}</p>
      </div>
      <button aria-pressed={!pr.disponible} onClick={() => llamar({ op: "prod.toggle", id: pr.id, disponible: !pr.disponible })} className={`rounded-full px-4 py-1.5 text-sm font-bold ${pr.disponible ? "bg-green-100 text-green-800" : "bg-red-600 text-white"}`}>{pr.disponible ? "Disponible" : "Agotado"}</button>
      <div className="flex gap-1">
        <button className={btn} onClick={() => setAbierto(true)}>Editar</button>
        <button className={btn} disabled={primero} aria-label="Subir" onClick={() => llamar({ op: "prod.move", id: pr.id, dir: -1 })}>↑</button>
        <button className={btn} disabled={ultimo} aria-label="Bajar" onClick={() => llamar({ op: "prod.move", id: pr.id, dir: 1 })}>↓</button>
      </div>
    </div>
  );
}

type OpForm = { id?: string; nombre: string; precio: string; def: boolean };
function ProductoForm({ p, cat, categorias, llamar, onCerrar }: { p?: Producto; cat: string; categorias: Categoria[]; llamar: Llamar; onCerrar: () => void }) {
  const [nombre, setNombre] = useState(p?.nombre ?? "");
  const [descr, setDescr] = useState(p?.descr ?? "");
  const [etiqueta, setEtiqueta] = useState(p?.etiqueta ?? "");
  const [categoria, setCategoria] = useState(cat);
  const [conExtras, setConExtras] = useState(p?.con_extras ?? true);
  const [disponible, setDisponible] = useState(p?.disponible ?? true);
  const [ops, setOps] = useState<OpForm[]>(p?.opciones.map((o: Opcion) => ({ id: o.id, nombre: o.nombre, precio: String(o.precio), def: Boolean(o.def) })) ?? [{ nombre: "Único", precio: "", def: true }]);
  const valido = nombre.trim() && ops.length > 0 && ops.every((o) => o.nombre.trim() && o.precio !== "" && Number(o.precio) >= 0);
  const setOp = (i: number, patch: Partial<OpForm>) => setOps(ops.map((o, j) => (j === i ? { ...o, ...patch } : patch.def ? { ...o, def: false } : o)));

  return (
    <div className="space-y-3 rounded-2xl border-2 border-azul bg-white p-4">
      <div className="grid gap-2 sm:grid-cols-[2fr_1fr_1fr]">
        <label className="text-sm font-bold">Nombre<input value={nombre} onChange={(e) => setNombre(e.target.value)} className={campo} /></label>
        <label className="text-sm font-bold">Categoría<select value={categoria} onChange={(e) => setCategoria(e.target.value)} className={campo}>{categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select></label>
        <label className="text-sm font-bold">Etiqueta<input value={etiqueta} onChange={(e) => setEtiqueta(e.target.value)} placeholder="Ej: Más pedida" className={campo} /></label>
      </div>
      <label className="block text-sm font-bold">Descripción / ingredientes<textarea value={descr} onChange={(e) => setDescr(e.target.value)} rows={2} className={campo} /></label>

      <div>
        <p className="text-sm font-bold">Opciones y precios <span className="font-normal text-tinta/60">(ej: Simple y Doble, o 500 ml y 1,5 L). La marcada es la que viene elegida.</span></p>
        <div className="mt-2 space-y-2">
          {ops.map((o, i) => (
            <div key={i} className="grid grid-cols-[auto_1fr_8rem_auto] items-center gap-2">
              <input type="radio" name={`def-${p?.id ?? "nuevo"}`} checked={o.def} onChange={() => setOp(i, { def: true })} aria-label={`${o.nombre || "Opción"} por defecto`} className="h-5 w-5 accent-[var(--azul)]" />
              <input value={o.nombre} onChange={(e) => setOp(i, { nombre: e.target.value })} placeholder="Nombre (Simple)" aria-label="Nombre de la opción" className={campo} />
              <input value={o.precio} onChange={(e) => setOp(i, { precio: e.target.value.replace(/\D/g, "") })} inputMode="numeric" placeholder="Precio" aria-label="Precio" className={campo} />
              <button className={btn} disabled={ops.length === 1} aria-label="Quitar opción" onClick={() => setOps(ops.filter((_, j) => j !== i).map((x, j) => (o.def && j === 0 ? { ...x, def: true } : x)))}>✕</button>
            </div>
          ))}
        </div>
        <button className={`${btn} mt-2`} disabled={ops.length >= 6} onClick={() => setOps([...ops, { nombre: "", precio: "", def: false }])}>＋ Agregar opción</button>
      </div>

      <div className="flex flex-wrap items-center gap-5">
        <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={conExtras} onChange={(e) => setConExtras(e.target.checked)} className="h-5 w-5 accent-[var(--azul)]" />Admite extras</label>
        <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={disponible} onChange={(e) => setDisponible(e.target.checked)} className="h-5 w-5 accent-[var(--azul)]" />Disponible</label>
      </div>

      <div className="flex flex-wrap gap-2">
        <button className="btn btn-azul !min-h-0 !py-2" disabled={!valido}
          onClick={async () => { const ok = await llamar({ op: "prod.save", id: p?.id, cat: categoria, nombre, descr, etiqueta, con_extras: conExtras, disponible, opciones: ops.map((o) => ({ id: o.id, nombre: o.nombre, precio: Number(o.precio), def: o.def })) }); if (ok) onCerrar(); }}>
          {p ? "Guardar cambios" : "Crear producto"}
        </button>
        <button className={btn} onClick={onCerrar}>Cancelar</button>
        {p && <button className={`${btn} ml-auto text-red-700`} onClick={async () => { if (confirm(`¿Eliminar "${p.nombre}"? Los pedidos anteriores no se modifican.`)) { if (await llamar({ op: "prod.delete", id: p.id })) onCerrar(); } }}>Eliminar</button>}
      </div>
    </div>
  );
}

function ExtraFila({ e, nuevo, llamar }: { e?: Extra; nuevo?: boolean; llamar: Llamar }) {
  const [nombre, setNombre] = useState(e?.nombre ?? "");
  const [precio, setPrecio] = useState(e ? String(e.precio) : "");
  const [disp, setDisp] = useState(e?.disponible ?? true);
  return (
    <div className="grid grid-cols-[1fr_7rem_auto] items-center gap-2 rounded-2xl border-2 border-linea bg-white p-3 sm:grid-cols-[1fr_8rem_auto_auto]">
      <input value={nombre} onChange={(x) => setNombre(x.target.value)} placeholder={nuevo ? "Nuevo extra (ej: Extra bacon)" : "Nombre"} aria-label="Nombre del extra" className={campo} />
      <input value={precio} onChange={(x) => setPrecio(x.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder="Precio" aria-label="Precio del extra" className={campo} />
      <button aria-pressed={!disp} onClick={() => { setDisp(!disp); if (e) llamar({ op: "extra.save", id: e.id, nombre, precio: Number(precio), disponible: !disp }); }} className={`rounded-full px-3 py-1.5 text-sm font-bold ${disp ? "bg-green-100 text-green-800" : "bg-red-600 text-white"}`}>{disp ? "Disponible" : "Agotado"}</button>
      <div className="col-span-3 flex gap-1 sm:col-span-1">
        <button className={btn} disabled={!nombre.trim() || precio === ""} onClick={async () => { const ok = await llamar({ op: "extra.save", id: e?.id, nombre, precio: Number(precio), disponible: disp }); if (ok && nuevo) { setNombre(""); setPrecio(""); } }}>{nuevo ? "Agregar" : "Guardar"}</button>
        {e && <button className={`${btn} text-red-700`} onClick={() => { if (confirm(`¿Borrar el extra "${e.nombre}"?`)) llamar({ op: "extra.delete", id: e.id }); }}>Borrar</button>}
      </div>
    </div>
  );
}
