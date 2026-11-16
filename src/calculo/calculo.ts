// Reglas del documento base. Todo en funciones simples y sin dependencias del navegador.

export type Semaforo = "barato" | "justo" | "amarillo" | "caro";
export type Confianza = "muy-confiable" | "orientativo" | "pocos-datos";

/** Mediana: el valor del medio. Un precio absurdo casi no pesa (a diferencia del promedio). */
export function mediana(precios: number[]): number | null {
  if (precios.length === 0) return null;
  const orden = [...precios].sort((a, b) => a - b);
  const medio = Math.floor(orden.length / 2);
  return orden.length % 2 === 1 ? orden[medio] : (orden[medio - 1] + orden[medio]) / 2;
}

/**
 * Semáforo (supuesto a calibrar):
 * - "barato": más de 10% por debajo de la mediana
 * - "justo" (verde): hasta 5% por encima (incluye lo que esté entre -10% y +5%)
 * - "amarillo": entre 5% y 15% por encima
 * - "caro" (rojo): más de 15% por encima
 */
export function semaforo(precioVisto: number, medianaPrecios: number): Semaforo {
  const diferencia = (precioVisto - medianaPrecios) / medianaPrecios;
  if (diferencia < -0.1) return "barato";
  if (diferencia <= 0.05) return "justo";
  if (diferencia <= 0.15) return "amarillo";
  return "caro";
}

/** Confianza (supuesto): 8 o más muy confiable, 3 a 7 orientativo, menos de 3 pocos datos. */
export function confianza(cantidadPrecios: number): Confianza {
  if (cantidadPrecios >= 8) return "muy-confiable";
  if (cantidadPrecios >= 3) return "orientativo";
  return "pocos-datos";
}

/** Formato argentino: $ 1.234.567 */
export function formatoPesos(valor: number): string {
  return "$ " + Math.round(valor).toLocaleString("es-AR");
}

/**
 * Posición (0 a 1) del precio visto en la barra de color. La barra va de -20% a +30% respecto de la mediana:
 * barato (-20% a -10%), justo (-10% a +5%), algo caro (+5% a +15%), caro (+15% a +30%).
 * Coincide con los cortes del semáforo.
 */
export const BARRA = { min: -0.2, max: 0.3 };
export function posicionEnBarra(precioVisto: number, medianaPrecios: number): number {
  const dif = (precioVisto - medianaPrecios) / medianaPrecios;
  return Math.min(1, Math.max(0, (dif - BARRA.min) / (BARRA.max - BARRA.min)));
}
/** Diferencia porcentual del precio visto contra la mediana (ej: 0.04 = 4% por encima). */
export function diferencia(precioVisto: number, medianaPrecios: number): number {
  return (precioVisto - medianaPrecios) / medianaPrecios;
}
