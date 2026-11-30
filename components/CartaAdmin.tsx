"use client";

import { useState } from "react";
import type { Extra, Producto } from "@/lib/orders";

async function guardar(body: object) {
  const r = await fetch("/api/panel/productos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return r.ok;
}

function Precio({ valor, label, onSave }: { valor: number; label: string; onSave: (n: number) => Promise<boolean> }) {
  const [v, setV] = useState(String(valor));
  const [estado, setEstado] = useState<"" | "ok" | "err">("");
  return (
    <label className="flex items-center gap-1 text-sm">
      <span className="text-tinta/70">{label}</span>$
      <input inputMode="numeric" value={v} aria-label={label}
        onChange={(e) => { setV(e.target.value.replace(/\D/g, "")); setEstado(""); }}
        onBlur={async () => { const n = Number(v); if (!v || n === valor) return; setEstado((await onSave(n)) ? "ok" : "err"); }}
        className={`w-24 rounded-lg border-2 bg-white px-2 py-1 ${estado === "ok" ? "border-green-500" : estado === "err" ? "border-red-500" : "border-linea"}`} />
    </label>
  );
}

export default function CartaAdmin({ productos, extras }: { productos: Producto[]; extras: Extra[] }) {
  const [ps, setPs] = useState(productos);
  const [es, setEs] = useState(extras);

  return (
    <div className="space-y-3">
      {ps.map((p) => (
        <div key={p.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-linea bg-white p-4">
          <div className="min-w-40 flex-1"><b className="text-lg">{p.nombre}</b><p className="text-sm text-tinta/60">{p.descr}</p></div>
          <Precio label="Doble" valor={p.precio_doble} onSave={(n) => guardar({ tipo: "producto", id: p.id, precio_doble: n })} />
          {p.precio_simple != null && <Precio label="Simple" valor={p.precio_simple} onSave={(n) => guardar({ tipo: "producto", id: p.id, precio_simple: n })} />}
          <button aria-pressed={!p.disponible}
            onClick={async () => { if (await guardar({ tipo: "producto", id: p.id, disponible: !p.disponible })) setPs(ps.map((x) => x.id === p.id ? { ...x, disponible: !x.disponible } : x)); }}
            className={`rounded-full px-4 py-2 text-sm font-bold ${p.disponible ? "bg-green-100 text-green-800" : "bg-red-600 text-white"}`}>{p.disponible ? "Disponible" : "Agotada"}</button>
        </div>
      ))}
      <h2 className="pt-3 text-xl font-bold">Extras</h2>
      {es.map((e) => (
        <div key={e.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-linea bg-white p-4">
          <b className="flex-1">{e.nombre}</b>
          <Precio label="Precio" valor={e.precio} onSave={(n) => guardar({ tipo: "extra", id: e.id, precio: n })} />
          <button aria-pressed={!e.disponible}
            onClick={async () => { if (await guardar({ tipo: "extra", id: e.id, disponible: !e.disponible })) setEs(es.map((x) => x.id === e.id ? { ...x, disponible: !x.disponible } : x)); }}
            className={`rounded-full px-4 py-2 text-sm font-bold ${e.disponible ? "bg-green-100 text-green-800" : "bg-red-600 text-white"}`}>{e.disponible ? "Disponible" : "Agotado"}</button>
        </div>
      ))}
    </div>
  );
}
