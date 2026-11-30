"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function Refresh({ activo }: { activo: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!activo) return;
    const t = setInterval(() => { if (!document.hidden) router.refresh(); }, 10000);
    return () => clearInterval(t);
  }, [activo, router]);
  return null;
}
