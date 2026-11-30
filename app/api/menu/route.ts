import { estadoLocal } from "@/lib/horario";
import { getMenu } from "@/lib/orders";

export const dynamic = "force-dynamic";

export async function GET() {
  const [menu, local] = await Promise.all([getMenu(), estadoLocal()]);
  return Response.json({ ...menu, local });
}
