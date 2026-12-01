import { neon } from "@neondatabase/serverless";
import { SEED_CATEGORIAS, SEED_EXTRAS, SEED_PRODUCTOS } from "./seed";

type Row = Record<string, unknown>;
type Pg = { query: (text: string, params?: unknown[]) => Promise<{ rows: unknown[] }> };

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;

// En producción usa Postgres (Neon, desde el Marketplace de Vercel).
// Sin DATABASE_URL usa PGlite (Postgres embebido en archivo) para desarrollo y demos locales.
const g = globalThis as unknown as { __pglite?: Promise<Pg>; __ready?: Promise<void> };

function local() {
  if (process.env.VERCEL) {
    throw new Error("Falta DATABASE_URL: conectá la base Postgres (Neon) al proyecto en Vercel → Storage, y volvé a desplegar.");
  }
  if (!g.__pglite) {
    g.__pglite = import("@electric-sql/pglite").then(
      ({ PGlite }) => new PGlite(process.env.PGLITE_DIR || ".data/pglite") as unknown as Pg,
    );
  }
  return g.__pglite;
}

async function run(text: string, params: unknown[] = []): Promise<Row[]> {
  if (url) {
    const q = neon(url);
    return (await q.query(text, params as unknown[])) as Row[];
  }
  const db = await local();
  const r = await db.query(text, params);
  return r.rows as Row[];
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS productos (
    id text PRIMARY KEY, cat text NOT NULL, nombre text NOT NULL, descr text NOT NULL DEFAULT '',
    precio_doble int NOT NULL, precio_simple int, etiqueta text NOT NULL DEFAULT '',
    disponible boolean NOT NULL DEFAULT true, orden int NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS extras (
    id text PRIMARY KEY, nombre text NOT NULL, precio int NOT NULL, disponible boolean NOT NULL DEFAULT true)`,
  `CREATE TABLE IF NOT EXISTS pedidos (
    id serial PRIMARY KEY, estado text NOT NULL, canal text NOT NULL, entrega text NOT NULL,
    nombre text NOT NULL DEFAULT '', telefono text NOT NULL DEFAULT '', direccion text NOT NULL DEFAULT '',
    zona text NOT NULL DEFAULT '', envio int NOT NULL DEFAULT 0, subtotal int NOT NULL, total int NOT NULL,
    pago text NOT NULL, pago_ok boolean NOT NULL DEFAULT false, comprobante boolean NOT NULL DEFAULT false,
    comentarios text NOT NULL DEFAULT '', items jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE INDEX IF NOT EXISTS pedidos_created_idx ON pedidos (created_at)`,
  `CREATE TABLE IF NOT EXISTS ajustes (key text PRIMARY KEY, value text NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS categorias (
    id text PRIMARY KEY, nombre text NOT NULL, nota text NOT NULL DEFAULT '', orden int NOT NULL DEFAULT 0)`,
  `ALTER TABLE productos ADD COLUMN IF NOT EXISTS opciones jsonb`,
  `ALTER TABLE productos ADD COLUMN IF NOT EXISTS con_extras boolean NOT NULL DEFAULT true`,
  `ALTER TABLE productos ALTER COLUMN precio_doble DROP NOT NULL`,
  `UPDATE productos SET opciones = jsonb_build_array(
      jsonb_build_object('id','simple','nombre','Simple','precio',precio_simple),
      jsonb_build_object('id','doble','nombre','Doble','precio',precio_doble,'def',true))
    WHERE opciones IS NULL AND precio_simple IS NOT NULL`,
  `UPDATE productos SET opciones = jsonb_build_array(jsonb_build_object('id','unico','nombre','Único','precio',COALESCE(precio_doble,0),'def',true))
    WHERE opciones IS NULL`,
  `INSERT INTO categorias (id, nombre, orden) SELECT DISTINCT cat, initcap(cat), 1 FROM productos WHERE cat NOT IN (SELECT id FROM categorias)`,
  `UPDATE categorias SET nombre = 'Hamburguesas', nota = 'Todas llevan doble medallón, cheddar y porción de papas incluida.' WHERE id = 'burgers' AND nombre = 'Burgers' AND nota = ''`,
  `ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS geo jsonb`,
  `ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS zona_confirmar boolean NOT NULL DEFAULT false`,
  `CREATE TABLE IF NOT EXISTS conversaciones (
    id text PRIMARY KEY, canal text NOT NULL, telefono text NOT NULL DEFAULT '',
    mensajes jsonb NOT NULL DEFAULT '[]', updated_at timestamptz NOT NULL DEFAULT now())`,
  `ALTER TABLE conversaciones ADD COLUMN IF NOT EXISTS estado jsonb`,
];

async function init() {
  for (const s of SCHEMA) await run(s);
  const [{ n }] = (await run(`SELECT count(*)::int AS n FROM productos`)) as { n: number }[];
  if (n === 0) {
    for (const c of SEED_CATEGORIAS) {
      await run(`INSERT INTO categorias (id, nombre, nota, orden) VALUES ($1,$2,$3,$4) ON CONFLICT (id) DO NOTHING`, [c.id, c.nombre, c.nota, c.orden]);
    }
    for (const p of SEED_PRODUCTOS) {
      const def = p.opciones.find((o) => o.def) ?? p.opciones[0];
      await run(
        `INSERT INTO productos (id, cat, nombre, descr, precio_doble, etiqueta, orden, opciones, con_extras)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9) ON CONFLICT (id) DO NOTHING`,
        [p.id, p.cat, p.nombre, p.descr, def.precio, p.etiqueta, p.orden, JSON.stringify(p.opciones), true],
      );
    }
    for (const e of SEED_EXTRAS) {
      await run(`INSERT INTO extras (id, nombre, precio) VALUES ($1,$2,$3) ON CONFLICT (id) DO NOTHING`, [e.id, e.nombre, e.precio]);
    }
  }
}

// Si dos instancias arrancan a la vez y chocan al crear tablas/columnas, se reintenta (las migraciones son idempotentes)
async function iniciar() {
  for (let i = 0; ; i++) {
    try { return await init(); } catch (e) {
      if (i >= 3) throw e;
      await new Promise((r) => setTimeout(r, 400 * (i + 1) + Math.random() * 300));
    }
  }
}

export async function sql<T = Row>(text: string, params: unknown[] = []): Promise<T[]> {
  g.__ready ??= iniciar().catch((e) => {
    g.__ready = undefined;
    throw e;
  });
  await g.__ready;
  return (await run(text, params)) as unknown as T[];
}

export async function getAjuste(key: string, def: string): Promise<string> {
  const r = await sql<{ value: string }>(`SELECT value FROM ajustes WHERE key = $1`, [key]);
  return r[0]?.value ?? def;
}

export async function setAjuste(key: string, value: string) {
  await sql(
    `INSERT INTO ajustes (key, value) VALUES ($1,$2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
    [key, value],
  );
}
