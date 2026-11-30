import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "pinina_panel";

function clave() {
  const k = process.env.PANEL_KEY;
  if (k) return k;
  if (process.env.NODE_ENV === "production") return null; // en producción no hay clave por defecto
  return "pinina";
}

const token = (k: string) => createHash("sha256").update(`pinina:${k}`).digest("hex");

export function claveValida(intento: string) {
  const k = clave();
  if (!k) return false;
  const a = Buffer.from(token(intento));
  const b = Buffer.from(token(k));
  return a.length === b.length && timingSafeEqual(a, b);
}

export const cookieNombre = COOKIE;
export const cookieValor = () => {
  const k = clave();
  return k ? token(k) : "";
};

export async function esPanel() {
  const v = (await cookies()).get(COOKIE)?.value;
  const esperado = cookieValor();
  return Boolean(v && esperado && v === esperado);
}
