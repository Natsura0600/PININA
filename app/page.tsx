import Image from "next/image";
import { LOCAL } from "@/lib/config";
import { estadoLocal } from "@/lib/horario";
import { getMenu } from "@/lib/orders";
import Chat from "@/components/Chat";
import Pedidos from "@/components/Pedidos";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [menu, local] = await Promise.all([getMenu(), estadoLocal()]);
  const wa = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-linea bg-crema/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-2.5">
          <Image src="/logo-wide.png" alt="Pinina Hamburguesas Smash" width={670} height={320} className="h-11 w-auto" priority />
          <span className={`ml-auto inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold ${local.abierto ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
            <i className={`h-2 w-2 rounded-full ${local.abierto ? "bg-green-600" : "bg-red-600"}`} />
            {local.abierto ? "Abierto" : "Cerrado"}
          </span>
          <a href="#carta" className="btn btn-azul hidden sm:inline-flex !py-2">Pedir</a>
        </div>
      </header>

      <main>
        <section className="bg-azul text-white">
          <div className="mx-auto grid max-w-5xl items-center gap-8 px-4 py-10 md:grid-cols-[1.1fr_.9fr] md:py-16">
            <div>
              <p className="mb-3 inline-block rounded-full bg-white/15 px-3 py-1 text-sm font-semibold">Delivery · Take away · Luján</p>
              <h1 className="text-4xl font-bold leading-[1.05] sm:text-5xl md:text-6xl">
                Smash hechas <span className="text-sol">con el corazón</span> 😸
              </h1>
              <p className="mt-4 max-w-md text-lg text-white/85">
                Doble medallón, cheddar que chorrea y papas incluidas en todas. Armá tu pedido en dos minutos.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a href="#carta" className="btn btn-sol">Armar mi pedido →</a>
                {wa && <a href={`https://wa.me/${wa}`} className="btn border-2 border-white/60 text-white hover:bg-white/10">WhatsApp</a>}
              </div>
              <p className="mt-5 text-sm text-white/80">🕗 {LOCAL.horarioTexto} · {local.texto}</p>
            </div>
            <Image src="/hero.webp" alt="Hamburguesas smash de Pinina" width={454} height={596} priority className="mx-auto w-full max-w-sm rounded-3xl shadow-2xl shadow-black/30 md:rotate-2" />
          </div>
        </section>

        <Pedidos productos={menu.productos} extras={menu.extras} zonas={[...menu.zonas]} abierto={local.abierto} estadoTexto={local.texto} />
      </main>

      <footer className="border-t border-linea bg-crema py-8 text-center text-sm text-tinta/70">
        <p className="font-semibold text-azul">Pinina Hamburguesas Smash</p>
        <p>{LOCAL.ciudad} · {LOCAL.horarioTexto}</p>
      </footer>
      <Chat />
    </>
  );
}
