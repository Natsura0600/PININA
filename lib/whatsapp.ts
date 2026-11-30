import { createHmac, timingSafeEqual } from "node:crypto";

const GRAPH = "https://graph.facebook.com/v21.0";

export const waConfigurado = () => Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID);

export async function enviarWhatsApp(a: string, texto: string) {
  if (!waConfigurado()) return false;
  const r = await fetch(`${GRAPH}/${process.env.WHATSAPP_PHONE_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to: a, type: "text", text: { body: texto, preview_url: false } }),
  });
  if (!r.ok) console.error("WhatsApp send failed", r.status, await r.text().catch(() => ""));
  return r.ok;
}

// Meta firma cada webhook con el App Secret (X-Hub-Signature-256)
export function firmaValida(raw: string, header: string | null) {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret) return process.env.NODE_ENV !== "production"; // en producción exige la firma
  if (!header?.startsWith("sha256=")) return false;
  const esperado = Buffer.from(createHmac("sha256", secret).update(raw).digest("hex"));
  const recibido = Buffer.from(header.slice(7));
  return esperado.length === recibido.length && timingSafeEqual(esperado, recibido);
}
