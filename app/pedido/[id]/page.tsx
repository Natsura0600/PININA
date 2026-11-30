import Link from "next/link";
import { notFound } from "next/navigation";
import { getPedido, ESTADO_TEXTO } from "@/lib/orders";
import { LOCAL } from "@/lib/config";
import Refresh from "./Refresh";

export const dynamic = "force-dynamic";
export const metadata = { title: "Seguí tu pedido · Pinina", robots: { index: false } };

const PASOS = ["esperando_pago", "preparando", "listo", "entregado"] as const;

export default async function Seguimiento({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = Number.isInteger(Number(id)) ? await getPedido(Number(id)) : null;
  if (!p) notFound();
  const cancelado = p.estado === "cancelado";
  const idx = PASOS.indexOf((p.estado === "en_camino" ? "listo" : p.estado) as (typeof PASOS)[number]);
  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <Refresh activo={!["entregado", "cancelado"].includes(p.estado)} />
      <h1 className="text-3xl font-bold text-azul">Pedido #{p.id}</h1>
      <p className="mt-1 text-xl font-semibold">{ESTADO_TEXTO[p.estado]}</p>
      {!cancelado && (
        <ol className="mt-6 space-y-3">
          {PASOS.filter((s) => s !== "esperando_pago" || p.pago === "transferencia").map((s, i) => {
            const real = PASOS.indexOf(s);
            const hecho = real <= idx;
            const texto = s === "listo" ? (p.entrega === "delivery" ? "En camino" : "Listo para retirar") : ESTADO_TEXTO[s];
            return (
              <li key={s} className={`flex items-center gap-3 rounded-2xl p-4 ${hecho ? "bg-azul text-white" : "bg-white text-tinta/50"}`}>
                <span className="grid h-8 w-8 place-items-center rounded-full bg-white/20 font-bold">{hecho ? "✓" : i + 1}</span>
                <b>{texto}</b>
              </li>
            );
          })}
        </ol>
      )}
      {p.estado === "esperando_pago" && (
        <p className="mt-5 rounded-2xl bg-white p-4 text-sm">Transferí <b>${p.total.toLocaleString("es-AR")}</b> al alias <b>{LOCAL.alias}</b> y mandanos el comprobante.</p>
      )}
      <Link href="/" className="btn btn-linea mt-8 w-full">Volver a la carta</Link>
    </main>
  );
}
