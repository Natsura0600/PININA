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

const slug = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "item";
async function idLibre(tabla: "productos" | "categorias" | "extras", base: string) {
  let id = slug(base), n = 2;
  while ((await sql(`SELECT 1 FROM ${tabla} WHERE id = $1`, [id])).length) id = `${slug(base)}-${n++}`;
  return id;
}

const Opcion = z.object({ id: z.string().max(40).optional(), nombre: z.string().trim().min(1).max(30), precio: z.number().int().min(0).max(1_000_000), def: z.boolean().optional() });
const Op = z.discriminatedUnion("op", [
  z.object({ op: z.literal("cat.save"), id: z.string().optional(), nombre: z.string().trim().min(1).max(50), nota: z.string().trim().max(160).default("") }),
  z.object({ op: z.literal("cat.delete"), id: z.string() }),
  z.object({ op: z.literal("cat.move"), id: z.string(), dir: z.union([z.literal(-1), z.literal(1)]) }),
  z.object({ op: z.literal("prod.save"), id: z.string().optional(), cat: z.string(), nombre: z.string().trim().min(1).max(60), descr: z.string().trim().max(240).default(""), etiqueta: z.string().trim().max(24).default(""), opciones: z.array(Opcion).min(1).max(6), con_extras: z.boolean().default(true), disponible: z.boolean().default(true) }),
  z.object({ op: z.literal("prod.delete"), id: z.string() }),
  z.object({ op: z.literal("prod.move"), id: z.string(), dir: z.union([z.literal(-1), z.literal(1)]) }),
  z.object({ op: z.literal("prod.toggle"), id: z.string(), disponible: z.boolean() }),
  z.object({ op: z.literal("extra.save"), id: z.string().optional(), nombre: z.string().trim().min(1).max(40), precio: z.number().int().min(0).max(1_000_000), disponible: z.boolean().default(true) }),
  z.object({ op: z.literal("extra.delete"), id: z.string() }),
]);

async function mover(tabla: "productos" | "categorias", id: string, dir: -1 | 1) {
  const filtro = tabla === "productos" ? `WHERE cat = (SELECT cat FROM productos WHERE id = $1)` : "";
  const filas = await sql<{ id: string }>(`SELECT id FROM ${tabla} ${filtro} ORDER BY orden, nombre`, [id].slice(0, tabla === "productos" ? 1 : 0));
  const ids = filas.map((f) => f.id), i = ids.indexOf(id), j = i + dir;
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  for (let k = 0; k < ids.length; k++) await sql(`UPDATE ${tabla} SET orden = $2 WHERE id = $1`, [ids[k], k + 1]);
}

export async function POST(req: Request) {
  const no = await guard();
  if (no) return no;
  const p = Op.safeParse(await req.json().catch(() => ({})));
  if (!p.success) return Response.json({ error: p.error.issues[0]?.message ?? "Datos inválidos" }, { status: 400 });
  const b = p.data;
  try {
    switch (b.op) {
      case "cat.save": {
        if (b.id) await sql(`UPDATE categorias SET nombre = $2, nota = $3 WHERE id = $1`, [b.id, b.nombre, b.nota]);
        else {
          const [{ m }] = await sql<{ m: number }>(`SELECT COALESCE(max(orden),0)::int AS m FROM categorias`);
          await sql(`INSERT INTO categorias (id, nombre, nota, orden) VALUES ($1,$2,$3,$4)`, [await idLibre("categorias", b.nombre), b.nombre, b.nota, m + 1]);
        }
        break;
      }
      case "cat.delete": {
        const [{ n }] = await sql<{ n: number }>(`SELECT count(*)::int AS n FROM productos WHERE cat = $1`, [b.id]);
        if (n) return Response.json({ error: `La categoría tiene ${n} producto(s). Movelos o borralos primero.` }, { status: 422 });
        await sql(`DELETE FROM categorias WHERE id = $1`, [b.id]);
        break;
      }
      case "cat.move": await mover("categorias", b.id, b.dir); break;
      case "prod.save": {
        // exactamente una opción por defecto; ids estables para las opciones nuevas
        const usados = new Set<string>();
        let opciones = b.opciones.map((o) => { let id = o.id || slug(o.nombre); while (usados.has(id)) id += "-2"; usados.add(id); return { id, nombre: o.nombre, precio: o.precio, def: Boolean(o.def) }; });
        if (!opciones.some((o) => o.def)) opciones[0].def = true;
        let visto = false; opciones = opciones.map((o) => { const d = o.def && !visto; if (o.def) visto = true; return { ...o, def: d }; });
        const base = opciones.find((o) => o.def)!.precio;
        if (b.id) {
          await sql(`UPDATE productos SET cat=$2, nombre=$3, descr=$4, etiqueta=$5, opciones=$6::jsonb, con_extras=$7, disponible=$8, precio_doble=$9 WHERE id=$1`, [b.id, b.cat, b.nombre, b.descr, b.etiqueta, JSON.stringify(opciones), b.con_extras, b.disponible, base]);
        } else {
          const [{ m }] = await sql<{ m: number }>(`SELECT COALESCE(max(orden),0)::int AS m FROM productos WHERE cat = $1`, [b.cat]);
          await sql(`INSERT INTO productos (id, cat, nombre, descr, etiqueta, opciones, con_extras, disponible, orden, precio_doble) VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9,$10)`, [await idLibre("productos", b.nombre), b.cat, b.nombre, b.descr, b.etiqueta, JSON.stringify(opciones), b.con_extras, b.disponible, m + 1, base]);
        }
        break;
      }
      case "prod.delete": await sql(`DELETE FROM productos WHERE id = $1`, [b.id]); break; // los pedidos viejos conservan su detalle
      case "prod.move": await mover("productos", b.id, b.dir); break;
      case "prod.toggle": await sql(`UPDATE productos SET disponible = $2 WHERE id = $1`, [b.id, b.disponible]); break;
      case "extra.save":
        if (b.id) await sql(`UPDATE extras SET nombre=$2, precio=$3, disponible=$4 WHERE id=$1`, [b.id, b.nombre, b.precio, b.disponible]);
        else await sql(`INSERT INTO extras (id, nombre, precio, disponible) VALUES ($1,$2,$3,$4)`, [await idLibre("extras", b.nombre), b.nombre, b.precio, b.disponible]);
        break;
      case "extra.delete": await sql(`DELETE FROM extras WHERE id = $1`, [b.id]); break;
    }
  } catch (e) {
    console.error(e);
    return Response.json({ error: "No se pudo guardar" }, { status: 500 });
  }
  return Response.json({ ok: true, menu: await getMenu() });
}
