import { z } from "zod";
import { geocodificar } from "@/lib/envio";
import { getNegocio, getZonas, guardarNegocio, type Negocio } from "@/lib/negocio";
import { guard } from "@/lib/panel-api";

export const dynamic = "force-dynamic";

export async function GET() {
  const no = await guard();
  if (no) return no;
  return Response.json({ negocio: await getNegocio(), zonas: await getZonas() });
}

const Body = z.object({
  nombre: z.string().trim().min(1).max(60),
  slogan: z.string().trim().max(120).default(""),
  ciudad: z.string().trim().min(2).max(80),
  direccion: z.string().trim().max(160).default(""),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  alias: z.string().trim().max(60).default(""),
  whatsapp: z.string().trim().max(20).default(""),
  instagram: z.string().trim().max(80).default(""),
  telefono: z.string().trim().max(30).default(""),
  abre: z.number().int().min(0).max(23),
  cierra: z.number().int().min(1).max(30),
  dias: z.array(z.number().int().min(0).max(6)).max(7),
  zonas: z.array(z.object({ id: z.string().max(40).optional(), nombre: z.string().trim().min(1).max(60), hastaKm: z.number().min(0.1).max(100), precio: z.number().int().min(0).max(1_000_000) })).min(1).max(12),
  ubicar: z.boolean().default(false),
});

export async function POST(req: Request) {
  const no = await guard();
  if (no) return no;
  const p = Body.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return Response.json({ error: p.error.issues[0]?.message ?? "Datos inválidos" }, { status: 400 });
  const b = p.data;
  const actual = await getNegocio();
  let { lat, lng, ubicacionOk } = actual;
  let aviso = "";
  if (b.lat != null && b.lng != null && (b.lat !== actual.lat || b.lng !== actual.lng)) {
    lat = b.lat; lng = b.lng; ubicacionOk = true; // coordenadas puestas a mano
  } else if (b.direccion && (b.ubicar || b.direccion !== actual.direccion)) {
    const u = await geocodificar(`${b.direccion}, ${b.ciudad}, Argentina`, null);
    if (u) { lat = u.lat; lng = u.lng; ubicacionOk = true; if (!u.exacta) aviso = "Encontré la calle pero no la altura exacta: revisá el punto en el mapa."; }
    else aviso = "No pude ubicar esa dirección en el mapa. Probá con calle y número, o poné las coordenadas a mano.";
  }
  const n: Negocio = { nombre: b.nombre, slogan: b.slogan, ciudad: b.ciudad, direccion: b.direccion, lat, lng, ubicacionOk, alias: b.alias, whatsapp: b.whatsapp.replace(/\D/g, ""), instagram: b.instagram, telefono: b.telefono, abre: b.abre, cierra: b.cierra, dias: b.dias };
  const zonas = b.zonas.map((z, i) => ({ id: z.id || `z${i + 1}-${Math.round(z.hastaKm * 10)}`, nombre: z.nombre, hastaKm: z.hastaKm, precio: z.precio }));
  await guardarNegocio(n, zonas);
  return Response.json({ ok: true, negocio: n, zonas, aviso });
}
