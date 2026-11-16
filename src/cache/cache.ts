// Caché local con vencimiento. Guarda en el navegador de la persona (nada sale a ningún servidor).

export interface Almacen {
  get(clave: string): Promise<unknown>;
  set(clave: string, valor: unknown): Promise<void>;
  remove(claves: string[]): Promise<void>;
  claves(): Promise<string[]>;
}

interface Entrada<T> { valor: T; guardadoEn: number }
const PREFIJO = "pj:";

export function crearCache(almacen: Almacen, ahora: () => number = Date.now) {
  return {
    /** Devuelve el valor si existe y no venció (ttlMs). */
    async leer<T>(clave: string, ttlMs: number): Promise<T | null> {
      const e = (await almacen.get(PREFIJO + clave)) as Entrada<T> | undefined;
      if (!e || typeof e.guardadoEn !== "number") return null;
      if (ahora() - e.guardadoEn > ttlMs) return null;
      return e.valor;
    },
    async guardar<T>(clave: string, valor: T): Promise<void> {
      await almacen.set(PREFIJO + clave, { valor, guardadoEn: ahora() } satisfies Entrada<T>);
    },
    /** Botón "borrar caché": borra solo lo nuestro. */
    async borrarTodo(): Promise<number> {
      const mias = (await almacen.claves()).filter((k) => k.startsWith(PREFIJO));
      await almacen.remove(mias);
      return mias.length;
    },
  };
}

/** Almacén real: chrome.storage.local (permiso "storage"). */
export const almacenChrome: Almacen = {
  async get(clave) { return (await chrome.storage.local.get(clave))[clave]; },
  async set(clave, valor) { await chrome.storage.local.set({ [clave]: valor }); },
  async remove(claves) { await chrome.storage.local.remove(claves); },
  async claves() { return Object.keys(await chrome.storage.local.get(null)); },
};

export const TTL_DOLAR_MS = 60 * 60 * 1000; // 1 hora (supuesto)
export const TTL_RESULTADOS_MS = 24 * 60 * 60 * 1000; // 24 horas (supuesto)
