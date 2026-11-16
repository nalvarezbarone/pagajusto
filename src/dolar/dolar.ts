// Cotización del dólar oficial: fuente principal + respaldo, con caché de 1 hora.
// Se usa el valor de VENTA (lo que paga una persona). Ver docs/decisiones.md.

import { TTL_DOLAR_MS, type crearCache } from "../cache/cache";

export interface Cotizacion {
  venta: number;
  fuente: string;
  /** Fecha de actualización que informa la fuente (ISO). */
  fecha: string | null;
  deCache: boolean;
}

interface Fuente {
  nombre: string;
  url: string;
  extraer: (json: any) => { venta: unknown; fecha: unknown };
}

export const FUENTES: Fuente[] = [
  { nombre: "dolarapi.com", url: "https://dolarapi.com/v1/dolares/oficial", extraer: (j) => ({ venta: j?.venta, fecha: j?.fechaActualizacion }) },
  { nombre: "bluelytics.com.ar", url: "https://api.bluelytics.com.ar/v2/latest", extraer: (j) => ({ venta: j?.oficial?.value_sell, fecha: j?.last_update }) },
];

/** Descarta valores absurdos (error de la fuente) en vez de usarlos. */
export function valido(venta: unknown): venta is number {
  return typeof venta === "number" && Number.isFinite(venta) && venta >= 10 && venta <= 100_000;
}

export async function obtenerDolar(deps: {
  fetch: typeof fetch;
  cache: ReturnType<typeof crearCache>;
}): Promise<Cotizacion | null> {
  const guardada = await deps.cache.leer<Omit<Cotizacion, "deCache">>("dolar", TTL_DOLAR_MS);
  if (guardada && valido(guardada.venta)) return { ...guardada, deCache: true };

  for (const f of FUENTES) {
    try {
      const resp = await deps.fetch(f.url);
      if (!resp.ok) continue;
      const { venta, fecha } = f.extraer(await resp.json());
      if (!valido(venta)) continue;
      const cot = { venta, fuente: f.nombre, fecha: typeof fecha === "string" ? fecha : null };
      await deps.cache.guardar("dolar", cot);
      return { ...cot, deCache: false };
    } catch {
      // pasa a la fuente de respaldo
    }
  }
  return null;
}

/** ¿El dato es viejo? (más de `dias` días). */
export function esViejo(fechaIso: string | null, ahora: Date, dias = 5): boolean {
  if (!fechaIso) return true;
  return (ahora.getTime() - Date.parse(fechaIso)) / 86_400_000 > dias;
}
