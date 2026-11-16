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
