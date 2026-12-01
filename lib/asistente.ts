// Asistente básico de pedidos: no usa IA, así que funciona siempre (sin créditos ni claves).
// Entiende pedidos escritos ("2 oklahoma simple y una clásica con extra medallón"), guía paso a paso
// y cotiza el envío por dirección. Es el respaldo cuando el modelo de IA no está disponible.
import { cotizarEnvio } from "./envio";
import { estadoLocal } from "./horario";
import { getNegocio, horarioTexto, type Zona } from "./negocio";
import { PedidoError, crearPedido, getMenu, getPedido, money, opcionDef, priceLines, ESTADO_TEXTO, type Extra, type Producto } from "./orders";
import { sql } from "./db";

type ItemIn = { producto: string; opcion?: string; cantidad: number; extras: string[]; nota: string };
export type EstadoAsistente = {
  items: ItemIn[]; paso: "" | "nombre" | "entrega" | "direccion" | "zona" | "pago" | "confirmar";
  nombre?: string; entrega?: "retiro" | "delivery"; direccion?: string; zona?: string; pago?: "efectivo" | "transferencia";
  envio?: { km: number; zona: string; precio: number; exacta: boolean } | null;
};
export type Respuesta = { reply: string; chips?: string[] };

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9\s#]/g, " ").replace(/\s+/g, " ").trim();
const NUM: Record<string, number> = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 };
const VACIO: EstadoAsistente = { items: [], paso: "" };

async function cargar(id: string): Promise<EstadoAsistente> {
  const r = await sql<{ estado: EstadoAsistente | null }>(`SELECT estado FROM conversaciones WHERE id = $1`, [id]);
  return r[0]?.estado ?? { ...VACIO };
}
async function guardar(id: string, canal: string, telefono: string, e: EstadoAsistente) {
  await sql(
    `INSERT INTO conversaciones (id, canal, telefono, estado, updated_at) VALUES ($1,$2,$3,$4::jsonb,now())
     ON CONFLICT (id) DO UPDATE SET estado = EXCLUDED.estado, updated_at = now()`,
    [id, canal, telefono, JSON.stringify(e)],
  );
}

/** Encuentra productos mencionados y arma los ítems (cantidad, opción y extras) */
function leerItems(texto: string, productos: Producto[], extras: Extra[]): ItemIn[] {
  const t = " " + norm(texto) + " ";
  const hits: { p: Producto; ini: number; fin: number }[] = [];
  for (const p of productos.filter((x) => x.disponible)) {
    const nombre = norm(p.nombre);
    const i = t.indexOf(" " + nombre + " ");
    if (i >= 0) hits.push({ p, ini: i + 1, fin: i + 1 + nombre.length });
  }
  hits.sort((a, b) => a.ini - b.ini);
  const out: ItemIn[] = [];
  hits.forEach((h, k) => {
    const antes = t.slice(k ? hits[k - 1].fin : 0, h.ini);
    const despues = t.slice(h.fin, k + 1 < hits.length ? hits[k + 1].ini : t.length);
    const mq = /(\d+|un|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\s*(?:x|de|veces)?\s*(?:\w+\s+){0,1}$/.exec(antes.slice(-18));
    const cantidad = Math.min(20, mq ? (NUM[mq[1]] ?? Number(mq[1])) || 1 : 1);
    const ventana = despues + " " + antes.slice(-14);
    const op = h.p.opciones.length > 1 ? h.p.opciones.find((o) => new RegExp(`\\b${norm(o.nombre)}\\b`).test(despues) || new RegExp(`\\b${norm(o.nombre)}\\s*$`).test(antes.slice(-14))) : undefined;
    const ex: string[] = [];
    if (h.p.con_extras) {
      for (const e of extras.filter((x) => x.disponible)) {
        const base = norm(e.nombre.replace(/^extra\s+/i, ""));
        if (new RegExp(`(extra\\s+${base}|${base}\\s+extra)`).test(despues) || new RegExp(`extra\\s+${base}\\s*$`).test(ventana)) {
          const m = new RegExp(`(\\d+|un|una|dos|tres)\\s+(?:extra\\s+)?${base}`).exec(despues);
          const n = m ? NUM[m[1]] ?? Number(m[1]) : 1;
          for (let i = 0; i < Math.min(5, n || 1); i++) ex.push(e.id);
        }
      }
    }
    out.push({ producto: h.p.id, opcion: op?.id, cantidad, extras: ex, nota: /sin (\w+)/.exec(despues)?.[0] ?? "" });
  });
  return out;
}

function resumen(e: EstadoAsistente, productos: Producto[], extras: Extra[]) {
  const lineas = priceLines(e.items, productos, extras);
  const subtotal = lineas.reduce((s, l) => s + l.precio, 0);
  const envio = e.entrega === "delivery" ? e.envio?.precio ?? 0 : 0;
  return { lineas, subtotal, envio, total: subtotal + envio };
}
const lista = (l: { texto: string; precio: number }[]) => l.map((x) => `• ${x.texto} — ${money(x.precio)}`).join("\n");

function siguientePaso(e: EstadoAsistente): EstadoAsistente["paso"] {
  if (!e.items.length) return "";
  if (!e.nombre) return "nombre";
  if (!e.entrega) return "entrega";
  if (e.entrega === "delivery" && !e.envio) return e.direccion ? "zona" : "direccion";
  if (!e.pago) return "pago";
  return "confirmar";
}

function carta(productos: Producto[], categorias: { id: string; nombre: string; nota: string }[], extras: Extra[]) {
  const partes = categorias.map((c) => {
    const ps = productos.filter((p) => p.cat === c.id && p.disponible);
    if (!ps.length) return "";
    return `*${c.nombre}*${c.nota ? `\n_${c.nota}_` : ""}\n` + ps.map((p) => `• ${p.nombre}: ${p.opciones.map((o) => (p.opciones.length > 1 ? `${o.nombre.toLowerCase()} ${money(o.precio)}` : money(o.precio))).join(" / ")}`).join("\n");
  }).filter(Boolean);
  const ex = extras.filter((x) => x.disponible);
  return partes.join("\n\n") + (ex.length ? `\n\n*Extras*\n${ex.map((x) => `• ${x.nombre}: ${money(x.precio)}`).join("\n")}` : "");
}

export async function asistente(opts: { sesion: string; canal: "web" | "whatsapp"; telefono?: string; texto: string }): Promise<Respuesta> {
  const { productos, categorias, extras, zonas } = await getMenu();
  const [n, local] = await Promise.all([getNegocio(), estadoLocal()]);
  const e = await cargar(opts.sesion);
  const raw = opts.texto.trim().slice(0, 300);
  const t = norm(raw);
  const guardarYResponder = async (r: Respuesta) => { await guardar(opts.sesion, opts.canal, opts.telefono ?? "", e); return r; };

  // --- reiniciar
  if (/^(cancelar|reiniciar|empezar de nuevo|borrar todo|vaciar)/.test(t) && !/^cancelar pedido \d/.test(t)) {
    Object.assign(e, VACIO, { items: [] });
    return guardarYResponder({ reply: "Listo, empezamos de nuevo 😸 ¿Qué te gustaría pedir?", chips: ["Ver la carta", "Horarios"] });
  }

  // --- consultas sueltas (no interrumpen un pedido en curso, solo informan)
  const num = /(?:pedido|numero|nro|n°|#)\s*#?\s*(\d{1,6})/.exec(t) ?? (/^#?(\d{1,6})$/.test(t) && e.paso === "" ? /(\d+)/.exec(t) : null);
  if (num && /(estado|pedido|donde|como va|#)/.test(t)) {
    const p = await getPedido(Number(num[1]));
    const mio = p && (!p.telefono || !opts.telefono || p.telefono === opts.telefono);
    return guardarYResponder({ reply: p && mio ? `Tu pedido #${p.id}: *${ESTADO_TEXTO[p.estado]}* · total ${money(p.total)}.` : "No encuentro ese pedido. Revisá el número 🙏" });
  }
  if (/(horario|abren|abris|cierran|cerras|hasta que hora|a que hora|estan abiertos|abierto)/.test(t) && !e.paso) {
    return guardarYResponder({ reply: `${horarioTexto(n)}. Ahora: *${local.texto}* ${local.abierto ? "🟢" : "🔴"}`, chips: local.abierto ? ["Ver la carta", "Hacer un pedido"] : ["Ver la carta"] });
  }
  if (/(carta|menu|que tienen|que hay|burgers|hamburguesas|precios)/.test(t) && !leerItems(raw, productos, extras).length) {
    return guardarYResponder({ reply: carta(productos, categorias, extras) + "\n\nEscribime qué querés, por ejemplo: _una oklahoma doble y dos cheese burger simple_ 🍔", chips: ["Costo de envío"] });
  }
  const pideEnvio = /(envio|delivery|domicilio|cuanto sale|zonas|llegan|reparto|mandan)/.test(t);
  if (pideEnvio && !e.paso) {
    const ordenadas = [...zonas].sort((a: Zona, b: Zona) => a.hastaKm - b.hastaKm);
    return guardarYResponder({ reply: `🛵 *Delivery* (según la distancia al local):\n${ordenadas.map((z) => `• hasta ${z.hastaKm} km (${z.nombre}): ${money(z.precio)}`).join("\n")}\n\nPasame tu dirección (calle y número) y te digo cuánto sale 📍`, chips: ["Retiro por el local"] });
  }

  // --- pedido: agregar / quitar productos en cualquier momento
  if (/(saca|quita|borra|elimina|no quiero)/.test(t)) {
    const quitar = productos.filter((p) => t.includes(norm(p.nombre)));
    if (quitar.length) {
      e.items = e.items.filter((i) => !quitar.some((p) => p.id === i.producto));
      e.paso = siguientePaso(e);
      return guardarYResponder({ reply: e.items.length ? "Listo, lo saqué.\n" + lista(resumen(e, productos, extras).lineas) : "Listo, lo saqué. Tu pedido quedó vacío 🙂", chips: e.items.length ? ["Seguir con el pedido"] : ["Ver la carta"] });
    }
  }
  const nuevos = leerItems(raw, productos, extras);
  if (nuevos.length && e.paso !== "confirmar") {
    if (!local.abierto) return guardarYResponder({ reply: `Ahora estamos cerrados 😴 ${horarioTexto(n)}. Podés ver la carta y volver cuando abramos.`, chips: ["Ver la carta"] });
    e.items.push(...nuevos);
    e.paso = siguientePaso(e);
    const r = resumen(e, productos, extras);
    const sinOpcion = nuevos.filter((i) => { const p = productos.find((x) => x.id === i.producto)!; return !i.opcion && p.opciones.length > 1; });
    const aviso = sinOpcion.length ? `\n\n_${sinOpcion.map((i) => productos.find((x) => x.id === i.producto)!.nombre).join(", ")}: la anoté ${opcionDef(productos.find((x) => x.id === sinOpcion[0].producto)!).nombre.toLowerCase()}. Si la querés de otro tamaño escribí «sacá ${productos.find((x) => x.id === sinOpcion[0].producto)!.nombre.toLowerCase()}» y pedila de nuevo._` : "";
    return guardarYResponder({ reply: `Anotado 🍔\n${lista(r.lineas)}\n*Subtotal: ${money(r.subtotal)}*${aviso}\n\n${preguntaDe(e.paso)}`, chips: chipsDe(e.paso, zonas) });
  }

  // --- pasos guiados
  switch (e.paso) {
    case "nombre": {
      const nombre = raw.replace(/^(me llamo|soy|mi nombre es|nombre:?)\s+/i, "").replace(/[^\p{L}\s.'-]/gu, "").trim().slice(0, 40);
      if (nombre.length < 2) return guardarYResponder({ reply: "¿Con qué nombre lo anoto? 🙂" });
      e.nombre = nombre.replace(/\b\p{L}/gu, (c) => c.toUpperCase());
      e.paso = siguientePaso(e);
      return guardarYResponder({ reply: `¡Gracias, ${e.nombre}! ${preguntaDe(e.paso)}`, chips: chipsDe(e.paso, zonas) });
    }
    case "entrega": {
      if (/(retir|paso|buscar|local|take)/.test(t)) e.entrega = "retiro";
      else if (/(deliver|envio|domicilio|casa|mandar|traer)/.test(t)) e.entrega = "delivery";
      else return guardarYResponder({ reply: "¿Lo retirás por el local o te lo llevamos?", chips: chipsDe("entrega", zonas) });
      e.paso = siguientePaso(e);
      return guardarYResponder({ reply: preguntaDe(e.paso), chips: chipsDe(e.paso, zonas) });
    }
    case "direccion":
    case "zona": {
      if (e.paso === "zona") {
        const z = zonas.find((x) => t.includes(norm(x.nombre)) || t === x.id);
        if (z) { e.envio = { km: 0, zona: z.nombre, precio: z.precio, exacta: false }; e.zona = z.id; e.paso = siguientePaso(e); const r = resumen(e, productos, extras); return guardarYResponder({ reply: `Envío ${z.nombre}: ${money(z.precio)}. Total hasta ahora: *${money(r.total)}*.\n\n${preguntaDe(e.paso)}`, chips: chipsDe(e.paso, zonas) }); }
      }
      if (raw.length < 4) return guardarYResponder({ reply: "Pasame la dirección completa (calle y número) 📍" });
      e.direccion = raw;
      const c = await cotizarEnvio(raw);
      if (c.encontrada && c.zona) {
        e.envio = { km: c.km!, zona: c.zona.nombre, precio: c.zona.precio, exacta: c.exacta }; e.paso = siguientePaso(e);
        const r = resumen(e, productos, extras);
        return guardarYResponder({ reply: `📍 ${raw}: a ${String(c.km).replace(".", ",")} km del local (${c.zona.nombre}). Envío *${money(c.zona.precio)}* → total *${money(r.total)}*.${c.exacta ? "" : "\n_Es una ubicación aproximada: el local la va a confirmar._"}\n\n${preguntaDe(e.paso)}`, chips: chipsDe(e.paso, zonas) });
      }
      if (c.encontrada && c.fuera) { e.direccion = undefined; return guardarYResponder({ reply: `Tu dirección queda a ${String(c.km).replace(".", ",")} km del local y llegamos hasta ${c.maxKm} km 😕 Podés retirar por el local.`, chips: ["Retiro por el local"] }); }
      e.paso = "zona";
      return guardarYResponder({ reply: "No pude ubicar esa dirección en el mapa 🤔 Probá con calle y número, o elegí tu zona:", chips: zonas.map((z) => `${z.nombre} ${money(z.precio)}`) });
    }
    case "pago": {
      if (/(efectivo|cash|plata)/.test(t)) e.pago = "efectivo"; else if (/(transfer|alias|mercado|cbu|cvu)/.test(t)) e.pago = "transferencia";
      else return guardarYResponder({ reply: "¿Pagás en efectivo o por transferencia?", chips: ["Efectivo", "Transferencia"] });
      e.paso = siguientePaso(e);
      return guardarYResponder(await pedirConfirmacion(e, productos, extras));
    }
    case "confirmar": {
      if (/^(si|sii|dale|ok|okey|listo|confirmo|confirmar|confirmado|metele|va)\b/.test(t) || t.includes("confirm")) {
        try {
          const p = await crearPedido({ items: e.items, entrega: e.entrega, nombre: e.nombre, telefono: opts.telefono ?? "", direccion: e.direccion ?? "", zona: e.zona ?? "", pago: e.pago }, opts.canal);
          Object.assign(e, VACIO, { items: [] });
          return guardarYResponder({ reply: `¡Pedido #${p.id} confirmado! 🎉 Total *${money(p.total)}*.\n${p.pago === "transferencia" ? `Para que arranque, transferí al alias *${n.alias || "(consultá el alias en el local)"}* y mandanos el comprobante por acá. En cuanto lo confirmamos entra a la plancha 🔥` : "Pagás en efectivo al recibirlo. Ya está en cocina 🔥"}\n\nPodés seguirlo escribiendo «pedido ${p.id}».` });
        } catch (err) {
          if (err instanceof PedidoError) { return guardarYResponder({ reply: `No pude cargar el pedido: ${err.message}`, chips: ["Cancelar pedido"] }); }
          throw err;
        }
      }
      if (/^(no|cambiar|cambio|corregir)/.test(t)) { e.pago = undefined; e.paso = "pago"; return guardarYResponder({ reply: "Dale, ¿qué querés cambiar? Podés escribir otra burger, «sacá …», o decime cómo pagás de nuevo. También podés escribir «empezar de nuevo».", chips: ["Efectivo", "Transferencia", "Empezar de nuevo"] }); }
      return guardarYResponder(await pedirConfirmacion(e, productos, extras));
    }
  }

  // --- sin contexto
  if (/^(hola|buenas|buen dia|buenas tardes|buenas noches|hey|ola)/.test(t) || !t) {
    return guardarYResponder({ reply: `¡Hola! 👋 Soy el asistente de *${n.nombre}*. Contame qué querés pedir (ej: _una oklahoma doble_) o mirá la carta 😸`, chips: ["Ver la carta", "Horarios", "Costo de envío"] });
  }
  if (/(hacer un pedido|quiero pedir|quiero una|pedir|pedido)/.test(t)) {
    return guardarYResponder({ reply: "¡Dale! Escribime qué querés, por ejemplo: _dos cheese burger simple y una oklahoma doble con extra medallón_ 🍔", chips: ["Ver la carta"] });
  }
  return guardarYResponder({ reply: "No te entendí del todo 🙈 Escribí el nombre de la burger que querés (ej: _clásica doble_) o tocá una opción.", chips: ["Ver la carta", "Horarios", "Costo de envío"] });
}

function preguntaDe(p: EstadoAsistente["paso"]) {
  return { "": "", nombre: "¿A nombre de quién lo anoto?", entrega: "¿Lo retirás por el local o te lo llevamos? 🛵", direccion: "Pasame tu dirección (calle y número) y calculo el envío 📍", zona: "Elegí tu zona de entrega:", pago: "¿Cómo pagás?", confirmar: "" }[p];
}
function chipsDe(p: EstadoAsistente["paso"], zonas: Zona[]): string[] {
  if (p === "nombre") return ["Agregar otra burger"].slice(0, 0);
  if (p === "entrega") return ["Retiro por el local", "Delivery"];
  if (p === "pago") return ["Efectivo", "Transferencia"];
  if (p === "zona") return zonas.map((z) => `${z.nombre} ${money(z.precio)}`);
  return [];
}
async function pedirConfirmacion(e: EstadoAsistente, productos: Producto[], extras: Extra[]): Promise<Respuesta> {
  const r = resumen(e, productos, extras);
  const dest = e.entrega === "delivery" ? `🛵 Delivery a ${e.direccion} (${e.envio?.zona}): ${money(r.envio)}` : "🏪 Retiro por el local";
  return { reply: `Este es tu pedido:\n${lista(r.lineas)}\n${dest}\n💳 ${e.pago === "efectivo" ? "Efectivo" : "Transferencia"}\n*Total: ${money(r.total)}*\n\n¿Lo confirmo?`, chips: ["✅ Confirmar", "Cambiar algo"] };
}
