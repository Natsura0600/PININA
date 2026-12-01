"use client";

import { useState } from "react";
import type { Negocio, Zona } from "@/lib/negocio";

const campo = "w-full rounded-xl border-2 border-linea bg-white px-3 py-2 outline-none focus:border-azul";
const DIAS = [[1, "Lun"], [2, "Mar"], [3, "Mié"], [4, "Jue"], [5, "Vie"], [6, "Sáb"], [0, "Dom"]] as const;

type ZonaForm = { id?: string; nombre: string; hastaKm: string; precio: string };

export default function LocalEditor({ inicial, zonas: zonasIni }: { inicial: Negocio; zonas: Zona[] }) {
  const [n, setN] = useState(inicial);
  const [zonas, setZonas] = useState<ZonaForm[]>(zonasIni.map((z) => ({ id: z.id, nombre: z.nombre, hastaKm: String(z.hastaKm), precio: String(z.precio) })));
  const [guardando, setGuardando] = useState(false);
  const [msg, setMsg] = useState<{ t: string; error?: boolean } | null>(null);
  const [probar, setProbar] = useState("");
  const [prueba, setPrueba] = useState("");
  const set = <K extends keyof Negocio>(k: K, v: Negocio[K]) => setN((x) => ({ ...x, [k]: v }));

  async function guardar(ubicar = false) {
    setGuardando(true); setMsg(null);
    const r = await fetch("/api/panel/negocio", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...n, ubicar, zonas: zonas.map((z) => ({ id: z.id, nombre: z.nombre, hastaKm: Number(z.hastaKm.replace(",", ".")), precio: Number(z.precio) })) }),
    });
    const d = await r.json().catch(() => ({}));
    setGuardando(false);
    if (!r.ok) return setMsg({ t: d.error || "No se pudo guardar", error: true });
    setN(d.negocio);
    setMsg({ t: d.aviso ? `Guardado. ${d.aviso}` : "✓ Guardado", error: Boolean(d.aviso) });
  }

  async function probarEnvio() {
    setPrueba("Buscando…");
    const r = await (await fetch(`/api/envio?dir=${encodeURIComponent(probar)}`)).json();
    setPrueba(r.encontrada ? (r.zona ? `A ${String(r.km).replace(".", ",")} km → ${r.zona.nombre}: $${r.zona.precio.toLocaleString("es-AR")}` : `A ${String(r.km).replace(".", ",")} km: fuera de la zona de entrega`) : "No se pudo ubicar esa dirección");
  }

  const zonaValida = zonas.length > 0 && zonas.every((z) => z.nombre.trim() && Number(z.hastaKm.replace(",", ".")) > 0 && z.precio !== "");
  const mapa = `https://www.google.com/maps/search/?api=1&query=${n.lat},${n.lng}`;

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border-2 border-linea bg-white/60 p-5">
        <h2 className="mb-3 text-2xl font-bold text-azul">Datos del local</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-bold">Nombre del local<input value={n.nombre} onChange={(e) => set("nombre", e.target.value)} className={campo} /></label>
          <label className="text-sm font-bold">Frase principal (portada)<input value={n.slogan} onChange={(e) => set("slogan", e.target.value)} className={campo} /></label>
          <label className="text-sm font-bold">Ciudad<input value={n.ciudad} onChange={(e) => set("ciudad", e.target.value)} placeholder="Luján, Buenos Aires" className={campo} /></label>
          <label className="text-sm font-bold">Teléfono<input value={n.telefono} onChange={(e) => set("telefono", e.target.value)} className={campo} /></label>
          <label className="text-sm font-bold">WhatsApp (con código de país)<input value={n.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} placeholder="5491123456789" inputMode="tel" className={campo} /></label>
          <label className="text-sm font-bold">Instagram<input value={n.instagram} onChange={(e) => set("instagram", e.target.value)} placeholder="@pinina" className={campo} /></label>
          <label className="text-sm font-bold sm:col-span-2">Alias para transferencias<input value={n.alias} onChange={(e) => set("alias", e.target.value)} placeholder="pinina.lujan" className={campo} /></label>
        </div>
      </section>

      <section className="rounded-3xl border-2 border-linea bg-white/60 p-5">
        <h2 className="text-2xl font-bold text-azul">Ubicación del local</h2>
        <p className="mb-3 text-sm text-tinta/70">Desde acá se mide la distancia a cada dirección de entrega para calcular la zona y el costo solos.</p>
        <label className="text-sm font-bold">Dirección del local (calle y número)
          <div className="mt-1 flex gap-2"><input value={n.direccion} onChange={(e) => set("direccion", e.target.value)} placeholder="Mitre 670" className={campo} /><button className="btn btn-azul !min-h-0 !px-4 !py-2 text-sm" disabled={guardando || !n.direccion.trim()} onClick={() => guardar(true)}>Ubicar</button></div>
        </label>
        <p className={`mt-2 rounded-xl px-3 py-2 text-sm ${n.ubicacionOk ? "bg-green-50 text-green-800" : "bg-yellow-50 text-yellow-900"}`}>
          {n.ubicacionOk ? "✓ Ubicación confirmada" : "⚠ Ubicación aproximada (centro de la ciudad): poné la dirección y tocá «Ubicar»."} · <a href={mapa} target="_blank" rel="noopener" className="font-bold underline">Ver en el mapa ↗</a>
        </p>
        <details className="mt-2 text-sm"><summary className="cursor-pointer font-bold text-azul">Ajustar coordenadas a mano</summary>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <label className="font-bold">Latitud<input value={n.lat} onChange={(e) => set("lat", Number(e.target.value))} inputMode="decimal" className={campo} /></label>
            <label className="font-bold">Longitud<input value={n.lng} onChange={(e) => set("lng", Number(e.target.value))} inputMode="decimal" className={campo} /></label>
          </div>
        </details>
      </section>

      <section className="rounded-3xl border-2 border-linea bg-white/60 p-5">
        <h2 className="mb-3 text-2xl font-bold text-azul">Horarios</h2>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Días abiertos">
          {DIAS.map(([d, t]) => (
            <button key={d} aria-pressed={n.dias.includes(d)} onClick={() => set("dias", n.dias.includes(d) ? n.dias.filter((x) => x !== d) : [...n.dias, d])}
              className={`rounded-full border-2 px-4 py-2 font-bold ${n.dias.includes(d) ? "border-azul bg-azul text-white" : "border-linea bg-white"}`}>{t}</button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <label className="text-sm font-bold">Abre<select value={n.abre} onChange={(e) => set("abre", Number(e.target.value))} className={`${campo} ml-2 !w-28`}>{Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{String(h).padStart(2, "0")}:00</option>)}</select></label>
          <label className="text-sm font-bold">Cierra<select value={n.cierra} onChange={(e) => set("cierra", Number(e.target.value))} className={`${campo} ml-2 !w-36`}>{Array.from({ length: 30 }, (_, i) => i + 1).map((h) => <option key={h} value={h}>{String(h % 24).padStart(2, "0")}:00{h >= 24 ? (h === 24 ? " (medianoche)" : " (día siguiente)") : ""}</option>)}</select></label>
        </div>
        <p className="mt-2 text-sm text-tinta/60">Desde el tablero de comandas también podés forzar el local abierto o cerrado en el momento.</p>
      </section>

      <section className="rounded-3xl border-2 border-linea bg-white/60 p-5">
        <h2 className="text-2xl font-bold text-azul">Zonas de entrega</h2>
        <p className="mb-3 text-sm text-tinta/70">Según la distancia en línea recta desde el local. Más lejos que la última zona, no se hace delivery.</p>
        <div className="space-y-2">
          {zonas.map((z, i) => (
            <div key={i} className="grid grid-cols-[1fr_6rem_7rem_auto] items-center gap-2">
              <input value={z.nombre} onChange={(e) => setZonas(zonas.map((x, j) => (j === i ? { ...x, nombre: e.target.value } : x)))} placeholder="Nombre (Centro)" aria-label="Nombre de la zona" className={campo} />
              <input value={z.hastaKm} onChange={(e) => setZonas(zonas.map((x, j) => (j === i ? { ...x, hastaKm: e.target.value.replace(/[^\d.,]/g, "") } : x)))} inputMode="decimal" placeholder="Hasta km" aria-label="Hasta cuántos km" className={campo} />
              <input value={z.precio} onChange={(e) => setZonas(zonas.map((x, j) => (j === i ? { ...x, precio: e.target.value.replace(/\D/g, "") } : x)))} inputMode="numeric" placeholder="Envío $" aria-label="Costo de envío" className={campo} />
              <button className="rounded-full border-2 border-linea bg-white px-3 py-1.5 font-bold" disabled={zonas.length === 1} aria-label="Quitar zona" onClick={() => setZonas(zonas.filter((_, j) => j !== i))}>✕</button>
            </div>
          ))}
        </div>
        <button className="mt-2 rounded-full border-2 border-linea bg-white px-3 py-1.5 text-sm font-bold" disabled={zonas.length >= 12} onClick={() => setZonas([...zonas, { nombre: "", hastaKm: "", precio: "" }])}>＋ Agregar zona</button>

        <div className="mt-5 rounded-2xl bg-white p-3">
          <p className="text-sm font-bold">Probar una dirección</p>
          <div className="mt-1 flex gap-2"><input value={probar} onChange={(e) => setProbar(e.target.value)} placeholder="Lavalle 456" className={campo} /><button className="rounded-full border-2 border-azul px-4 py-1.5 font-bold text-azul" disabled={probar.trim().length < 4} onClick={probarEnvio}>Probar</button></div>
          {prueba && <p className="mt-2 text-sm font-semibold">{prueba}</p>}
          <p className="mt-1 text-xs text-tinta/60">Usa las zonas guardadas: guardá los cambios antes de probar.</p>
        </div>
      </section>

      <div className="sticky bottom-3 z-20 flex flex-wrap items-center gap-3 rounded-full bg-tinta p-3 pl-5 text-white shadow-xl">
        <span className={`flex-1 text-sm font-semibold ${msg?.error ? "text-yellow-300" : ""}`}>{msg?.t ?? "Los cambios se aplican al instante en la web, el chat y WhatsApp."}</span>
        <button className="btn btn-sol !min-h-0 !py-2" disabled={guardando || !zonaValida || !n.nombre.trim() || n.dias.length === 0} onClick={() => guardar(false)}>{guardando ? "Guardando…" : "Guardar cambios"}</button>
      </div>
    </div>
  );
}
