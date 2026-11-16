// Filtro y cálculo: aplica las reglas del documento base a una lista de publicaciones.
// No lee ningún sitio: recibe publicaciones ya leídas y devuelve el número y el motivo de cada descarte.

import { confianza, mediana, semaforo, type Confianza, type Semaforo } from "./calculo";
import { identificar, mismoProducto, type EstadoTitulo, type Ficha, type GradoUsado, type OpcionesComparacion } from "../identificador/consolas";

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
  /** Nuevo / usado / reacondicionado. Si no viene, se intenta sacar del título; si tampoco, se descarta. */
  estado?: EstadoTitulo | null;
  /** Grado del usado, si se conoce. Si no viene, se intenta sacar del título. */
  gradoUsado?: GradoUsado | null;
  /** Mercado Libre: es la "otra opción de compra" de una tarjeta (otro vendedor del mismo producto). Solo para mostrarlo en las pruebas. */
  otraOpcion?: boolean;
  /** Es la publicación que la persona está mirando: siempre cuenta como válida. */
  esLaVista?: boolean;
}

export interface Descartada {
  publicacion: Publicacion;
  motivo: string;
  /** Qué palabra o qué detalle provocó el descarte (para depurar el filtro). */
  detalle?: string;
}

export interface Resultado {
  /** Precios que se usaron, ya en pesos. */
  usadas: Array<{ publicacion: Publicacion; precioPesos: number; avisos: string[] }>;
  descartadas: Descartada[];
  medianaGeneral: number | null;
  medianaPorVendedor: Partial<Record<TipoVendedor, { mediana: number; cantidad: number }>>;
  cantidad: number;
  confianza: Confianza;
  estadoBuscado: "nuevo" | "usado";
  /** Solo usados: más de la mitad de los precios usados no dice en qué estado está (bajó la confianza un nivel). */
  bajoPorFaltaDeGrado: boolean;
  /** Más de la mitad de los precios usados tiene un supuesto (ej. "no dice el modelo"): la confianza bajó un nivel. */
  bajoPorSupuestos: boolean;
  /** Semáforo del precio visto contra la mediana; null si no hay suficientes datos. */
  semaforo: Semaforo | null;
  precioVisto: number | null;
  /**
   * Si Mercado Libre y las tiendas grandes difieren más de UMBRAL_DESACUERDO_CANALES, no hay UN número justo:
   * se muestran los dos. En ese caso la confianza baja a "orientativo" y no hay semáforo.
   */
  desacuerdoCanales: DesacuerdoCanales | null;
}

export interface DesacuerdoCanales {
  mercadoLibre: { mediana: number; cantidad: number };
  tiendas: { mediana: number; cantidad: number };
  /** Cuánto más caro es el canal caro respecto del barato (0,36 = 36% más). */
  diferencia: number;
}

/** Diferencia entre canales a partir de la cual no se da un único número (supuesto, a calibrar). */
export const UMBRAL_DESACUERDO_CANALES = 0.2;
/** Mínimo de precios en CADA canal para poder comparar (con uno solo sería ruido). */
export const MINIMO_POR_CANAL = 2;

export interface Opciones {
  /** Producto buscado (ficha). */
  objetivo: Ficha;
  /** Fecha de hoy (AAAA-MM-DD), para poder probar con cualquier día. */
  hoy: string;
  /** Qué tan estricta es la comparación (ver `NIVELES`). Por defecto, la más exacta. */
  opcionesComparacion?: OpcionesComparacion;
  /** Qué estado busca la persona. Por defecto "nuevo". */
  estadoBuscado?: "nuevo" | "usado";
  /** Pesos por dólar (dólar oficial del momento). Null si no se pudo obtener. */
  cotizacionDolar: number | null;
}

const MS_DIA = 86_400_000;
export const DIAS_MAXIMOS_REDES = 30;

function diasEntre(desde: string, hasta: string): number {
  return Math.floor((Date.parse(hasta) - Date.parse(desde)) / MS_DIA);
}

export function calcular(publicaciones: Publicacion[], op: Opciones): Resultado {
  const estadoBuscado = op.estadoBuscado ?? "nuevo";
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

    const descartar = (motivo: string, detalle?: string) => descartadas.push({ publicacion: p, motivo, detalle });

    // La que la persona está mirando siempre cuenta, salvo que no se pueda convertir a pesos.
    if (!p.esLaVista) {
      const mismo = mismoProducto(op.objetivo, identificar(p.titulo), op.opcionesComparacion);
      if (!mismo.igual) { descartar(mismo.motivo ?? "otro producto", mismo.detalle); continue; }
      avisos.push(...(mismo.supuestos ?? []));
      const estado = p.estado ?? identificar(p.titulo).estado;
      if (!estado) { descartar("no dice si es nuevo o usado"); continue; }
      if (estado === "reacondicionado") { descartar("reacondicionado (se compara por separado)"); continue; }
      if (estado !== estadoBuscado) { descartar(`es ${estado} (estás buscando ${estadoBuscado})`); continue; }
      if (estadoBuscado === "usado") {
        const grado = p.gradoUsado ?? identificar(p.titulo).gradoUsado;
        if (grado === "con-detalles") { descartar("usado con detalles o fallas (se excluye)"); continue; }
        if (!grado) avisos.push("usado sin dato del grado de estado");
        else avisos.push(`usado: ${grado === "como-nuevo" ? "como nuevo" : "buen estado"}`);
      }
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

  let nivel = confianza(todos.length);
  // Usados: si más de la mitad no dice en qué estado está, la confianza baja un nivel.
  let bajoPorFaltaDeGrado = false;
  if (estadoBuscado === "usado" && usadas.length > 0) {
    const sinGrado = usadas.filter((u) => u.avisos.some((a) => a.includes("sin dato del grado"))).length;
    if (sinGrado > usadas.length / 2) {
      bajoPorFaltaDeGrado = true;
      nivel = nivel === "muy-confiable" ? "orientativo" : "pocos-datos";
    }
  }
  const med = mediana(todos);
  // Si más de la mitad de los precios usados descansa en un supuesto ("no dice el modelo"), la confianza baja un nivel.
  let bajoPorSupuestos = false;
  if (usadas.length > 0 && usadas.filter((u) => u.avisos.some((a) => a.startsWith("no dice"))).length > usadas.length / 2) {
    bajoPorSupuestos = true;
    nivel = nivel === "muy-confiable" ? "orientativo" : "pocos-datos";
  }
  // Canales que no coinciden (ML vs. tiendas grandes): no hay un único número justo.
  let desacuerdoCanales: DesacuerdoCanales | null = null;
  const ml = porVendedor["mercado-libre"], tg = porVendedor["tienda-grande"];
  if (ml && tg && ml.cantidad >= MINIMO_POR_CANAL && tg.cantidad >= MINIMO_POR_CANAL) {
    const dif = Math.max(ml.mediana, tg.mediana) / Math.min(ml.mediana, tg.mediana) - 1;
    if (dif > UMBRAL_DESACUERDO_CANALES) {
      desacuerdoCanales = { mercadoLibre: ml, tiendas: tg, diferencia: dif };
      if (nivel === "muy-confiable") nivel = "orientativo";
    }
  }
  const hayNumero = nivel !== "pocos-datos" && med !== null;
  return {
    usadas,
    descartadas,
    medianaGeneral: hayNumero ? med : null,
    medianaPorVendedor: porVendedor,
    cantidad: todos.length,
    confianza: nivel,
    estadoBuscado,
    bajoPorFaltaDeGrado,
    bajoPorSupuestos,
    semaforo: hayNumero && !desacuerdoCanales && precioVisto !== null ? semaforo(precioVisto, med!) : null,
    precioVisto,
    desacuerdoCanales,
  };
}

// ---------- Comparación por escalones ("englobar las consolas") ----------
export interface Nivel {
  id: 0 | 1 | 2;
  nombre: string;
  descripcion: string;
  opciones: OpcionesComparacion;
}

export const NIVELES: Nivel[] = [
  { id: 0, nombre: "exacto", descripcion: "mismo modelo, edición y paquete de juegos", opciones: {} },
  { id: 1, nombre: "misma consola y edición", descripcion: "misma consola y edición, CUALQUIER paquete de juegos", opciones: { ignorarPaquete: true } },
  { id: 2, nombre: "la consola en sí", descripcion: "misma consola, cualquier edición y paquete de juegos", opciones: { ignorarPaquete: true, ignorarEdicion: true } },
];

export const MINIMO_PRECIOS = 3;

export interface ResultadoEscalonado extends Resultado {
  nivel: Nivel;
  /** Cuántos precios dio cada escalón probado (para mostrarlo). */
  intentos: Array<{ nivel: Nivel; cantidad: number }>;
}

/**
 * Prueba de lo más exacto a lo más amplio y se queda con el primer escalón que junta suficientes precios.
 * Cuanto más se amplía, menos confiable: en los escalones ampliados nunca se dice "muy confiable".
 */
export function calcularEscalonado(publicaciones: Publicacion[], op: Opciones): ResultadoEscalonado {
  const intentos: ResultadoEscalonado["intentos"] = [];
  let ultimo: { r: Resultado; n: Nivel } | null = null;
  for (const n of NIVELES) {
    const r = calcular(publicaciones, { ...op, opcionesComparacion: n.opciones });
    intentos.push({ nivel: n, cantidad: r.cantidad });
    ultimo = { r, n };
    if (r.cantidad >= MINIMO_PRECIOS) break;
  }
  const { r, n } = ultimo!;
  const confianzaFinal: Confianza = n.id > 0 && r.confianza === "muy-confiable" ? "orientativo" : r.confianza;
  return { ...r, confianza: confianzaFinal, nivel: n, intentos };
}
