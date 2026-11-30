import Link from "next/link";
import { redirect } from "next/navigation";
import PanelNav from "@/components/PanelNav";
import { esPanel } from "@/lib/auth";
import { money, reporteCaja } from "@/lib/orders";

export const dynamic = "force-dynamic";

const RANGOS = [[1, "Hoy"], [7, "7 días"], [30, "30 días"]] as const;
const PAGO: Record<string, string> = { efectivo: "💵 Efectivo", transferencia: "🏦 Transferencia", tarjeta: "💳 Tarjeta" };
const ENTREGA: Record<string, string> = { retiro: "🏪 Retiro", delivery: "🛵 Delivery" };
const CANAL: Record<string, string> = { web: "🌐 Web", whatsapp: "💬 WhatsApp", mostrador: "🧾 Mostrador" };

function Barras({ datos }: { datos: [string, number, string?][] }) {
  const max = Math.max(1, ...datos.map((d) => d[1]));
  return (
    <ul className="space-y-2">
      {datos.map(([k, v, txt]) => (
        <li key={k} className="grid grid-cols-[8.5rem_1fr_auto] items-center gap-2 text-sm">
          <span className="truncate font-semibold">{k}</span>
          <span className="h-4 overflow-hidden rounded-full bg-crema"><span className="block h-full rounded-full bg-azul" style={{ width: `${(v / max) * 100}%` }} /></span>
          <b className="tabular-nums">{txt ?? v}</b>
        </li>
      ))}
    </ul>
  );
}

export default async function Caja({ searchParams }: { searchParams: Promise<{ dias?: string }> }) {
  if (!(await esPanel())) redirect("/panel/login");
  const dias = [1, 7, 30].includes(Number((await searchParams).dias)) ? Number((await searchParams).dias) : 1;
  const r = await reporteCaja(dias);
  const dia = (s: string) => new Date(s + "T12:00:00").toLocaleDateString("es-AR", { weekday: "short", day: "numeric", month: "short" });
  return (
    <>
      <PanelNav />
      <main className="mx-auto max-w-5xl space-y-5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-bold text-azul">Caja</h1>
          <div className="flex gap-1 rounded-full bg-white p-1" role="group" aria-label="Período">
            {RANGOS.map(([n, t]) => (
              <Link key={n} href={`/panel/caja?dias=${n}`} aria-current={dias === n ? "page" : undefined} className={`rounded-full px-4 py-1.5 font-semibold ${dias === n ? "bg-azul text-white" : ""}`}>{t}</Link>
            ))}
          </div>
        </div>

        <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            ["Ventas", money(r.total), "bg-sol"],
            ["Pedidos", String(r.cantidad), "bg-white"],
            ["Ticket promedio", money(r.ticket), "bg-white"],
            ["Por cobrar", money(r.pendienteCobro), "bg-white"],
          ].map(([t, v, c]) => (
            <div key={t} className={`rounded-2xl border border-linea p-4 ${c}`}><span className="text-xs font-bold uppercase tracking-wide text-tinta/70">{t}</span><b className="block text-2xl sm:text-3xl">{v}</b></div>
          ))}
        </section>
        {r.cancelados > 0 && <p className="text-sm text-tinta/70">{r.cancelados} pedido(s) cancelado(s) no se cuentan en las ventas.</p>}

        <div className="grid gap-4 md:grid-cols-2">
          <section className="rounded-3xl border border-linea bg-white p-5">
            <h2 className="mb-3 text-lg font-bold">Por medio de pago</h2>
            {r.cantidad ? <Barras datos={Object.entries(r.porPago).map(([k, v]) => [PAGO[k] ?? k, v, money(v)])} /> : <p className="text-tinta/60">Sin ventas en el período.</p>}
          </section>
          <section className="rounded-3xl border border-linea bg-white p-5">
            <h2 className="mb-3 text-lg font-bold">Tipo y canal</h2>
            {r.cantidad ? <Barras datos={[...Object.entries(r.porEntrega).map(([k, v]) => [ENTREGA[k] ?? k, v] as [string, number]), ...Object.entries(r.porCanal).map(([k, v]) => [CANAL[k] ?? k, v] as [string, number])]} /> : <p className="text-tinta/60">Sin ventas en el período.</p>}
          </section>
          <section className="rounded-3xl border border-linea bg-white p-5">
            <h2 className="mb-3 text-lg font-bold">Lo más vendido</h2>
            {r.top.length ? <Barras datos={r.top.slice(0, 8).map((t) => [t.nombre, t.cantidad, `${t.cantidad} u. · ${money(t.total)}`])} /> : <p className="text-tinta/60">Sin ventas en el período.</p>}
          </section>
          {dias > 1 && (
            <section className="rounded-3xl border border-linea bg-white p-5">
              <h2 className="mb-3 text-lg font-bold">Ventas por día</h2>
              <Barras datos={r.porDia.map((d) => [dia(d.dia), d.total, `${money(d.total)} · ${d.pedidos}`])} />
            </section>
          )}
        </div>
      </main>
    </>
  );
}
