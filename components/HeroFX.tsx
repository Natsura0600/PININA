"use client";

import { useRef } from "react";

/** La imagen principal se inclina siguiendo el mouse / el dedo. */
export default function HeroFX({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const mover = (e: React.PointerEvent) => {
    const el = ref.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(900px) rotateY(${x * 14}deg) rotateX(${-y * 12}deg) scale(1.02)`;
  };
  const salir = () => { if (ref.current) ref.current.style.transform = ""; };
  return <div ref={ref} onPointerMove={mover} onPointerLeave={salir} className="tilt">{children}</div>;
}
