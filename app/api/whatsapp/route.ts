import { after } from "next/server";
import { MSG_ERROR, responder } from "@/lib/agent";
import { marcarComprobante } from "@/lib/orders";
import { enviarWhatsApp, firmaValida } from "@/lib/whatsapp";

export const maxDuration = 60;

// Verificación del webhook (Meta llama una vez al configurarlo)
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  if (q.get("hub.mode") === "subscribe" && process.env.WHATSAPP_VERIFY_TOKEN && q.get("hub.verify_token") === process.env.WHATSAPP_VERIFY_TOKEN) {
    return new Response(q.get("hub.challenge") ?? "", { status: 200 });
  }
  return new Response("Forbidden", { status: 403 });
}

type WaMsg = { from: string; id: string; type: string; text?: { body: string } };
type WaBody = { entry?: { changes?: { value?: { messages?: WaMsg[] } }[] }[] };

export async function POST(req: Request) {
  const raw = await req.text();
  if (!firmaValida(raw, req.headers.get("x-hub-signature-256"))) return new Response("Bad signature", { status: 401 });
  let body: WaBody;
  try { body = JSON.parse(raw); } catch { return new Response("ok"); }

  const mensajes: WaMsg[] = (body.entry ?? []).flatMap((e) => (e.changes ?? []).flatMap((c) => c.value?.messages ?? []));
  // Respondemos 200 enseguida y procesamos después, para que Meta no reintente
  after(async () => {
    for (const m of mensajes) {
      try {
        if (m.type === "text" && m.text?.body) {
          const r = await responder({ sesion: `wa:${m.from}`, canal: "whatsapp", telefono: m.from, texto: m.text.body });
          await enviarWhatsApp(m.from, r.reply + (r.chips?.length ? `\n\n👉 ${r.chips.join(" · ")}` : ""));
        } else if (m.type === "image" || m.type === "document") {
          const p = await marcarComprobante(m.from);
          await enviarWhatsApp(
            m.from,
            p ? `¡Recibimos el comprobante del pedido #${p.id}! En cuanto lo confirmemos entra a la plancha 🔥` : "Recibí tu archivo 🙌 Si es un comprobante, primero armemos el pedido y después lo mandás.",
          );
        } else {
          await enviarWhatsApp(m.from, "Por ahora solo leo mensajes de texto y comprobantes en foto 😸");
        }
      } catch (e) {
        console.error("whatsapp error", e);
        await enviarWhatsApp(m.from, MSG_ERROR).catch(() => {});
      }
    }
  });
  return new Response("ok");
}
