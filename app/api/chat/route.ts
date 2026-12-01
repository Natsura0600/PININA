import { MSG_ERROR, responder } from "@/lib/agent";

export const maxDuration = 60;

// Límite simple por sesión para que nadie queme tokens: 30 mensajes cada 10 minutos por instancia
const hits = new Map<string, number[]>();
function limitado(k: string) {
  const now = Date.now();
  const arr = (hits.get(k) ?? []).filter((t) => now - t < 600_000);
  arr.push(now);
  hits.set(k, arr);
  return arr.length > 30;
}

export async function POST(req: Request) {
  const { session, text } = (await req.json().catch(() => ({}))) as { session?: string; text?: string };
  if (!session || session.length < 20 || session.length > 80 || !text?.trim()) {
    return Response.json({ reply: "Mensaje inválido" }, { status: 400 });
  }
  if (limitado(session)) return Response.json({ reply: "Vas muy rápido 😅 esperá un ratito y seguimos." }, { status: 429 });
  try {
    const r = await responder({ sesion: `web:${session}`, canal: "web", texto: text });
    return Response.json({ reply: r.reply, chips: r.chips ?? [] });
  } catch (e) {
    console.error("chat error", e);
    return Response.json({ reply: MSG_ERROR }, { status: 500 });
  }
}
