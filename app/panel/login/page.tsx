"use client";

import { useRouter } from "next/navigation";
import Image from "next/image";
import { useState } from "react";

export default function Login() {
  const router = useRouter();
  const [clave, setClave] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setCargando(true); setError("");
    const r = await fetch("/api/panel/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clave }) });
    if (r.ok) { router.replace("/panel"); router.refresh(); }
    else { setError("Clave incorrecta"); setCargando(false); }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-azul p-4">
      <form onSubmit={entrar} className="w-full max-w-sm space-y-3 rounded-3xl bg-crema p-6 text-center">
        <Image src="/logo-wide.png" alt="Pinina" width={670} height={320} className="mx-auto h-16 w-auto" />
        <p className="text-sm font-semibold text-tinta/70">Panel de pedidos</p>
        <label htmlFor="clave" className="block text-left text-sm font-bold">Clave</label>
        <input id="clave" type="password" autoComplete="current-password" required autoFocus value={clave} onChange={(e) => setClave(e.target.value)} className="w-full rounded-2xl border-2 border-linea bg-white px-4 py-3" />
        {error && <p role="alert" className="font-semibold text-red-700">{error}</p>}
        <button className="btn btn-azul w-full" disabled={cargando}>Entrar</button>
      </form>
    </main>
  );
}
