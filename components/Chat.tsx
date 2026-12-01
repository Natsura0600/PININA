"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

type Msg = { who: "me" | "bot"; text: string; chips?: string[] };

function sesion() {
  try {
    let s = localStorage.getItem("pinina_s");
    if (!s || s.length < 20) { s = crypto.randomUUID(); localStorage.setItem("pinina_s", s); }
    return s;
  } catch { return crypto.randomUUID(); }
}

export default function Chat() {
  const [abierto, setAbierto] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [texto, setTexto] = useState("");
  const [esperando, setEsperando] = useState(false);
  const sid = useRef("");
  const fin = useRef<HTMLDivElement>(null);

  useEffect(() => { sid.current = sesion(); }, []);
  useEffect(() => {
    const abrir = () => setAbierto(true);
    addEventListener("pinina:chat", abrir);
    return () => removeEventListener("pinina:chat", abrir);
  }, []);
  useEffect(() => {
    if (!abierto) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [abierto]);
  useEffect(() => { fin.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, esperando, abierto]);

  async function enviar(t: string) {
    const limpio = t.trim();
    if (!limpio || esperando) return;
    setMsgs((m) => [...m, { who: "me", text: limpio }]);
    setTexto(""); setEsperando(true);
    try {
      const r = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ session: sid.current, text: limpio }) });
      const d = await r.json();
      setMsgs((m) => [...m, { who: "bot", text: d.reply || "Error", chips: Array.isArray(d.chips) ? d.chips : [] }]);
    } catch {
      setMsgs((m) => [...m, { who: "bot", text: "No pude conectarme, probá de nuevo 😅" }]);
    } finally { setEsperando(false); }
  }

  return (
    <>
      {abierto && (
        <div role="dialog" aria-label="Chat con Pinina" className="sheet fixed inset-0 z-50 flex h-dvh flex-col overflow-hidden bg-crema sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[540px] sm:w-96 sm:rounded-3xl sm:border-2 sm:border-linea sm:shadow-2xl sm:shadow-black/30">
          <div className="flex items-center gap-3 bg-azul px-4 py-3 text-white">
            <Image src="/icon.png" alt="" width={36} height={36} className="h-9 w-9 rounded-full" />
            <div><b className="block leading-tight">Pinina</b><span className="text-xs text-white/80">asistente de pedidos</span></div>
            <button onClick={() => setAbierto(false)} aria-label="Cerrar chat" className="ml-auto grid h-10 w-10 place-items-center rounded-full bg-white/15 text-2xl leading-none hover:bg-white/25">×</button>
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto p-3" aria-live="polite">
            <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-white p-3 text-sm">¡Hola! 👋 Soy el asistente de <b>Pinina</b>. Contame qué te anotás y te armo el pedido 😸</div>
            {msgs.length === 0 && (
              <div className="flex flex-wrap gap-2">
                {["¿Qué burgers tienen?", "Una Oklahoma doble", "¿Hacen delivery?"].map((t) => (
                  <button key={t} onClick={() => enviar(t)} className="rounded-full border border-azul/40 px-3 py-1.5 text-sm font-semibold text-azul hover:bg-azul hover:text-white">{t}</button>
                ))}
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i}>
                <div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl p-3 text-sm ${m.who === "me" ? "ml-auto rounded-tr-sm bg-azul text-white" : "rounded-tl-sm bg-white"}`}>{m.text.replace(/\*(.+?)\*/g, "$1").replace(/_(.+?)_/g, "$1")}</div>
                {m.chips && m.chips.length > 0 && i === msgs.length - 1 && !esperando && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {m.chips.map((c) => <button key={c} onClick={() => enviar(c)} className="rounded-full border border-azul/40 bg-white px-3 py-1.5 text-sm font-semibold text-azul hover:bg-azul hover:text-white">{c}</button>)}
                  </div>
                )}
              </div>
            ))}
            {esperando && <div className="w-16 rounded-2xl bg-white p-3 text-center text-sm text-tinta/60">···</div>}
            <div ref={fin} />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); enviar(texto); }} className="flex gap-2 border-t border-linea bg-white p-2">
            <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Escribí un mensaje" aria-label="Mensaje" maxLength={500} className="min-w-0 flex-1 rounded-full bg-crema px-4 py-2.5" />
            <button className="btn btn-azul !min-h-0 !px-4 !py-2" disabled={esperando || !texto.trim()} aria-label="Enviar">➤</button>
          </form>
        </div>
      )}
    </>
  );
}
