"use client";

import { useEffect, useRef, useState } from "react";

export const money = (n: number) => "$" + Math.round(n).toLocaleString("es-AR");

const reducido = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Anima un número hasta su nuevo valor (los precios "corren" al cambiar). */
export function useTween(target: number, ms = 450) {
  const [v, setV] = useState(target);
  const actual = useRef(target);
  useEffect(() => {
    if (reducido()) { actual.current = target; const t = setTimeout(() => setV(target), 0); return () => clearTimeout(t); }
    const from = actual.current, t0 = performance.now();
    let raf = 0;
    const paso = (t: number) => {
      const p = Math.min(1, (t - t0) / ms);
      const val = Math.round(from + (target - from) * (1 - Math.pow(1 - p, 3)));
      actual.current = val; setV(val);
      if (p < 1) raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

export function Precio({ value, className = "" }: { value: number; className?: string }) {
  return <span className={`tabular-nums ${className}`}>{money(useTween(value))}</span>;
}

/** Aparece suavemente al entrar en pantalla. */
export function Reveal({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={`reveal ${on ? "in" : ""} ${className}`} style={{ "--d": `${delay}ms` } as React.CSSProperties}>{children}</div>;
}

/** Un emoji vuela desde el botón hasta la barra del pedido. */
export function fly(from: HTMLElement, emoji = "🍔") {
  if (reducido()) return;
  const r = from.getBoundingClientRect();
  const t = document.getElementById("cart-target")?.getBoundingClientRect();
  const x0 = r.left + r.width / 2, y0 = r.top + r.height / 2;
  const x1 = t ? t.left + 28 : innerWidth / 2, y1 = t ? t.top + t.height / 2 : innerHeight - 40;
  const el = document.createElement("div");
  el.textContent = emoji;
  Object.assign(el.style, { position: "fixed", left: "-13px", top: "-13px", zIndex: "80", fontSize: "26px", pointerEvents: "none" });
  document.body.append(el);
  el.animate(
    [
      { transform: `translate(${x0}px,${y0}px) scale(1)`, opacity: 1 },
      { transform: `translate(${(x0 + x1) / 2}px,${Math.min(y0, y1) - 90}px) scale(1.35)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${x1}px,${y1}px) scale(.35)`, opacity: 0.3 },
    ],
    { duration: 720, easing: "cubic-bezier(.45,0,.4,1)" },
  ).onfinish = () => el.remove();
}
