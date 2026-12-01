import { getNegocio, getZonas, type Negocio, type Zona } from "./negocio";

export type Ubicacion = { lat: number; lng: number; exacta: boolean; texto: string };
export type Cotizacion = {
  encontrada: boolean; exacta: boolean; km: number | null; zona: Zona | null; fuera: boolean; maxKm: number;
  texto: string; lat?: number; lng?: number;
};

const UA = "pinina-pedidos/1.0 (sistema de pedidos de un local gastronomico)";
const cache = new Map<string, { t: number; v: Ubicacion | null }>();

export function distanciaKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = Math.PI / 180, R = 6371;
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
export const zonaPorKm = (zonas: Zona[], km: number) => [...zonas].sort((a, b) => a.hastaKm - b.hastaKm).find((z) => km <= z.hastaKm) ?? null;

async function nominatim(q: string, c: { lat: number; lng: number } | null): Promise<Ubicacion | null> {
  const p = new URLSearchParams({ format: "jsonv2", addressdetails: "1", limit: "1", countrycodes: "ar", q });
  if (c) { p.set("viewbox", `${c.lng - 0.35},${c.lat + 0.35},${c.lng + 0.35},${c.lat - 0.35}`); p.set("bounded", "1"); }
  const r = await fetch(`https://nominatim.openstreetmap.org/search?${p}`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(6000) });
  if (!r.ok) return null;
  const d = (await r.json()) as { lat: string; lon: string; display_name: string; address?: { house_number?: string } }[];
  return d[0] ? { lat: Number(d[0].lat), lng: Number(d[0].lon), exacta: Boolean(d[0].address?.house_number), texto: d[0].display_name } : null;
}
async function photon(q: string, c: { lat: number; lng: number } | null): Promise<Ubicacion | null> {
  const p = new URLSearchParams({ q, limit: "1", lang: "es" });
  if (c) { p.set("lat", String(c.lat)); p.set("lon", String(c.lng)); p.set("bbox", `${c.lng - 0.35},${c.lat - 0.35},${c.lng + 0.35},${c.lat + 0.35}`); }
  const r = await fetch(`https://photon.komoot.io/api/?${p}`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(6000) });
  if (!r.ok) return null;
  const d = (await r.json()) as { features: { geometry: { coordinates: [number, number] }; properties: { housenumber?: string; name?: string; street?: string; city?: string } }[] };
  const f = d.features?.[0];
  return f ? { lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0], exacta: Boolean(f.properties.housenumber), texto: [f.properties.street ?? f.properties.name, f.properties.housenumber, f.properties.city].filter(Boolean).join(" ") } : null;
}

/** Busca una dirección en el mapa (OpenStreetMap). `cerca` limita la búsqueda a la zona del local. */
export async function geocodificar(texto: string, cerca: { lat: number; lng: number } | null): Promise<Ubicacion | null> {
  const q = texto.replace(/\s+/g, " ").trim().slice(0, 160);
  if (q.length < 4) return null;
  const key = `${q.toLowerCase()}|${cerca ? cerca.lat.toFixed(2) : ""}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < (hit.v ? 3600_000 : 60_000)) return hit.v;
  let v: Ubicacion | null = null;
  try { v = await nominatim(q, cerca); } catch {}
  if (!v) { try { v = await photon(q, cerca); } catch {} }
  cache.set(key, { t: Date.now(), v });
  if (cache.size > 500) cache.delete(cache.keys().next().value as string);
  return v;
}

export async function ubicarDireccion(dir: string, n: Negocio) {
  const ciudad = n.ciudad.split(",")[0].trim();
  const consulta = dir.toLowerCase().includes(ciudad.toLowerCase()) ? dir : `${dir}, ${n.ciudad}, Argentina`;
  return geocodificar(consulta, { lat: n.lat, lng: n.lng });
}

export async function cotizarEnvio(dir: string): Promise<Cotizacion> {
  const [n, zonas] = await Promise.all([getNegocio(), getZonas()]);
  const maxKm = Math.max(...zonas.map((z) => z.hastaKm));
  const u = dir.trim().length >= 4 ? await ubicarDireccion(dir, n) : null;
  if (!u) return { encontrada: false, exacta: false, km: null, zona: null, fuera: false, maxKm, texto: "No pudimos ubicar la dirección" };
  const km = Math.round(distanciaKm(n, u) * 10) / 10;
  const zona = zonaPorKm(zonas, km);
  return { encontrada: true, exacta: u.exacta, km, zona, fuera: !zona, maxKm, texto: u.texto, lat: u.lat, lng: u.lng };
}
