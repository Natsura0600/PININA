import Image from "next/image";
import Chat from "@/components/Chat";
import ChatButton from "@/components/ChatButton";
import Tienda from "@/components/Tienda";
import { Reveal } from "@/components/ui";
import { estadoLocal } from "@/lib/horario";
import { diasCerradosTexto, getNegocio, horarioTexto, rangoTexto } from "@/lib/negocio";
import { getMenu, money } from "@/lib/orders";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [menu, local, n] = await Promise.all([getMenu(), estadoLocal(), getNegocio()]);
  const wa = n.whatsapp;
  const desdeEnvio = Math.min(...menu.zonas.map((z) => z.precio));
  const desdePrecio = Math.min(...menu.productos.filter((p) => p.disponible).flatMap((p) => p.opciones.map((o) => o.precio)));

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-linea/70 bg-crema/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-2.5">
          <a href="#" aria-label={`${n.nombre}, inicio`}><Image src="/logo-wide.png" alt={n.nombre} width={320} height={148} className="h-11 w-auto" priority /></a>
          <span className={`ml-auto inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold ${local.abierto ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
            <i className={`h-2 w-2 rounded-full ${local.abierto ? "bg-green-600" : "bg-red-600"}`} />
            {local.abierto ? "Abierto" : "Cerrado"}
          </span>
          <ChatButton className="hidden items-center gap-1.5 rounded-full border-2 border-azul/25 px-4 py-2 text-sm font-bold text-azul hover:bg-azul hover:text-white sm:inline-flex" />
          <a href="#carta" className="btn btn-azul !min-h-0 !px-5 !py-2 text-sm">Pedir</a>
        </div>
      </header>

      <main>
        {/* ---------- Hero ---------- */}
        <section className="bg-azul text-white">
          <div className="mx-auto max-w-5xl px-4 pb-14 pt-14 text-center md:pb-20 md:pt-24">
            <p className="rise text-sm font-bold uppercase tracking-[.25em] text-sol">Hamburguesas · {n.ciudad.split(",")[0]}</p>
            <h1 className="mt-4 text-[5.5rem] font-bold leading-none sm:text-[9rem] md:text-[12rem]" aria-label={n.nombre}>
              <span className="relative inline-block" aria-hidden>
                {Array.from(n.nombre).map((c, i) => (
                  <span key={i} className="letra inline-block" style={{ "--i": i } as React.CSSProperties}>{c === " " ? "\u00a0" : c}</span>
                ))}
                <svg className="absolute -bottom-1 left-0 h-3 w-full sm:-bottom-2 sm:h-4" viewBox="0 0 300 12" preserveAspectRatio="none" fill="none">
                  <path d="M3 8 Q75 1 150 7 T297 5" stroke="#FFC83D" strokeWidth="5" strokeLinecap="round" strokeDasharray="320" strokeDashoffset="320" style={{ animation: `draw 1s ${0.5 + n.nombre.length * 0.07}s ease-out forwards` }} />
                </svg>
              </span>
            </h1>
            <p className="rise mx-auto mt-8 max-w-xl text-2xl font-semibold text-white sm:text-3xl" style={{ "--d": "500ms" } as React.CSSProperties}>{n.slogan}</p>
            <p className="rise mx-auto mt-4 max-w-md text-lg text-white/80" style={{ "--d": "600ms" } as React.CSSProperties}>
              Pedí online, retirá en el local o recibilo en tu casa. Ves el precio final, con el envío incluido, antes de confirmar.
            </p>
            <div className="rise mt-8 flex flex-wrap justify-center gap-3" style={{ "--d": "700ms" } as React.CSSProperties}>
              <a href="#carta" className="btn btn-sol !min-h-14 !px-8 text-lg">Ver la carta</a>
              <ChatButton className="btn !min-h-14 !px-6 border-2 border-white/40 text-white hover:bg-white/10" />
              {wa && <a href={`https://wa.me/${wa}`} className="btn !min-h-14 !px-6 border-2 border-white/40 text-white hover:bg-white/10">WhatsApp</a>}
            </div>
          </div>

          <div className="border-t border-white/15 bg-azul-osc/40">
            <dl className="mx-auto grid max-w-5xl grid-cols-2 gap-px px-4 py-5 text-sm md:grid-cols-4">
              <div className="py-1.5 pr-3"><dt className="text-white/60">Estado</dt><dd className="font-bold">{local.abierto ? "🟢 Abierto ahora" : "🔴 Cerrado ahora"}</dd></div>
              <div className="py-1.5 pr-3"><dt className="text-white/60">Horario</dt><dd className="font-bold">{horarioTexto(n)}</dd></div>
              <div className="py-1.5 pr-3"><dt className="text-white/60">Delivery</dt><dd className="font-bold">Desde {money(desdeEnvio)}</dd></div>
              <div className="py-1.5 pr-3"><dt className="text-white/60">Hamburguesas</dt><dd className="font-bold">Desde {money(desdePrecio)}</dd></div>
            </dl>
          </div>
        </section>

        <Tienda categorias={menu.categorias} productos={menu.productos} extras={menu.extras} zonas={menu.zonas} abierto={local.abierto} estadoTexto={local.texto} horario={horarioTexto(n)} />

        <section className="mx-auto max-w-5xl px-4 pb-20">
          <div className="grid gap-4 md:grid-cols-2">
            <Reveal>
              <div className="h-full rounded-3xl bg-azul p-6 text-white">
                <h3 className="text-2xl font-bold">Costos de envío</h3>
                <p className="mt-1 text-sm text-white/75">Según la distancia al local. Retiro sin costo.</p>
                <ul className="mt-4 divide-y divide-white/15">
                  {menu.zonas.map((z) => <li key={z.id} className="flex items-center justify-between gap-3 py-3"><span>{z.nombre} <span className="text-sm text-white/60">(hasta {String(z.hastaKm).replace(".", ",")} km)</span></span><b className="text-xl text-sol">{money(z.precio)}</b></li>)}
                </ul>
              </div>
            </Reveal>
            <Reveal delay={80}>
              <div className="h-full rounded-3xl bg-white p-6">
                <h3 className="text-2xl font-bold text-azul">Horarios</h3>
                <p className="mt-4 text-2xl font-bold">{horarioTexto(n).split(" de ")[0]}</p>
                <p className="text-2xl font-bold text-azul">{rangoTexto(n)}</p>
                <p className="mt-3 text-tinta/70">{[diasCerradosTexto(n), n.direccion ? `${n.direccion}, ${n.ciudad}` : n.ciudad].filter(Boolean).join(" · ")}</p>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="bg-tinta py-8 text-center text-white">
        <p className="font-bold">{n.nombre}</p>
        <p className="text-sm text-white/60">{n.direccion ? `${n.direccion} · ` : ""}{n.ciudad} · {horarioTexto(n)}</p>
        {(n.instagram || n.telefono) && <p className="mt-1 text-sm text-white/60">{[n.instagram, n.telefono].filter(Boolean).join(" · ")}</p>}
      </footer>
      <Chat />
    </>
  );
}
