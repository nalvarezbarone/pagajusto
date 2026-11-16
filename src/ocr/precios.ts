// Busca precios dentro del texto que devolvió el OCR. Sin dependencias del navegador.

export interface PrecioDetectado {
  texto: string; // lo que se leyó, tal cual
  valor: number; // el número ya convertido
  moneda: "ARS" | "USD";
}

export interface ResultadoLectura {
  precios: PrecioDetectado[];
  porPrivado: boolean; // dice "precio por privado", "consultar", "MD", etc.
}

// Un monto: "1.869.999", "1,869,999", "1869999", "850.000", "1.200"
const MONTO = String.raw`\d{1,3}(?:[.,\s]\d{3})+|\d{3,9}`;
const REGEX_PRECIO = new RegExp(
  String.raw`(U\$S|USD|u\$s|us\$|\$)\s*(${MONTO})(?:[.,]\d{1,2})?`,
  "g",
);

function aNumero(monto: string): number {
  return Number(monto.replace(/[.,\s]/g, ""));
}

export function leerPrecios(texto: string): ResultadoLectura {
  const precios: PrecioDetectado[] = [];
  for (const m of texto.matchAll(REGEX_PRECIO)) {
    const simbolo = m[1].toUpperCase();
    const valor = aNumero(m[2]);
    if (!Number.isFinite(valor) || valor <= 0) continue;
    precios.push({
      texto: m[0].trim(),
      valor,
      moneda: simbolo === "$" ? "ARS" : "USD",
    });
  }
  const porPrivado = /por\s+privado|al\s+privado|consult(?:a|ar|á)\b|\bMD\b|mensaje\s+directo|escrib(?:í|i|ime)/i.test(texto);
  return { precios, porPrivado };
}
