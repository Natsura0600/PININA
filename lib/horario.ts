import { TZ } from "./config";
import { getAjuste } from "./db";
import { getNegocio, type Negocio } from "./negocio";

export type EstadoLocal = { abierto: boolean; modo: "auto" | "abierto" | "cerrado"; texto: string };

function ahoraAR() {
  const f = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short", hour: "numeric", hourCycle: "h23" }).formatToParts(new Date());
  const wd = f.find((p) => p.type === "weekday")!.value;
  const hour = Number(f.find((p) => p.type === "hour")!.value);
  return { dia: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(wd), hour };
}

// "cierra" puede ser 24 (medianoche) o más (26 = 2 am del día siguiente)
export function abiertoPorHorario(n: Negocio): boolean {
  const { dia, hour } = ahoraAR();
  if (n.dias.includes(dia) && hour >= n.abre && hour < Math.min(n.cierra, 24)) return true;
  if (n.cierra > 24 && hour < n.cierra - 24 && n.dias.includes((dia + 6) % 7)) return true;
  return false;
}

export async function estadoLocal(): Promise<EstadoLocal> {
  const n = await getNegocio();
  const modo = (await getAjuste("local_modo", "auto")) as EstadoLocal["modo"];
  const abierto = modo === "abierto" ? true : modo === "cerrado" ? false : abiertoPorHorario(n);
  return { abierto, modo, texto: abierto ? "Abierto ahora" : modo === "cerrado" ? "Cerrado por hoy" : "Cerrado ahora" };
}
