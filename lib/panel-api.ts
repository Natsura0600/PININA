import { esPanel } from "./auth";

export async function guard(): Promise<Response | null> {
  return (await esPanel()) ? null : Response.json({ error: "No autorizado" }, { status: 401 });
}
