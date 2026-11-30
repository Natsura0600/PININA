import { LOCAL } from "./config";
import { getAjuste } from "./db";

export type EstadoLocal = { abierto: boolean; modo: "auto" | "abierto" | "cerrado"; texto: string };

function ahoraAR() {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: LOCAL.tz,
    weekday: "short",
    hour: "numeric",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const wd = f.find((p) => p.type === "weekday")!.value;
  const hour = Number(f.find((p) => p.type === "hour")!.value);
  const dia = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(wd);
  return { dia, hour };
}

export function abiertoPorHorario(): boolean {
  const { dia, hour } = ahoraAR();
  if (LOCAL.diasCerrado.includes(dia)) return false;
  return hour >= LOCAL.abreHora && hour < LOCAL.cierraHora;
}

export async function estadoLocal(): Promise<EstadoLocal> {
  const modo = (await getAjuste("local_modo", "auto")) as EstadoLocal["modo"];
  const abierto = modo === "abierto" ? true : modo === "cerrado" ? false : abiertoPorHorario();
  const texto = abierto
    ? "Abierto ahora"
    : modo === "cerrado"
      ? "Cerrado por hoy"
      : `Cerrado. ${LOCAL.horarioTexto}`;
  return { abierto, modo, texto };
}
