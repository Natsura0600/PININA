import { z } from "zod";
import { sql } from "@/lib/db";
import { getMenu } from "@/lib/orders";
import { guard } from "@/lib/panel-api";

export const dynamic = "force-dynamic";

export async function GET() {
  const no = await guard();
  if (no) return no;
  return Response.json(await getMenu());
}

const Body = z.object({
  tipo: z.enum(["producto", "extra"]),
  id: z.string(),
  disponible: z.boolean().optional(),
  precio_doble: z.number().int().min(0).max(1_000_000).optional(),
  precio_simple: z.number().int().min(0).max(1_000_000).optional(),
  precio: z.number().int().min(0).max(1_000_000).optional(),
});

export async function POST(req: Request) {
  const no = await guard();
  if (no) return no;
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: "Datos inválidos" }, { status: 400 });
  const b = parsed.data;
  if (b.tipo === "producto") {
    await sql(
      `UPDATE productos SET disponible = COALESCE($2, disponible), precio_doble = COALESCE($3, precio_doble), precio_simple = COALESCE($4, precio_simple) WHERE id = $1`,
      [b.id, b.disponible ?? null, b.precio_doble ?? null, b.precio_simple ?? null],
    );
  } else {
    await sql(`UPDATE extras SET disponible = COALESCE($2, disponible), precio = COALESCE($3, precio) WHERE id = $1`, [b.id, b.disponible ?? null, b.precio ?? null]);
  }
  return Response.json({ ok: true });
}
