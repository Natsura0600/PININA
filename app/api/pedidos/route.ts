import { z } from "zod";
import { getNegocio } from "@/lib/negocio";
import { crearPedido, PedidoError } from "@/lib/orders";

export async function POST(req: Request) {
  let body: unknown;
  try { body = await req.json(); } catch { return Response.json({ error: "JSON inválido" }, { status: 400 }); }
  try {
    const p = await crearPedido(body, "web");
    const n = await getNegocio();
    return Response.json({
      id: p.id, total: p.total, envio: p.envio, estado: p.estado, pago: p.pago,
      alias: p.pago === "transferencia" ? n.alias || "El local te pasa el alias por mensaje" : null,
    });
  } catch (e) {
    if (e instanceof PedidoError) return Response.json({ error: e.message }, { status: 422 });
    if (e instanceof z.ZodError) return Response.json({ error: e.issues[0]?.message ?? "Datos inválidos" }, { status: 400 });
    console.error(e);
    return Response.json({ error: "No pudimos cargar el pedido" }, { status: 500 });
  }
}
