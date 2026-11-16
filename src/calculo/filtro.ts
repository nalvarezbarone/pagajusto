// Filtro y cálculo: aplica las reglas del documento base a una lista de publicaciones.
// No lee ningún sitio: recibe publicaciones ya leídas y devuelve el número y el motivo de cada descarte.

import { confianza, mediana, semaforo, type Confianza, type Semaforo } from "./calculo";
import { identificar, mismoProducto, type Ficha } from "../identificador/consolas";

export type TipoVendedor = "tienda-grande" | "mercado-libre" | "importador" | "informal";
export type Fuente = "tienda" | "mercado-libre" | "instagram" | "marketplace" | "otra";
export type TipoPrecio = "contado" | "transferencia" | "lista" | "efectivo" | "sin-impuestos" | "cuotas";

export interface Publicacion {
  titulo: string;
  precio: number;
  moneda: "ARS" | "USD";
  /** Qué clase de precio es. "efectivo" y "sin-impuestos" no cuentan (decisión del dueño). */
  tipoPrecio: TipoPrecio;
  fuente: Fuente;
  vendedor: TipoVendedor;
  /** false = agotado. */
  hayStock: boolean;
  /** "No disponible para tu ubicación". */
  noDisponibleUbicacion?: boolean;
  vendida?: boolean;
  /** Fecha de la publicación, o null si no se pudo leer. */
  fecha: string | null;
  /** Es la publicación que la persona está mirando: siempre cuenta como válida. */
  esLaVista?: boolean;
}

export interface Descartada {
  publicacion: Publicacion;
  motivo: string;
}

export interface Resultado {
  /** Precios que se usaron, ya en pesos. */
  usadas: Array<{ publicacion: Publicacion; precioPesos: number; avisos: string[] }>;
  descartadas: Descartada[];
  medianaGeneral: number | null;
  medianaPorVendedor: Partial<Record<TipoVendedor, { mediana: number; cantidad: number }>>;
  cantidad: number;
  confianza: Confianza;
  /** Semáforo del precio visto contra la mediana; null si no hay suficientes datos. */
  semaforo: Semaforo | null;
  precioVisto: number | null;
}

export interface Opciones {
  /** Producto buscado (ficha). */
  objetivo: Ficha;
  /** Fecha de hoy (AAAA-MM-DD), para poder probar con cualquier día. */
  hoy: string;
  /** Pesos por dólar (dólar oficial del momento). Null si no se pudo obtener. */
  cotizacionDolar: number | null;
}

const MS_DIA = 86_400_000;
export const DIAS_MAXIMOS_REDES = 30;

function diasEntre(desde: string, hasta: string): number {
  return Math.floor((Date.parse(hasta) - Date.parse(desde)) / MS_DIA);
}

export function calcular(publicaciones: Publicacion[], op: Opciones): Resultado {
  const usadas: Resultado["usadas"] = [];
  const descartadas: Descartada[] = [];
  let precioVisto: number | null = null;

  for (const p of publicaciones) {
    const avisos: string[] = [];

    // Pasamos a pesos primero (hace falta para el precio visto aunque se descarte después).
    let precioPesos = p.precio;
    let sinCotizacion = false;
    if (p.moneda === "USD") {
      if (op.cotizacionDolar === null) sinCotizacion = true;
      else precioPesos = p.precio * op.cotizacionDolar;
    }
    if (p.esLaVista && !sinCotizacion) precioVisto = precioPesos;

    const descartar = (motivo: string) => descartadas.push({ publicacion: p, motivo });

    // La que la persona está mirando siempre cuenta, salvo que no se pueda convertir a pesos.
    if (!p.esLaVista) {
      const mismo = mismoProducto(op.objetivo, identificar(p.titulo));
      if (!mismo.igual) { descartar(mismo.motivo ?? "otro producto"); continue; }
      if (!p.hayStock) { descartar("agotado"); continue; }
      if (p.noDisponibleUbicacion) { descartar("no disponible para tu ubicación"); continue; }
      if (p.vendida) { descartar("marcada como vendida"); continue; }
      if (p.tipoPrecio === "efectivo") { descartar("precio solo en efectivo (no cuenta)"); continue; }
      if (p.tipoPrecio === "sin-impuestos") { descartar("precio sin impuestos nacionales (se ignora)"); continue; }
      if (p.tipoPrecio === "cuotas") { descartar("es el valor de una cuota, no el precio total"); continue; }
      if (p.fuente === "instagram" || p.fuente === "marketplace") {
        if (p.fecha) {
          const dias = diasEntre(p.fecha, op.hoy);
          if (dias > DIAS_MAXIMOS_REDES) { descartar(`publicación de hace ${dias} días (máximo ${DIAS_MAXIMOS_REDES})`); continue; }
        } else {
          avisos.push("sin fecha: no se pudo comprobar que tenga menos de 30 días");
        }
      }
    }
    if (sinCotizacion) { descartar("está en dólares y no hay cotización del dólar"); continue; }

    if (p.tipoPrecio === "lista") avisos.push("precio de lista (no había precio por transferencia)");
    if (p.tipoPrecio === "transferencia") avisos.push("precio por transferencia");
    usadas.push({ publicacion: p, precioPesos, avisos });
  }

  const todos = usadas.map((u) => u.precioPesos);
  const porVendedor: Resultado["medianaPorVendedor"] = {};
  for (const v of ["tienda-grande", "mercado-libre", "importador", "informal"] as const) {
    const lista = usadas.filter((u) => u.publicacion.vendedor === v).map((u) => u.precioPesos);
    const m = mediana(lista);
    if (m !== null) porVendedor[v] = { mediana: m, cantidad: lista.length };
  }

  const nivel = confianza(todos.length);
  const med = mediana(todos);
  const hayNumero = nivel !== "pocos-datos" && med !== null;
  return {
    usadas,
    descartadas,
    medianaGeneral: hayNumero ? med : null,
    medianaPorVendedor: porVendedor,
    cantidad: todos.length,
    confianza: nivel,
    semaforo: hayNumero && precioVisto !== null ? semaforo(precioVisto, med!) : null,
    precioVisto,
  };
}
