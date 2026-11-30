import { z } from "zod";
import { ESTADOS, LOCAL, ZONAS, type Estado } from "./config";
import { getAjuste, sql } from "./db";
import { estadoLocal } from "./horario";

export type Producto = {
  id: string; cat: string; nombre: string; descr: string;
  precio_doble: number; precio_simple: number | null; etiqueta: string; disponible: boolean; orden: number;
};
export type Extra = { id: string; nombre: string; precio: number; disponible: boolean };
export type Linea = { producto: string; nombre: string; tamano: "simple" | "doble"; cantidad: number; extras: string[]; nota: string; texto: string; precio: number };
export type Pedido = {
  id: number; estado: Estado; canal: string; entrega: string; nombre: string; telefono: string; direccion: string;
  zona: string; envio: number; subtotal: number; total: number; pago: string; pago_ok: boolean; comprobante: boolean;
  comentarios: string; items: Linea[]; created_at: string; updated_at: string;
};

export const money = (n: number) => "$" + Number(n || 0).toLocaleString("es-AR");

export async function getMenu() {
  const productos = await sql<Producto>(`SELECT * FROM productos ORDER BY orden, nombre`);
  const extras = await sql<Extra>(`SELECT * FROM extras ORDER BY nombre`);
  return { productos, extras, zonas: ZONAS };
}

export const ItemSchema = z.object({
  producto: z.string().min(1),
  tamano: z.enum(["simple", "doble"]).default("doble"),
  cantidad: z.number().int().min(1).max(20).default(1),
  extras: z.array(z.string()).max(10).default([]),
  nota: z.string().max(120).default(""),
});

export const PedidoSchema = z.object({
  items: z.array(ItemSchema).min(1).max(30),
  entrega: z.enum(["retiro", "delivery"]),
  nombre: z.string().trim().min(1, "Falta el nombre").max(60),
  telefono: z.string().trim().max(30).default(""),
  direccion: z.string().trim().max(160).default(""),
  zona: z.string().default(""),
  pago: z.enum(["efectivo", "transferencia"]),
  comentarios: z.string().max(200).default(""),
});
export type PedidoInput = z.infer<typeof PedidoSchema>;

export class PedidoError extends Error {}

function priceLines(items: z.infer<typeof ItemSchema>[], productos: Producto[], extras: Extra[]) {
  const lineas: Linea[] = [];
  for (const it of items) {
    const p = productos.find((x) => x.id === it.producto);
    if (!p) throw new PedidoError(`No existe el producto "${it.producto}".`);
    if (!p.disponible) throw new PedidoError(`${p.nombre} está agotado por hoy.`);
    if (it.tamano === "simple" && p.precio_simple == null) throw new PedidoError(`${p.nombre} no tiene versión simple.`);
    let unit = it.tamano === "simple" ? p.precio_simple! : p.precio_doble;
    const exNombres: string[] = [];
    for (const eid of it.extras) {
      const e = extras.find((x) => x.id === eid);
      if (!e) throw new PedidoError(`No existe el extra "${eid}".`);
      if (!e.disponible) throw new PedidoError(`${e.nombre} está agotado.`);
      unit += e.precio;
      exNombres.push(e.nombre.toLowerCase());
    }
    const texto =
      `${it.cantidad}x ${p.nombre} ${it.tamano}` +
      (exNombres.length ? ` + ${exNombres.join(" + ")}` : "") +
      (it.nota ? ` (${it.nota})` : "");
    lineas.push({ producto: p.id, nombre: p.nombre, tamano: it.tamano, cantidad: it.cantidad, extras: it.extras, nota: it.nota, texto, precio: unit * it.cantidad });
  }
  return lineas;
}

export async function crearPedido(raw: unknown, canal: "web" | "whatsapp" | "mostrador", opts?: { pagoOk?: boolean; tarjeta?: boolean }) {
  const input = PedidoSchema.parse(raw);
  if (canal !== "mostrador") {
    const l = await estadoLocal();
    if (!l.abierto) throw new PedidoError(`Ahora estamos cerrados. ${LOCAL.horarioTexto}.`);
  }
  const { productos, extras } = await getMenu();
  const lineas = priceLines(input.items, productos, extras);
  const subtotal = lineas.reduce((s, l) => s + l.precio, 0);
  let envio = 0;
  let zonaNombre = "";
  if (input.entrega === "delivery") {
    if (input.direccion.length < 4) throw new PedidoError("Falta la dirección para el delivery.");
    const z = ZONAS.find((x) => x.id === input.zona);
    if (!z) throw new PedidoError("Elegí una zona de entrega válida.");
    envio = z.precio;
    zonaNombre = z.nombre;
  }
  const total = subtotal + envio;
  const transferencia = input.pago === "transferencia" && canal !== "mostrador";
  const estado: Estado = transferencia ? "esperando_pago" : "preparando";
  const pagoOk = opts?.pagoOk ?? (canal === "mostrador");
  const [row] = await sql<Pedido>(
    `INSERT INTO pedidos (estado, canal, entrega, nombre, telefono, direccion, zona, envio, subtotal, total, pago, pago_ok, comentarios, items)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING *`,
    [estado, canal, input.entrega, input.nombre, input.telefono, input.direccion, zonaNombre, envio, subtotal, total, opts?.tarjeta ? "tarjeta" : input.pago, pagoOk, input.comentarios, JSON.stringify(lineas)],
  );
  return row;
}

export async function listarPedidos(): Promise<Pedido[]> {
  // Activos de siempre + cerrados de las últimas 12 horas
  return sql<Pedido>(
    `SELECT * FROM pedidos
     WHERE estado NOT IN ('entregado','cancelado') OR updated_at > now() - interval '12 hours'
     ORDER BY created_at ASC LIMIT 300`,
  );
}

export async function getPedido(id: number) {
  const r = await sql<Pedido>(`SELECT * FROM pedidos WHERE id = $1`, [id]);
  return r[0] ?? null;
}

const SIGUIENTE: Record<string, Estado[]> = {
  esperando_pago: ["preparando", "cancelado"],
  preparando: ["listo", "en_camino", "cancelado"],
  listo: ["entregado", "cancelado"],
  en_camino: ["entregado", "cancelado"],
  entregado: [],
  cancelado: [],
};

export async function cambiarEstado(id: number, estado: Estado) {
  if (!ESTADOS.includes(estado)) throw new PedidoError("Estado inválido");
  const p = await getPedido(id);
  if (!p) throw new PedidoError("Pedido inexistente");
  if (!SIGUIENTE[p.estado].includes(estado)) throw new PedidoError(`No se puede pasar de ${p.estado} a ${estado}`);
  if (p.estado === "esperando_pago" && estado === "preparando") {
    await sql(`UPDATE pedidos SET estado=$2, pago_ok=true, updated_at=now() WHERE id=$1`, [id, estado]);
  } else {
    await sql(`UPDATE pedidos SET estado=$2, updated_at=now(), pago_ok = CASE WHEN $2='entregado' AND pago IN ('efectivo','tarjeta') THEN true ELSE pago_ok END WHERE id=$1`, [id, estado]);
  }
  const nuevo = (await getPedido(id))!;
  return nuevo;
}

export async function marcarComprobante(telefono: string) {
  const r = await sql<Pedido>(
    `UPDATE pedidos SET comprobante = true, updated_at = now()
     WHERE id = (SELECT id FROM pedidos WHERE telefono = $1 AND estado = 'esperando_pago' ORDER BY id DESC LIMIT 1)
     RETURNING *`,
    [telefono],
  );
  return r[0] ?? null;
}

export const ESTADO_TEXTO: Record<Estado, string> = {
  esperando_pago: "Esperando el pago",
  preparando: "En la plancha",
  listo: "Listo para retirar",
  en_camino: "En camino",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

// ---- Caja y reportes ----
export async function reporteCaja(dias: number) {
  const desde = `((now() AT TIME ZONE '${LOCAL.tz}')::date - ($1::int - 1))`;
  const pedidos = await sql<Pedido & { dia: string }>(
    `SELECT *, to_char(created_at AT TIME ZONE '${LOCAL.tz}', 'YYYY-MM-DD') AS dia
     FROM pedidos
     WHERE estado <> 'cancelado' AND (created_at AT TIME ZONE '${LOCAL.tz}')::date >= ${desde}
     ORDER BY created_at`,
    [dias],
  );
  const cancelados = (await sql<{ n: number }>(
    `SELECT count(*)::int AS n FROM pedidos WHERE estado = 'cancelado' AND (created_at AT TIME ZONE '${LOCAL.tz}')::date >= ${desde}`,
    [dias],
  ))[0].n;
  const total = pedidos.reduce((s, p) => s + p.total, 0);
  const porPago: Record<string, number> = {};
  const porEntrega: Record<string, number> = {};
  const porCanal: Record<string, number> = {};
  const porDia: Record<string, { total: number; pedidos: number }> = {};
  const top: Record<string, { nombre: string; cantidad: number; total: number }> = {};
  for (const p of pedidos) {
    porPago[p.pago] = (porPago[p.pago] || 0) + p.total;
    porEntrega[p.entrega] = (porEntrega[p.entrega] || 0) + 1;
    porCanal[p.canal] = (porCanal[p.canal] || 0) + 1;
    const d = (porDia[p.dia] ??= { total: 0, pedidos: 0 });
    d.total += p.total; d.pedidos += 1;
    for (const l of p.items) {
      const t = (top[l.producto] ??= { nombre: l.nombre, cantidad: 0, total: 0 });
      t.cantidad += l.cantidad; t.total += l.precio;
    }
  }
  const pendienteCobro = pedidos.filter((p) => !p.pago_ok && p.estado !== "entregado").reduce((s, p) => s + p.total, 0);
  return {
    dias, total, cantidad: pedidos.length, cancelados,
    ticket: pedidos.length ? Math.round(total / pedidos.length) : 0,
    pendienteCobro, porPago, porEntrega, porCanal,
    porDia: Object.entries(porDia).sort(([a], [b]) => a.localeCompare(b)).map(([dia, v]) => ({ dia, ...v })),
    top: Object.values(top).sort((a, b) => b.cantidad - a.cantidad),
  };
}

export async function botActivo() {
  return (await getAjuste("bot", "on")) === "on";
}
