// Carta de Pinina (precios al 30/11/2026). Todas las burgers llevan doble medallón, cheddar y porción de papas.
// El precio "doble" es el de la carta principal; "simple" es el de la sección Simple Burgers.
export const SEED_PRODUCTOS = [
  { id: "mister-toshi", cat: "burgers", nombre: "Mister Toshi", descr: "Doble medallón, cheddar, salsa toshi, cebolla brunoise, pepinillos", doble: 14200, simple: 12000, etiqueta: "", orden: 1 },
  { id: "cheese-burger", cat: "burgers", nombre: "Cheese Burger", descr: "Doble medallón, cheddar", doble: 13200, simple: 11500, etiqueta: "", orden: 2 },
  { id: "oklahoma", cat: "burgers", nombre: "Oklahoma", descr: "Doble medallón, cheddar, salsa Okla, cebolla grillada, bacon", doble: 14500, simple: 12500, etiqueta: "Más pedida", orden: 3 },
  { id: "big-pini", cat: "burgers", nombre: "Big Pini", descr: "Doble medallón, cheddar, salsa BIG, lechuga, pepinillos", doble: 14200, simple: 12000, etiqueta: "", orden: 4 },
  { id: "cheese-bacon", cat: "burgers", nombre: "Cheese Bacon", descr: "Doble medallón, cheddar, salsa stacker, bacon", doble: 14300, simple: 12200, etiqueta: "", orden: 5 },
  { id: "clasica", cat: "burgers", nombre: "Clásica", descr: "Doble medallón, cheddar, salsa Tasty, lechuga, tomate", doble: 14200, simple: 12000, etiqueta: "", orden: 6 },
];

export const SEED_EXTRAS = [
  { id: "extra-medallon", nombre: "Extra medallón", precio: 3000 },
  { id: "extra-papas", nombre: "Extra papas", precio: 3000 },
];
