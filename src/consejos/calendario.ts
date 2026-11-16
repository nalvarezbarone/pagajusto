// Consejos informativos. Regla del MVP: NUNCA dice "esperá" (no hay historial propio que lo respalde).
// Solo informa: cuántos días faltan para un evento, y que existen precios que no cuentan para el número.

import type { Resultado } from "../calculo/filtro";

export interface Evento {
  nombre: string;
  /** Primer día (AAAA-MM-DD). */
  desde: string;
  /** Último día (AAAA-MM-DD). */
  hasta: string;
  /** De dónde salió la fecha: obligatorio. Sin fuente oficial no se carga. */
  fuente: string;
}

/**
 * Calendario REAL. Se carga a mano SOLO con fechas oficiales confirmadas (no se inventan).
 * Pendiente (16/11/2026): Black Friday, Hot Sale y Cyber Monday 2027. Ver docs/decisiones.md.
 */
export const EVENTOS: Evento[] = [];

const MS_DIA = 86_400_000;
const dias = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / MS_DIA);

export function consejoDeEvento(hoy: string, eventos: Evento[], ventanaDias = 45): string | null {
  const vigente = eventos.find((e) => e.desde <= hoy && hoy <= e.hasta);
  if (vigente) return `Hoy está en curso: ${vigente.nombre} (hasta el ${vigente.hasta.split("-").reverse().join("/")}). Compará con el número de arriba.`;
  const proximos = eventos.filter((e) => e.desde > hoy).sort((a, b) => a.desde.localeCompare(b.desde));
  const prox = proximos[0];
  if (!prox) return null;
  const d = dias(hoy, prox.desde);
  if (d > ventanaDias) return null;
  return `Faltan ${d} ${d === 1 ? "día" : "días"} para ${prox.nombre}. Es solo un dato: no sabemos si bajarán los precios.`;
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
