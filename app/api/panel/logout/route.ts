import { cookieNombre } from "@/lib/auth";

export async function POST() {
  const res = Response.json({ ok: true });
  res.headers.append("Set-Cookie", `${cookieNombre}=; Path=/; HttpOnly; Max-Age=0`);
  return res;
}
