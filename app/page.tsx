import Image from "next/image";
import ChatButton from "@/components/ChatButton";
import Chat from "@/components/Chat";
import HeroFX from "@/components/HeroFX";
import Tienda from "@/components/Tienda";
import { Reveal } from "@/components/ui";
import { LOCAL } from "@/lib/config";
import { estadoLocal } from "@/lib/horario";
import { getMenu, money } from "@/lib/orders";

export const dynamic = "force-dynamic";

const CINTA = ["SMASH", "DOBLE MEDALLÓN", "CHEDDAR", "PAPAS INCLUIDAS", "HECHAS CON EL CORAZÓN", "DELIVERY", "TAKE AWAY"];

export default async function Home() {
  const [menu, local] = await Promise.all([getMenu(), estadoLocal()]);
  const wa = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  const desde = Math.min(...menu.productos.filter((p) => p.disponible).map((p) => p.precio_simple ?? p.precio_doble));

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-linea/70 bg-crema/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-2.5">
          <a href="#" aria-label="Pinina, inicio"><Image src="/logo-wide.png" alt="Pinina Hamburguesas Smash" width={320} height={148} className="h-11 w-auto transition-transform hover:scale-105" priority /></a>
          <span className={`ml-auto inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold ${local.abierto ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
            <i className={`h-2 w-2 rounded-full ${local.abierto ? "animate-pulse bg-green-600" : "bg-red-600"}`} />
            {local.abierto ? "Abierto" : "Cerrado"}
          </span>
          <ChatButton className="hidden items-center gap-1.5 rounded-full border-2 border-azul/25 px-4 py-2 text-sm font-bold text-azul transition hover:bg-azul hover:text-white sm:inline-flex" />
          <a href="#carta" className="btn btn-azul !min-h-0 !px-5 !py-2 text-sm">Pedir</a>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden bg-azul text-white">
          <div className="blob pointer-events-none absolute -left-24 top-10 h-80 w-80 bg-azul-osc/70" />
          <div className="blob pointer-events-none absolute -right-20 bottom-0 h-96 w-96 bg-sol/20 [animation-delay:-6s]" />
          <div className="relative mx-auto grid max-w-5xl items-center gap-10 px-4 pb-16 pt-12 md:grid-cols-[1.1fr_.9fr] md:pb-24 md:pt-16">
            <div>
              <p className="rise mb-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-sm font-semibold backdrop-blur" style={{ "--d": "0ms" } as React.CSSProperties}>
                <span className="h-2 w-2 animate-pulse rounded-full bg-sol" /> Delivery · Take away · Luján
              </p>
              <h1 className="rise text-5xl font-bold leading-[1.02] sm:text-6xl md:text-7xl" style={{ "--d": "100ms" } as React.CSSProperties}>
                Smash hechas <span className="relative inline-block text-sol">con el corazón<svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 300 12" fill="none" aria-hidden><path d="M3 8 Q75 1 150 7 T297 5" stroke="#FFC83D" strokeWidth="4" strokeLinecap="round" strokeDasharray="320" strokeDashoffset="320" style={{ animation: "draw 1s .9s ease-out forwards" }} /></svg></span> 😸
              </h1>
              <p className="rise mt-6 max-w-md text-lg text-white/85" style={{ "--d": "220ms" } as React.CSSProperties}>
                Doble medallón, cheddar que chorrea y papas incluidas en todas. Armá tu pedido en dos minutos, con el precio claro desde el primer toque.
              </p>
              <div className="rise mt-8 flex flex-wrap gap-3" style={{ "--d": "340ms" } as React.CSSProperties}>
                <a href="#carta" className="btn btn-sol shine !min-h-14 !px-8 text-lg">Armar mi pedido →</a>
                <ChatButton className="btn !min-h-14 border-2 border-white/50 text-white hover:bg-white/10 [&>span]:inline" />
                {wa && <a href={`https://wa.me/${wa}`} className="btn !min-h-14 border-2 border-white/50 text-white hover:bg-white/10">WhatsApp</a>}
              </div>
              <ul className="rise mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/80" style={{ "--d": "460ms" } as React.CSSProperties}>
                <li>🕗 {LOCAL.horarioTexto}</li>
                <li>🍔 Desde {money(desde)}</li>
                <li>🍟 Papas incluidas</li>
              </ul>
            </div>

            <div className="rise relative mx-auto w-full max-w-sm" style={{ "--d": "250ms" } as React.CSSProperties}>
              <HeroFX>
                <div className="floaty" style={{ "--r": "2deg" } as React.CSSProperties}>
                  <Image src="/hero.webp" alt="Hamburguesas smash de Pinina" width={454} height={552} priority className="w-full rounded-[2rem] shadow-2xl shadow-black/40 ring-4 ring-white/10" />
                </div>
              </HeroFX>
              <div className="absolute -bottom-6 -left-4 h-28 w-28 sm:-left-8 sm:h-32 sm:w-32">
                <svg viewBox="0 0 120 120" className="spin-slow absolute inset-0 h-full w-full" aria-hidden>
                  <defs><path id="circ" d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0" /></defs>
                  <circle cx="60" cy="60" r="58" fill="#FFC83D" />
                  <text fontSize="11.5" fontWeight="700" fill="#0F2350" letterSpacing="2"><textPath href="#circ">PAPAS INCLUIDAS • EN TODAS • </textPath></text>
                </svg>
                <span className="absolute inset-0 grid place-items-center text-4xl">🍟</span>
              </div>
            </div>
          </div>
        </section>

        <div className="overflow-hidden border-y-4 border-tinta bg-sol py-3 text-tinta" aria-hidden>
          <div className="marquee-track">
            {[0, 1].map((k) => (
              <div key={k} className="flex shrink-0 items-center">
                {CINTA.map((t) => <span key={t + k} className="flex items-center text-xl font-bold tracking-wide sm:text-2xl">{t}<span className="mx-6 text-azul">✦</span></span>)}
              </div>
            ))}
          </div>
        </div>

        <section className="mx-auto max-w-5xl px-4 pt-16">
          <Reveal><h2 className="text-center text-3xl font-bold text-azul sm:text-4xl">Pedir es así de fácil</h2></Reveal>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {[
              ["1", "🍔", "Elegí", "Simple o doble, con los extras que quieras. El precio cambia en vivo."],
              ["2", "🧾", "Cotizá", "Mirás el total con el envío de tu zona antes de confirmar. Sin sorpresas."],
              ["3", "🛵", "Recibí", "Retirás o te lo llevamos. Seguís el pedido en vivo desde tu celular."],
            ].map(([n, e, t, d], i) => (
              <Reveal key={n} delay={i * 110}>
                <div className="group relative h-full overflow-hidden rounded-[1.75rem] bg-white p-6 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-azul/10">
                  <span className="absolute -right-3 -top-6 text-9xl font-bold text-crema transition-transform duration-500 group-hover:scale-110">{n}</span>
                  <span className="relative inline-block text-4xl transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-125">{e}</span>
                  <h3 className="relative mt-3 text-2xl font-bold text-azul">{t}</h3>
                  <p className="relative mt-1 text-tinta/75">{d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <Tienda productos={menu.productos} extras={menu.extras} zonas={[...menu.zonas]} abierto={local.abierto} estadoTexto={local.texto} />

        <section className="mx-auto max-w-5xl px-4 pb-24">
          <div className="grid gap-4 md:grid-cols-2">
            <Reveal>
              <div className="h-full rounded-[1.75rem] bg-azul p-6 text-white">
                <h3 className="text-2xl font-bold">🛵 Costos de envío</h3>
                <p className="mt-1 text-sm text-white/75">Retiro por el local, sin costo.</p>
                <ul className="mt-4 divide-y divide-white/15">
                  {menu.zonas.map((z) => <li key={z.id} className="flex items-center justify-between gap-3 py-3"><span>{z.nombre}</span><b className="text-xl text-sol">{money(z.precio)}</b></li>)}
                </ul>
              </div>
            </Reveal>
            <Reveal delay={110}>
              <div className="h-full rounded-[1.75rem] bg-white p-6">
                <h3 className="text-2xl font-bold text-azul">🕗 Horarios</h3>
                <p className="mt-4 text-3xl font-bold">Martes a domingo</p>
                <p className="text-3xl font-bold text-azul">20:00 a 00:00</p>
                <p className="mt-3 text-tinta/70">Lunes cerrado. {LOCAL.ciudad}.</p>
                <p className={`mt-4 inline-flex items-center gap-2 rounded-full px-4 py-1.5 font-semibold ${local.abierto ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>{local.abierto ? "🟢 Abierto ahora" : "🔴 Cerrado ahora"}</p>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="bg-tinta py-10 text-center text-white">
        <Image src="/icon.png" alt="" width={56} height={56} className="mx-auto rounded-full" />
        <p className="mt-3 font-bold">Pinina Hamburguesas Smash</p>
        <p className="text-sm text-white/60">{LOCAL.ciudad} · {LOCAL.horarioTexto}</p>
      </footer>
      <Chat />
    </>
  );
}
