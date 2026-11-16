// Consejos informativos. Regla del MVP: NUNCA dice "esperá" (no hay historial propio que lo respalde).
// Solo informa: cuántos días faltan para un evento, y que existen precios que no cuentan para el número.

import type { Resultado } from "../calculo/filtro";

export interface Evento {
  nombre: string;
  /** Primer día (AAAA-MM-DD). */
  desde: string;
  /** Último día (AAAA-MM-DD). */
  hasta: string;
  /** De dónde salió la fecha: obligatorio. */
  fuente: string;
  /** true = fecha ESTIMADA por el historial de años anteriores (no es un anuncio oficial). */
  estimada?: boolean;
}

/**
 * Calendario. Decisión del dueño (16/11/2026): se aceptan fechas basadas en el historial de Argentina,
 * marcadas como "estimada" hasta que haya anuncio oficial. Ver docs/decisiones.md.
 * Pendiente: Hot Sale 2027 (en años anteriores fue en mayo; no hay fecha para cargar) y Cyber Monday 2027.
 */
export const EVENTOS: Evento[] = [
  { nombre: "el Black Friday", desde: "2026-11-27", hasta: "2026-11-27", fuente: "Historial: viernes posterior al Día de Acción de Gracias de EE.UU. (no es anuncio oficial)", estimada: true },
];

const MS_DIA = 86_400_000;
const dias = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / MS_DIA);

export function consejoDeEvento(hoy: string, eventos: Evento[], ventanaDias = 45): string | null {
  const vigente = eventos.find((e) => e.desde <= hoy && hoy <= e.hasta);
  const est = (e: Evento) => (e.estimada ? " (fecha estimada)" : "");
  if (vigente) return `Hoy está en curso: ${vigente.nombre}${est(vigente)} (hasta el ${vigente.hasta.split("-").reverse().join("/")}). Compará con el número de arriba.`;
  const proximos = eventos.filter((e) => e.desde > hoy).sort((a, b) => a.desde.localeCompare(b.desde));
  const prox = proximos[0];
  if (!prox) return null;
  const d = dias(hoy, prox.desde);
  if (d > ventanaDias) return null;
  return `Faltan ${d} ${d === 1 ? "día" : "días"} para ${prox.nombre}${est(prox)}. Es solo un dato: no sabemos si bajarán los precios.`;
}

/** Precios que NO cuentan para el número pero pueden interesar (ej: efectivo). */
export function consejosDePrecio(r: Resultado, formato: (n: number) => string): string[] {
  const lista: string[] = [];
  const efectivo = r.descartadas.filter((d) => d.publicacion.tipoPrecio === "efectivo" && d.publicacion.moneda === "ARS");
  if (efectivo.length) {
    const minimo = Math.min(...efectivo.map((d) => d.publicacion.precio));
    lista.push(`Hay precios en efectivo desde ${formato(minimo)}. No cuentan para el número, pero pueden servirte.`);
  }
  return lista;
}
