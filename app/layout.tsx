import type { Metadata, Viewport } from "next";
import { Fredoka } from "next/font/google";
import "./globals.css";

const fredoka = Fredoka({ subsets: ["latin"], variable: "--font-fredoka", weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: "Pinina · Hamburguesas Smash · Luján",
  description: "Hamburguesas smash hechas con el corazón. Delivery y take away en Luján, de martes a domingo de 20 a 00 hs. Armá tu pedido online.",
  openGraph: { title: "Pinina · Hamburguesas Smash", description: "Smash hechas con el corazón. Pedí online: delivery y take away en Luján.", locale: "es_AR", type: "website" },
};
export const viewport: Viewport = { themeColor: "#1b4fb0", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" className={fredoka.variable}>
      <body>
        <noscript><style>{".reveal{opacity:1!important;transform:none!important}"}</style></noscript>
        {children}
      </body>
    </html>
  );
}
