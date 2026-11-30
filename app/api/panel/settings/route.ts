import { z } from "zod";
import { setAjuste } from "@/lib/db";
import { guard } from "@/lib/panel-api";

const Body = z.object({
  bot: z.enum(["on", "off"]).optional(),
  local_modo: z.enum(["auto", "abierto", "cerrado"]).optional(),
});

export async function POST(req: Request) {
  const no = await guard();
  if (no) return no;
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: "Datos inválidos" }, { status: 400 });
  for (const [k, v] of Object.entries(parsed.data)) if (v) await setAjuste(k, v);
  return Response.json({ ok: true });
}
