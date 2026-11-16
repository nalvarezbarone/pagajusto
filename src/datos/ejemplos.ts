// DATOS DE EJEMPLO: números inventados SOLO para mostrar cómo se ve el panel.
// No son precios reales de ningún producto ni de ninguna tienda.
// Se usan números redondos a propósito, para que se note que son de mentira.

export interface CasoEjemplo {
  id: string;
  nombre: string;
  producto: string;
  precioVisto: number;
  preciosComparables: number[];
  consejo: string;
}

const consejoEjemplo = "Consejo de ejemplo: si hay un cupón o una fecha especial cerca, mirá antes de comprar.";

export const CASOS: CasoEjemplo[] = [
  {
    id: "verde",
    nombre: "Verde (justo)",
    producto: "Producto de ejemplo",
    precioVisto: 1_000_000,
    preciosComparables: [950_000, 980_000, 1_000_000, 1_000_000, 1_010_000, 1_020_000, 1_030_000, 1_050_000, 1_060_000],
    consejo: consejoEjemplo,
  },
  {
    id: "barato",
    nombre: "Barato",
    producto: "Producto de ejemplo",
    precioVisto: 800_000,
    preciosComparables: [1_000_000, 1_000_000, 1_020_000, 1_050_000, 1_050_000],
    consejo: consejoEjemplo,
  },
  {
    id: "amarillo",
    nombre: "Amarillo",
    producto: "Producto de ejemplo",
    precioVisto: 1_100_000,
    preciosComparables: [1_000_000, 1_000_000, 1_020_000, 1_050_000, 980_000, 1_000_000],
    consejo: consejoEjemplo,
  },
  {
    id: "rojo",
    nombre: "Rojo (caro)",
    producto: "Producto de ejemplo",
    precioVisto: 1_300_000,
    preciosComparables: [1_000_000, 1_000_000, 1_020_000, 1_050_000, 980_000, 1_000_000, 1_010_000, 990_000],
    consejo: consejoEjemplo,
  },
  {
    id: "pocos-datos",
    nombre: "Pocos datos",
    producto: "Producto de ejemplo",
    precioVisto: 1_000_000,
    preciosComparables: [1_000_000, 1_100_000],
    consejo: consejoEjemplo,
  },
];
