import { cotizarEnvio } from "@/lib/envio";

export const dynamic = "force-dynamic";

// Cotiza el envío de una dirección: la zona se detecta por la distancia al local
const hits = new Map<string, number[]>();
export async function GET(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "x";
  const now = Date.now();
  const arr = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  arr.push(now); hits.set(ip, arr);
  if (arr.length > 30) return Response.json({ error: "Demasiadas consultas, esperá un momento" }, { status: 429 });
  const dir = new URL(req.url).searchParams.get("dir") ?? "";
  if (dir.trim().length < 4 || dir.length > 160) return Response.json({ encontrada: false, texto: "Escribí calle y número" });
  const c = await cotizarEnvio(dir);
  return Response.json({ encontrada: c.encontrada, exacta: c.exacta, km: c.km, zona: c.zona ? { nombre: c.zona.nombre, precio: c.zona.precio } : null, fuera: c.fuera, maxKm: c.maxKm });
}
