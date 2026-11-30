// Datos del local. Todo lo que cambia seguido (precios, agotados, bot, abrir/cerrar)
// se edita desde el panel; esto es lo que casi nunca cambia.
export const LOCAL = {
  nombre: "Pinina",
  slogan: "Hamburguesas smash hechas con el corazón",
  ciudad: "Luján, Buenos Aires",
  instagram: "https://www.instagram.com/",
  tz: "America/Argentina/Buenos_Aires",
  // Martes a domingo, de 20 a 00 hs. (0 = domingo ... 1 = lunes)
  diasCerrado: [1],
  abreHora: 20,
  cierraHora: 24,
  horarioTexto: "Martes a domingo de 20 a 00 hs",
  // Medios de pago online. El alias se configura con PININA_ALIAS.
  alias: process.env.PININA_ALIAS || "PININA.LUJAN (cambiar en PININA_ALIAS)",
};

// ZONAS DE EJEMPLO: ajustar a la realidad del local.
export const ZONAS = [
  { id: "centro", nombre: "Centro (hasta 15 cuadras)", precio: 1500 },
  { id: "cercana", nombre: "Barrios cercanos", precio: 2500 },
  { id: "lejana", nombre: "Barrios alejados", precio: 4000 },
] as const;

export type ZonaId = (typeof ZONAS)[number]["id"];

export const ESTADOS = [
  "esperando_pago",
  "preparando",
  "listo",
  "en_camino",
  "entregado",
  "cancelado",
] as const;
export type Estado = (typeof ESTADOS)[number];
