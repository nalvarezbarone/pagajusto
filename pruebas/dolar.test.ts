import { describe, expect, it } from "vitest";
import { crearCache, type Almacen } from "../src/cache/cache";
import { esViejo, obtenerDolar } from "../src/dolar/dolar";

function almacenEnMemoria(): Almacen {
  const m = new Map<string, unknown>();
  return {
    get: async (k) => m.get(k),
    set: async (k, v) => void m.set(k, v),
    remove: async (ks) => void ks.forEach((k) => m.delete(k)),
    claves: async () => [...m.keys()],
  };
}
const respuesta = (json: unknown, ok = true) => ({ ok, json: async () => json }) as Response;

describe("caché", () => {
  it("devuelve lo guardado y vence", async () => {
    let t = 0;
    const c = crearCache(almacenEnMemoria(), () => t);
    await c.guardar("x", 5);
    expect(await c.leer("x", 1000)).toBe(5);
    t = 1001;
    expect(await c.leer("x", 1000)).toBeNull();
  });
  it("borrarTodo borra solo lo nuestro", async () => {
    const a = almacenEnMemoria();
    await a.set("ajeno", 1);
    const c = crearCache(a);
    await c.guardar("x", 1);
    expect(await c.borrarTodo()).toBe(1);
    expect(await a.get("ajeno")).toBe(1);
  });
});

describe("dólar", () => {
  const ok1 = async () => respuesta({ venta: 1570, fechaActualizacion: "2026-11-13T18:55:00.000Z" });
  it("usa la fuente principal", async () => {
    const r = await obtenerDolar({ fetch: ok1 as never, cache: crearCache(almacenEnMemoria()) });
    expect(r).toMatchObject({ venta: 1570, fuente: "dolarapi.com", deCache: false });
  });
  it("la segunda vez sale de la caché (no vuelve a consultar)", async () => {
    let llamadas = 0;
    const f = (async () => { llamadas++; return await ok1(); }) as never;
    const cache = crearCache(almacenEnMemoria());
    await obtenerDolar({ fetch: f, cache });
    const r = await obtenerDolar({ fetch: f, cache });
    expect(llamadas).toBe(1);
    expect(r?.deCache).toBe(true);
  });
  it("si falla la principal, usa el respaldo", async () => {
    const f = (async (url: string) => url.includes("dolarapi") ? respuesta({}, false) : respuesta({ oficial: { value_sell: 1572 }, last_update: "2026-11-13" })) as never;
    const r = await obtenerDolar({ fetch: f, cache: crearCache(almacenEnMemoria()) });
    expect(r).toMatchObject({ venta: 1572, fuente: "bluelytics.com.ar" });
  });
  it("si la fuente tira un valor absurdo, lo ignora", async () => {
    const f = (async () => respuesta({ venta: 3, oficial: { value_sell: 3 } })) as never;
    expect(await obtenerDolar({ fetch: f, cache: crearCache(almacenEnMemoria()) })).toBeNull();
  });
  it("si caen las dos (error de red), devuelve null: no inventa", async () => {
    const f = (async () => { throw new Error("sin red"); }) as never;
    expect(await obtenerDolar({ fetch: f, cache: crearCache(almacenEnMemoria()) })).toBeNull();
  });
  it("esViejo", () => {
    expect(esViejo("2026-11-13T00:00:00Z", new Date("2026-11-16T12:00:00Z"))).toBe(false);
    expect(esViejo("2026-11-01T00:00:00Z", new Date("2026-11-16T12:00:00Z"))).toBe(true);
    expect(esViejo(null, new Date())).toBe(true);
  });
});
