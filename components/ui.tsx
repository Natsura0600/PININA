"use client";

import { useEffect, useRef, useState } from "react";

export const money = (n: number) => "$" + Math.round(n).toLocaleString("es-AR");

export function Precio({ value, className = "" }: { value: number; className?: string }) {
  return <span className={`tabular-nums ${className}`}>{money(value)}</span>;
}

/** Aparece con un fade suave al entrar en pantalla. */
export function Reveal({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 0.1, rootMargin: "0px 0px -30px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={`reveal ${on ? "in" : ""} ${className}`} style={{ "--d": `${delay}ms` } as React.CSSProperties}>{children}</div>;
}
