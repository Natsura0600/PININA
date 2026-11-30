import { z } from "zod";
import { ESTADOS, type Estado } from "@/lib/config";
import { getAjuste } from "@/lib/db";
import { estadoLocal } from "@/lib/horario";
import { PedidoError, cambiarEstado, listarPedidos } from "@/lib/orders";
import { guard } from "@/lib/panel-api";
import { enviarWhatsApp } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export async function GET() {
  const no = await guard();
  if (no) return no;
  const [pedidos, local, bot] = await Promise.all([listarPedidos(), estadoLocal(), getAjuste("bot", "on")]);
  return Response.json({ pedidos, local, bot: bot === "on", ahora: Date.now() });
}

const AVISOS: Partial<Record<Estado, (id: number, entrega: string) => string>> = {
  preparando: (id) => `¡Tu pedido #${id} ya está en la plancha! 🔥`,
  listo: (id) => `¡Tu pedido #${id} está listo para retirar! 🍔`,
  en_camino: (id) => `¡Tu pedido #${id} salió en camino! 🛵`,
  cancelado: (id) => `Tuvimos que cancelar el pedido #${id}. Escribinos si querés que lo veamos 🙏`,
};

const Body = z.object({ id: z.number().int(), estado: z.enum(ESTADOS) });

export async function POST(req: Request) {
  const no = await guard();
  if (no) return no;
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: "Datos inválidos" }, { status: 400 });
  try {
    const p = await cambiarEstado(parsed.data.id, parsed.data.estado);
    const aviso = AVISOS[p.estado];
    if (aviso && p.canal === "whatsapp" && p.telefono) await enviarWhatsApp(p.telefono, aviso(p.id, p.entrega)).catch(() => {});
    return Response.json({ ok: true, pedido: p });
  } catch (e) {
    if (e instanceof PedidoError) return Response.json({ error: e.message }, { status: 422 });
    throw e;
  }
}
