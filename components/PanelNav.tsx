"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";

const LINKS = [
  ["/panel", "🍔 Comandas"],
  ["/panel/caja", "💰 Caja"],
  ["/panel/menu", "📋 Menú"],
  ["/panel/local", "🏪 Local"],
] as const;

export default function PanelNav({ children }: { children?: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  async function salir() {
    await fetch("/api/panel/logout", { method: "POST" });
    router.replace("/panel/login");
  }
  return (
    <header className="sticky top-0 z-30 border-b-4 border-sol bg-azul text-white">
      <div className="flex flex-wrap items-center gap-2 px-4 py-2.5">
        <Image src="/icon.png" alt="" width={40} height={40} className="h-10 w-10 rounded-full" />
        <b className="mr-2 text-lg">Pinina</b>
        <nav className="flex gap-1" aria-label="Secciones">
          {LINKS.map(([href, t]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
              className={`rounded-full px-3 py-1.5 text-sm font-semibold ${path === href ? "bg-white text-azul" : "hover:bg-white/15"}`}>{t}</Link>
          ))}
        </nav>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {children}
          <button onClick={salir} className="rounded-full px-3 py-1.5 text-sm text-white/80 hover:bg-white/15">Salir</button>
        </div>
      </div>
    </header>
  );
}
