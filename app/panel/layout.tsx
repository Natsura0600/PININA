import type { Metadata } from "next";

export const metadata: Metadata = { title: "Panel · Pinina", robots: { index: false, follow: false } };

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh bg-crema">{children}</div>;
}
