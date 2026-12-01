import { getAjuste, setAjuste } from "./db";
import { TZ } from "./config";

// Datos básicos del local: se editan desde el panel (/panel/local). Esto son solo los valores iniciales.
export type Negocio = {
  nombre: string; slogan: string; ciudad: string; direccion: string;
  lat: number; lng: number; ubicacionOk: boolean;
  alias: string; whatsapp: string; instagram: string; telefono: string;
  abre: number; cierra: number; dias: number[]; // dias: 0 = domingo … 6 = sábado
};
export type Zona = { id: string; nombre: string; hastaKm: number; precio: number };

export const NEGOCIO_DEFECTO: Negocio = {
  nombre: "Pinina", slogan: "Smash hechas con el corazón", ciudad: "Luján, Buenos Aires", direccion: "",
  lat: -34.5703, lng: -59.105, ubicacionOk: false,
  alias: "", whatsapp: "", instagram: "", telefono: "",
  abre: 20, cierra: 24, dias: [2, 3, 4, 5, 6, 0],
};
export const ZONAS_DEFECTO: Zona[] = [
  { id: "centro", nombre: "Centro", hastaKm: 2, precio: 1500 },
  { id: "cercana", nombre: "Barrios cercanos", hastaKm: 4, precio: 2500 },
  { id: "lejana", nombre: "Barrios alejados", hastaKm: 8, precio: 4000 },
];

let cache: { t: number; n: Negocio; z: Zona[] } | null = null;
const TTL = 8000;

async function leer() {
  if (cache && Date.now() - cache.t < TTL) return cache;
  let n = { ...NEGOCIO_DEFECTO }, z = ZONAS_DEFECTO;
  try { n = { ...n, ...JSON.parse(await getAjuste("negocio", "{}")) }; } catch {}
  try { const p = JSON.parse(await getAjuste("zonas", "null")); if (Array.isArray(p) && p.length) z = p; } catch {}
  n.alias = n.alias || process.env.PININA_ALIAS || "";
  n.whatsapp = n.whatsapp || process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "";
  z = [...z].sort((a, b) => a.hastaKm - b.hastaKm);
  cache = { t: Date.now(), n, z };
  return cache;
}
export async function getNegocio() { return (await leer()).n; }
export async function getZonas() { return (await leer()).z; }
export async function guardarNegocio(n: Negocio, z: Zona[]) {
  await setAjuste("negocio", JSON.stringify(n));
  await setAjuste("zonas", JSON.stringify(z));
  cache = null;
}

const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
export function diasTexto(dias: number[]) {
  const orden = [1, 2, 3, 4, 5, 6, 0];
  const abiertos = orden.filter((d) => dias.includes(d));
  if (!abiertos.length) return "Cerrado";
  if (abiertos.length === 7) return "Todos los días";
  const runs: number[][] = [];
  for (const d of abiertos) {
    const last = runs[runs.length - 1];
    if (last && orden.indexOf(last[last.length - 1]) + 1 === orden.indexOf(d)) last.push(d); else runs.push([d]);
  }
  return runs.map((r) => (r.length >= 3 ? `${DIAS[r[0]]} a ${DIAS[r[r.length - 1]]}` : r.length === 2 ? `${DIAS[r[0]]} y ${DIAS[r[1]]}` : DIAS[r[0]])).join(", ").replace(/^./, (c) => c.toUpperCase());
}
const hh = (h: number) => String(h % 24).padStart(2, "0");
export const horarioTexto = (n: Negocio) => `${diasTexto(n.dias)} de ${n.abre} a ${hh(n.cierra)} hs`;
export const rangoTexto = (n: Negocio) => `${hh(n.abre)}:00 a ${hh(n.cierra)}:00`;
export const diasCerradosTexto = (n: Negocio) => {
  const c = [1, 2, 3, 4, 5, 6, 0].filter((d) => !n.dias.includes(d)).map((d) => DIAS[d]);
  return c.length ? `${cap(c.join(", "))} cerrado.` : "";
};
export { TZ };
