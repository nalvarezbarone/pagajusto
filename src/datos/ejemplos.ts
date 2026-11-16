// DATOS DE EJEMPLO: números y publicaciones inventados SOLO para mostrar cómo se ve el panel.
// No son precios reales de ningún producto ni de ninguna tienda.
// Se usan números redondos a propósito, para que se note que son de mentira.

import type { Publicacion, TipoVendedor } from "../calculo/filtro";
import type { GradoUsado } from "../identificador/consolas";

export interface CasoEjemplo {
  id: string;
  nombre: string;
  precioVisto: number;
  /** Precios de ejemplo de otras publicaciones del mismo producto. */
  preciosComparables: number[];
  consejo: string;
}

/** Dólar de EJEMPLO (inventado). El valor real se toma en el Hito 8. */
export const DOLAR_EJEMPLO = 1_000;

export const TITULO_EJEMPLO = "PlayStation 5 Slim Digital + Astro Bot + Gran Turismo 7";
const consejoEjemplo = "Consejo de ejemplo: si hay un cupón o una fecha especial cerca, mirá antes de comprar.";

export const CASOS: CasoEjemplo[] = [
  { id: "verde", nombre: "Verde (justo)", precioVisto: 1_000_000,
    preciosComparables: [950_000, 980_000, 1_000_000, 1_000_000, 1_010_000, 1_020_000, 1_030_000, 1_050_000, 1_060_000], consejo: consejoEjemplo },
  { id: "barato", nombre: "Barato", precioVisto: 800_000,
    preciosComparables: [1_000_000, 1_000_000, 1_020_000, 1_050_000, 1_050_000], consejo: consejoEjemplo },
  { id: "amarillo", nombre: "Amarillo", precioVisto: 1_100_000,
    preciosComparables: [1_000_000, 1_000_000, 1_020_000, 1_050_000, 980_000, 1_000_000], consejo: consejoEjemplo },
  { id: "rojo", nombre: "Rojo (caro)", precioVisto: 1_300_000,
    preciosComparables: [1_000_000, 1_000_000, 1_020_000, 1_050_000, 980_000, 1_000_000, 1_010_000, 990_000], consejo: consejoEjemplo },
  { id: "pocos-datos", nombre: "Pocos datos", precioVisto: 1_000_000,
    preciosComparables: [1_100_000], consejo: consejoEjemplo },
];

const VENDEDORES: TipoVendedor[] = ["tienda-grande", "mercado-libre", "tienda-grande", "mercado-libre"];

/** Arma publicaciones de ejemplo: la que se mira, las comparables, y algunas que se tienen que descartar. */
export function publicacionesDeEjemplo(caso: CasoEjemplo, precioVisto: { valor: number; moneda: "ARS" | "USD" } = { valor: caso.precioVisto, moneda: "ARS" }): Publicacion[] {
  const base = {
    estado: "nuevo" as const, titulo: TITULO_EJEMPLO, moneda: "ARS" as const, tipoPrecio: "contado" as const, hayStock: true, fecha: null };
  const lista: Publicacion[] = [
    { ...base, precio: precioVisto.valor, moneda: precioVisto.moneda, fuente: "marketplace", vendedor: "informal", esLaVista: true, fecha: "2026-11-10" },
    ...caso.preciosComparables.map((p, i): Publicacion => ({
      ...base, precio: p, fuente: VENDEDORES[i % 4] === "mercado-libre" ? "mercado-libre" : "tienda", vendedor: VENDEDORES[i % 4],
    })),
    // Casos que el filtro tiene que descartar, para ver el motivo en "¿De dónde sale este número?":
    { ...base, precio: 900_000, fuente: "tienda", vendedor: "tienda-grande", hayStock: false },
    { ...base, titulo: "Joystick para PS5", precio: 100_000, fuente: "tienda", vendedor: "tienda-grande" },
    { ...base, precio: 1_000_000, fuente: "instagram", vendedor: "informal", fecha: "2026-09-01" },
    { ...base, precio: 700_000, tipoPrecio: "efectivo", fuente: "tienda", vendedor: "tienda-grande" },
  ];
  // Usados de EJEMPLO: precios inventados (70% de los nuevos), con distintos grados de estado.
  const grados: Array<GradoUsado | null> = ["como-nuevo", "buen-estado", null, "con-detalles", "buen-estado", null];
  const usados = caso.preciosComparables.map((p, i): Publicacion => ({
    ...base, estado: "usado", precio: Math.round((p * 0.7) / 10_000) * 10_000, fuente: "marketplace", vendedor: "informal",
    fecha: "2026-11-05", gradoUsado: grados[i % grados.length],
  }));
  return [...lista, ...usados];
}
