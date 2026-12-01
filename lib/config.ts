export const TZ = "America/Argentina/Buenos_Aires";

export const ESTADOS = ["esperando_pago", "preparando", "listo", "en_camino", "entregado", "cancelado"] as const;
export type Estado = (typeof ESTADOS)[number];
