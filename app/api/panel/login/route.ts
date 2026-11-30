import { claveValida, cookieNombre, cookieValor } from "@/lib/auth";

export async function POST(req: Request) {
  const { clave } = (await req.json().catch(() => ({}))) as { clave?: string };
  if (!clave || !claveValida(clave)) return Response.json({ error: "Clave incorrecta" }, { status: 401 });
  const res = Response.json({ ok: true });
  res.headers.append(
    "Set-Cookie",
    `${cookieNombre}=${cookieValor()}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`,
  );
  return res;
}
