import { estadoLocal } from "@/lib/horario";
import { getNegocio, horarioTexto } from "@/lib/negocio";
import { getMenu } from "@/lib/orders";

export const dynamic = "force-dynamic";

export async function GET() {
  const [menu, local, n] = await Promise.all([getMenu(), estadoLocal(), getNegocio()]);
  return Response.json({ ...menu, local, negocio: { nombre: n.nombre, ciudad: n.ciudad, horario: horarioTexto(n) } });
}
