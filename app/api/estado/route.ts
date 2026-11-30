import { getPedido, ESTADO_TEXTO } from "@/lib/orders";

export const dynamic = "force-dynamic";

// Seguimiento público de un pedido: solo devuelve el estado, sin datos personales
export async function GET(req: Request) {
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!Number.isInteger(id)) return Response.json({ error: "id inválido" }, { status: 400 });
  const p = await getPedido(id);
  if (!p) return Response.json({ error: "No existe" }, { status: 404 });
  return Response.json({ id: p.id, estado: p.estado, texto: ESTADO_TEXTO[p.estado], entrega: p.entrega });
}
