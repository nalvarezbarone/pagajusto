// Busca precios dentro del texto que devolvió el OCR. Sin dependencias del navegador.

/** Qué clase de número es: el precio que importa ("base") u otro número cercano que no hay que confundir. */
export type TipoPrecio = "base" | "cuota" | "otra-opcion" | "sin-impuestos" | "tachado";

/** Marca que el lector de páginas pone antes de un texto tachado (precio anterior). */
export const MARCA_TACHADO = "⟦tachado⟧";

export interface PrecioDetectado {
  tipo: TipoPrecio;
  texto: string; // lo que se leyó, tal cual
  valor: number; // el número ya convertido
  moneda: "ARS" | "USD";
  /** true si el símbolo es "$" pero el monto es tan bajo que podría ser en dólares. */
  posibleDolares: boolean;
}

export interface ResultadoLectura {
  precios: PrecioDetectado[];
  /** El primer precio que no es cuota, ni otra opción, ni sin impuestos. Null si no hay. */
  base: PrecioDetectado | null;
  porPrivado: boolean; // dice "precio por privado", "consultar", "MD", etc.
}

// Un monto en UNA sola línea: "1.869.999", "950 000", "950,000", "1869999", "559".
// Los miles solo se separan con punto, coma o UN espacio, y nunca saltando de línea.
// Miles con espacio: "950 000" (un grupo) o "1 000 000" / "12 000 000" (dos grupos, solo si empieza con 1 o 2 dígitos).
// Con 3 dígitos adelante y dos grupos ("950 000 510") es casi seguro texto pegado de otra línea: no se une.
const MONTO = String.raw`\d{1,3}(?:[.,]\d{3}){1,3}(?![\d])|\d{1,2}(?:[ \u00a0]\d{3}){2}(?![\d])|\d{1,3}[ \u00a0]\d{3}(?![\d])|\d{2,9}`;
const SIMBOLO = String.raw`U\$S|USD|US\$|u\$s|us\$|\$`;
// "$559", "$ 559", "USD 559"
const REGEX_DELANTE = new RegExp(String.raw`(${SIMBOLO})[ \t ]*(${MONTO})(?:[.,]\d{1,2})?`, "gi");
// "559$", "655 $", "559 USD"
const REGEX_DETRAS = new RegExp(String.raw`(?<![\d.,])(${MONTO})[ \t ]*(${SIMBOLO})`, "gi");

function aNumero(monto: string): number {
  return Number(monto.replace(/[.,\s ]/g, ""));
}

export function leerPrecios(texto: string): ResultadoLectura {
  const vistos = new Set<string>();
  const precios: PrecioDetectado[] = [];

  // Mira la línea del precio y la anterior (a veces la etiqueta está arriba: "Otra opción de compra" / "$ 1.795.999").
  const tipoSegunContexto = (texto: string, indice: number): TipoPrecio => {
    if (texto.slice(Math.max(0, indice - MARCA_TACHADO.length - 3), indice).includes(MARCA_TACHADO)) return "tachado";
    const inicio = texto.lastIndexOf("\n", indice - 1) + 1;
    const fin = texto.indexOf("\n", indice);
    const linea = texto.slice(inicio, fin === -1 ? undefined : fin);
    const anterior = texto.slice(texto.lastIndexOf("\n", Math.max(0, inicio - 2)) + 1, inicio);
    const aqui = linea.toLowerCase();
    const arriba = anterior.toLowerCase();
    if (/cuotas?\b|\bx\s?\d{1,2}\b|\/\s?mes|por mes/.test(aqui)) return "cuota";
    if (/sin impuestos/.test(aqui + " " + arriba)) return "sin-impuestos";
    if (/otra opci[oó]n|opci[oó]n de compra|mejor precio/.test(aqui + " " + arriba)) return "otra-opcion";
    return "base";
  };

  const agregar = (crudo: string, simbolo: string, monto: string, indice: number) => {
    const valor = aNumero(monto);
    if (!Number.isFinite(valor) || valor <= 0) return;
    const moneda = simbolo === "$" ? "ARS" : "USD";
    const clave = `${moneda}:${valor}`;
    if (vistos.has(clave)) return;
    vistos.add(clave);
    precios.push({
      tipo: tipoSegunContexto(texto, indice),
      texto: crudo.trim(),
      valor,
      moneda,
      // En Argentina un "$" con menos de 10.000 es raro para consolas: probablemente son dólares.
      posibleDolares: moneda === "ARS" && valor < 10_000,
    });
  };

  for (const m of texto.matchAll(REGEX_DELANTE)) agregar(m[0], m[1].toUpperCase().replace(/\s/g, ""), m[2], m.index ?? 0);
  for (const m of texto.matchAll(REGEX_DETRAS)) agregar(m[0], m[2].toUpperCase(), m[1], m.index ?? 0);

  const porPrivado = /por\s+privado|al\s+privado|consult(?:a|ar|á)\b|\bMD\b|mensaje\s+directo|escrib(?:í|i|ime)/i.test(texto);
  // Orden de aparición en el texto (los dos buscadores recorren por separado).
  precios.sort((a, b) => texto.indexOf(a.texto) - texto.indexOf(b.texto));
  const base = precios.find((p) => p.tipo === "base") ?? null;
  return { precios, base, porPrivado };
}
