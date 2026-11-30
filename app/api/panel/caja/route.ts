import { reporteCaja } from "@/lib/orders";
import { guard } from "@/lib/panel-api";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const no = await guard();
  if (no) return no;
  const dias = Math.min(90, Math.max(1, Number(new URL(req.url).searchParams.get("dias")) || 1));
  return Response.json(await reporteCaja(dias));
}
