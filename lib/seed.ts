// Carta inicial de Pinina (solo se usa la primera vez, si la base está vacía). Después todo se edita desde el panel.
const doble = (precio: number) => ({ id: "doble", nombre: "Doble", precio, def: true });
const simple = (precio: number) => ({ id: "simple", nombre: "Simple", precio, def: false });

export const SEED_CATEGORIAS = [
  { id: "burgers", nombre: "Hamburguesas", nota: "Todas llevan doble medallón, cheddar y porción de papas incluida.", orden: 1 },
];

export const SEED_PRODUCTOS = [
  { id: "mister-toshi", cat: "burgers", nombre: "Mister Toshi", descr: "Doble medallón, cheddar, salsa toshi, cebolla brunoise, pepinillos", opciones: [simple(12000), doble(14200)], etiqueta: "", orden: 1 },
  { id: "cheese-burger", cat: "burgers", nombre: "Cheese Burger", descr: "Doble medallón, cheddar", opciones: [simple(11500), doble(13200)], etiqueta: "", orden: 2 },
  { id: "oklahoma", cat: "burgers", nombre: "Oklahoma", descr: "Doble medallón, cheddar, salsa Okla, cebolla grillada, bacon", opciones: [simple(12500), doble(14500)], etiqueta: "Más pedida", orden: 3 },
  { id: "big-pini", cat: "burgers", nombre: "Big Pini", descr: "Doble medallón, cheddar, salsa BIG, lechuga, pepinillos", opciones: [simple(12000), doble(14200)], etiqueta: "", orden: 4 },
  { id: "cheese-bacon", cat: "burgers", nombre: "Cheese Bacon", descr: "Doble medallón, cheddar, salsa stacker, bacon", opciones: [simple(12200), doble(14300)], etiqueta: "", orden: 5 },
  { id: "clasica", cat: "burgers", nombre: "Clásica", descr: "Doble medallón, cheddar, salsa Tasty, lechuga, tomate", opciones: [simple(12000), doble(14200)], etiqueta: "", orden: 6 },
];

export const SEED_EXTRAS = [
  { id: "extra-medallon", nombre: "Extra medallón", precio: 3000 },
  { id: "extra-papas", nombre: "Extra papas", precio: 3000 },
];
