import Link from "next/link";
import { notFound } from "next/navigation";
import { getNegocio } from "@/lib/negocio";
import { ESTADO_TEXTO, getPedido, money } from "@/lib/orders";
import Refresh from "./Refresh";

export const dynamic = "force-dynamic";
export const metadata = { title: "Seguí tu pedido · Pinina", robots: { index: false } };

export default async function Seguimiento({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = Number.isInteger(Number(id)) ? await getPedido(Number(id)) : null;
  if (!p) notFound();
  const n = await getNegocio();

  const delivery = p.entrega === "delivery";
  const pasos = [
    ...(p.pago === "transferencia" ? [{ k: "esperando_pago", t: "Pago", e: "🏦" }] : []),
    { k: "preparando", t: "En la plancha", e: "🔥" },
    { k: "listo", t: delivery ? "En camino" : "Listo", e: delivery ? "🛵" : "🛍" },
    { k: "entregado", t: "Entregado", e: "🎉" },
  ];
  const actual = p.estado === "en_camino" ? "listo" : p.estado;
  const idx = Math.max(0, pasos.findIndex((x) => x.k === actual));
  const cancelado = p.estado === "cancelado";
  const pct = pasos.length > 1 ? (idx / (pasos.length - 1)) * 100 : 0;

  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <Refresh activo={!["entregado", "cancelado"].includes(p.estado)} />
      <Link href="/" className="text-sm font-semibold text-azul">← Volver a la carta</Link>
      <h1 className="rise mt-3 text-4xl font-bold text-azul">Pedido #{p.id}</h1>
      <p className="rise text-xl font-semibold" style={{ "--d": "80ms" } as React.CSSProperties}>{ESTADO_TEXTO[p.estado]}</p>

      {cancelado ? (
        <p className="rise mt-6 rounded-3xl bg-red-100 p-5 font-semibold text-red-800">Este pedido fue cancelado. Escribinos si querés que lo veamos.</p>
      ) : (
        <div className="rise mt-8 rounded-[1.75rem] bg-white p-6" style={{ "--d": "140ms" } as React.CSSProperties}>
          <div className="relative mx-2 mt-2 h-2 rounded-full bg-crema">
            <div className="absolute inset-y-0 left-0 rounded-full bg-azul transition-all duration-1000 ease-out" style={{ width: `${pct}%` }} />
            <span className="absolute -top-4 text-3xl transition-all duration-1000 ease-out" style={{ left: `calc(${pct}% - 16px)` }}>🍔</span>
          </div>
          <ol className="mt-8 grid text-center" style={{ gridTemplateColumns: `repeat(${pasos.length}, minmax(0, 1fr))` }}>
            {pasos.map((x, i) => (
              <li key={x.k} className={`transition-opacity ${i <= idx ? "opacity-100" : "opacity-40"}`}>
                <span className={`mx-auto grid h-12 w-12 place-items-center rounded-full text-2xl ${i === idx ? "bg-sol" : i < idx ? "bg-azul text-white" : "bg-crema"}`}>{i < idx ? "✓" : x.e}</span>
                <span className="mt-2 block text-xs font-bold">{x.t}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {p.estado === "esperando_pago" && (
        <p className="rise mt-5 rounded-3xl bg-white p-5 text-sm" style={{ "--d": "220ms" } as React.CSSProperties}>
          Transferí <b>{money(p.total)}</b> al alias <b className="select-all">{n.alias || "el que te pasó el local"}</b> y mandanos el comprobante por el chat o WhatsApp con el número de pedido.
        </p>
      )}

      <div className="rise mt-5 rounded-3xl bg-white p-5" style={{ "--d": "280ms" } as React.CSSProperties}>
        <h2 className="mb-2 font-bold text-azul">Tu pedido</h2>
        <ul className="space-y-1 text-sm">{p.items.map((l, i) => <li key={i} className="flex justify-between gap-3"><span>{l.texto}</span><b>{money(l.precio)}</b></li>)}</ul>
        {p.envio > 0 && <p className="mt-2 flex justify-between border-t border-linea pt-2 text-sm"><span>Envío</span><b>{money(p.envio)}</b></p>}
        <p className="mt-2 flex justify-between border-t border-linea pt-2 text-lg font-bold text-azul"><span>Total</span><span>{money(p.total)}</span></p>
      </div>
    </main>
  );
}
