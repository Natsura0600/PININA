// Prueba del ciclo del agente con un modelo simulado (no gasta tokens ni necesita clave).
// Uso: PGLITE_DIR=/tmp/pinina-test npx tsx scripts/test-agent.ts
import { MockLanguageModelV4 } from "ai/test";
import { responder } from "../lib/agent";
import { setAjuste, sql } from "../lib/db";

const usage = { inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined }, outputTokens: { total: 1, text: 1, reasoning: undefined } };
const llamada = (toolName: string, input: object, id: string) => ({
  content: [{ type: "tool-call" as const, toolCallId: id, toolName, input: JSON.stringify(input) }],
  finishReason: { unified: "tool-calls" as const, raw: undefined }, usage, warnings: [],
});
const texto = (t: string) => ({ content: [{ type: "text" as const, text: t }], finishReason: { unified: "stop" as const, raw: undefined }, usage, warnings: [] });

async function main() {
  await setAjuste("local_modo", "abierto");
  await setAjuste("bot", "on");
  const guion = [
    llamada("ver_carta", {}, "c1"),
    llamada("crear_pedido", { items: [{ producto: "oklahoma", tamano: "doble", cantidad: 1, extras: ["extra-papas"] }], entrega: "delivery", nombre: "Test", direccion: "Mitre 100", zona: "centro", pago: "transferencia" }, "c2"),
    llamada("crear_pedido", { items: [{ producto: "pizza" }], entrega: "retiro", nombre: "Test", pago: "efectivo" }, "c3"),
    texto("¡Listo, pedido cargado!"),
  ];
  let paso = 0;
  const vistos: unknown[] = [];
  const modelo = new MockLanguageModelV4({
    doGenerate: async (opts) => {
      vistos.push(JSON.stringify(opts.prompt).length);
      return guion[paso++];
    },
  });
  const r = await responder({ sesion: "wa:5491122223333", canal: "whatsapp", telefono: "5491122223333", texto: "quiero una oklahoma", modelo });
  console.log("respuesta:", r);
  console.log("pasos del modelo:", paso);
  const pedidos = await sql(`SELECT id, estado, canal, telefono, total, envio, pago FROM pedidos`);
  console.log("pedidos creados:", pedidos);
  const conv = await sql<{ mensajes: unknown[] }>(`SELECT mensajes FROM conversaciones WHERE id='wa:5491122223333'`);
  console.log("mensajes guardados:", conv[0].mensajes.length);

  await setAjuste("bot", "off");
  console.log("bot apagado →", await responder({ sesion: "x".repeat(30), canal: "web", texto: "hola", modelo }));
}
main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
