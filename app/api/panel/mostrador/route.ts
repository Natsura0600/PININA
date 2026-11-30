import { z } from "zod";
import { ItemSchema, PedidoError, crearPedido } from "@/lib/orders";
import { guard } from "@/lib/panel-api";

const Body = z.object({
  items: z.array(ItemSchema).min(1),
  pago: z.enum(["efectivo", "transferencia", "tarjeta"]),
  nombre: z.string().max(40).default(""),
});

export async function POST(req: Request) {
  const no = await guard();
  if (no) return no;
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: "Datos inválidos" }, { status: 400 });
  const { items, pago, nombre } = parsed.data;
  try {
    // En mostrador el cobro es en el momento: entra directo a cocina
    const p = await crearPedido(
      { items, entrega: "retiro", nombre: nombre.trim() || "Mostrador", pago: pago === "tarjeta" ? "efectivo" : pago },
      "mostrador",
      { pagoOk: true, tarjeta: pago === "tarjeta" },
    );
    return Response.json({ ok: true, id: p.id, total: p.total });
  } catch (e) {
    if (e instanceof PedidoError) return Response.json({ error: e.message }, { status: 422 });
    throw e;
  }
}
