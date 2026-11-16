// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { aPublicaciones, consultaAmplia, consultaDeFicha, consultarFuente, consultarTodas, FUENTES, fuentesParaEstado } from "../src/buscador/buscador";
import { calcular } from "../src/calculo/filtro";
import { identificar } from "../src/identificador/consolas";

const tarjetaMegatone = (n: string, p: string) => `<a href="/producto/${n}/"><div><h3 class="Nombre">${n}</h3><p class="Precio">${p}</p></div></a>`;
const respuesta = (html: string, status = 200) => ({ status, text: async () => html }) as Response;
const megatone = FUENTES.find((f) => f.id === "megatone")!;
const ml = FUENTES.find((f) => f.id === "ml")!;

afterEach(() => vi.unstubAllGlobals());

describe("Megatone: la búsqueda que usa el propio sitio", () => {
  it("URL de resultados", () => expect(megatone.url("ps5 slim")).toBe("https://www.megatone.net/resultados-busqueda/?q=ps5%20slim"));
});

describe("plan B automático: ventana chica visible", () => {
  const tabla = (n: number) => `<ul>${Array.from({ length: n }, (_, i) => `<li><a href="/producto/${i}/">Consola PS5 Slim Digital número ${i}</a><span>$ ${1869999 + i}</span></li>`).join("")}</ul>`;
  const stubChrome = (html: string) => {
    const resultados: unknown[] = [{ result: { estado: "complete", precios: 10 } }, { result: { html, url: "https://www.megatone.net/resultados-busqueda/?q=ps5&p=1" } }];
    const remove = vi.fn(async () => undefined);
    const actualizar = vi.fn(async () => undefined);
    vi.stubGlobal("chrome", { windows: { getCurrent: async () => ({ id: 1 }), create: vi.fn(async () => ({ id: 3, tabs: [{ id: 7 }] })), remove, update: actualizar }, scripting: { executeScript: async () => [resultados.shift()] } });
    return { remove, actualizar };
  };
  it("si el directo no trae productos, reintenta en ventana, lo informa y la cierra", async () => {
    vi.stubGlobal("fetch", async () => respuesta("<html><body>cargando…</body></html>"));
    const { remove, actualizar } = stubChrome(tabla(3));
    const m = await consultarFuente(megatone, "ps5", "fetch");
    expect(m.ok).toBe(true);
    expect(m.reintentoEnPestana).toBe(true);
    expect(m.items).toHaveLength(3);
    expect(remove).toHaveBeenCalledWith(3);
    expect(actualizar).toHaveBeenCalledWith(1, { focused: true }); // te devuelve a tu ventana
  });
  it("si el directo ya funciona, no abre ventanas", async () => {
    vi.stubGlobal("fetch", async () => respuesta(tabla(3)));
    const crear = vi.fn();
    vi.stubGlobal("chrome", { windows: { create: crear } });
    const m = await consultarFuente(megatone, "ps5", "fetch");
    expect(m.ok).toBe(true);
    expect(crear).not.toHaveBeenCalled();
  });
});

describe("búsqueda amplia: pone primero el paquete exacto", () => {
  it("con los juegos del paquete (y 'digital' si corresponde)", () => {
    expect(consultaAmplia(identificar("PS5 Slim Standard + Astro Bot + Gran Turismo 7"))).toBe("ps5 slim astro bot gran turismo");
    expect(consultaAmplia(identificar("PS5 Slim Digital + Astro Bot + Gran Turismo 7"))).toBe("ps5 slim digital astro bot gran turismo");
    expect(consultaAmplia(identificar("Xbox Series X 1TB"))).toBe("xbox series x");
  });
  it("Mercado Libre y Frávega usan la amplia; Megatone la corta (su buscador cae en resultados sin relación si es muy larga)", async () => {
    const pedidas: string[] = [];
    vi.stubGlobal("fetch", async (u: string) => { pedidas.push(u); return respuesta(""); });
    vi.stubGlobal("chrome", undefined);
    await consultarTodas(FUENTES.filter((f) => ["ml", "fravega", "megatone"].includes(f.id)), "ps5 slim", "fetch", "ps5 slim astro bot gran turismo");
    expect(pedidas.some((u) => u.includes("listado.mercadolibre.com.ar/ps5-slim-astro-bot-gran-turismo"))).toBe(true);
    expect(pedidas.some((u) => u.includes("keyword=ps5%20slim%20astro%20bot%20gran%20turismo"))).toBe(true);
    expect(pedidas.some((u) => u.includes("megatone.net/resultados-busqueda/?q=ps5%20slim") && !u.includes("astro"))).toBe(true);
  });
});

describe("consulta", () => {
  it("se arma a partir de la ficha (amplia: familia + modelo)", () => {
    expect(consultaDeFicha(identificar("PS5 Slim Digital + Astro Bot + GT7"))).toBe("ps5 slim");
    expect(consultaDeFicha(identificar("Xbox Series X 1TB"))).toBe("xbox series x");
  });
});

describe("consultarFuente", () => {
  it("lee productos de una página normal", async () => {
    vi.stubGlobal("fetch", async () => respuesta(["PlayStation 5 Slim Digital + Astro Bot + Gran Turismo 7", "Joystick PS5", "PS5 Slim Standard"].map((n, i) => tarjetaMegatone(n, `$${1869999 + i}`)).join("")));
    const m = await consultarFuente(megatone, "ps5 slim", "fetch");
    expect(m.ok).toBe(true);
    expect(m.items).toHaveLength(3);
    expect(m.extraccion?.capa).toBe("tarjetas-megatone");
  });
  it("Mercado Libre con pantalla de verificación: falla y dice por qué", async () => {
    vi.stubGlobal("fetch", async () => respuesta('<link href="https://x/suspicious-traffic-frontend/gz-account-verification-index.css">'));
    const m = await consultarFuente(ml, "ps5 slim", "fetch");
    expect(m.ok).toBe(false);
    expect(m.motivo).toContain("verificación");
  });
  it("403", async () => {
    vi.stubGlobal("fetch", async () => respuesta("", 403));
    expect((await consultarFuente(FUENTES[1], "ps5", "fetch")).motivo).toContain("403");
  });
  it("error de red: no rompe, informa", async () => {
    vi.stubGlobal("fetch", async () => { throw new Error("sin conexión"); });
    const m = await consultarFuente(megatone, "ps5", "fetch");
    expect(m).toMatchObject({ ok: false, motivo: "sin conexión" });
  });
  it("una fuente que falla no tira a las demás", async () => {
    vi.stubGlobal("fetch", async (u: string) => (u.includes("megatone") ? respuesta([1, 2, 3].map((i) => tarjetaMegatone("PS5 Slim Digital " + i, "$1.000.000")).join("")) : respuesta("", 403)));
    const r = await consultarTodas([megatone, ml], "ps5 slim", "fetch");
    expect(r.map((x) => x.ok)).toEqual([true, false]);
  });
});

describe("de la búsqueda al cálculo", () => {
  it("filtra otras versiones y accesorios, calcula con lo que queda", async () => {
    const objetivo = identificar("PS5 Slim Digital + Astro Bot + Gran Turismo 7");
    const titulos: Array<[string, string]> = [
      ["PlayStation 5 Slim Digital + Astro Bot + Gran Turismo 7", "$1.869.999"],
      ["PS5 Slim Digital Edition Astro Bot GT7", "$1.899.999"],
      ["Consola PS5 Slim Digital + Astro Bot + Gran Turismo 7 Sony", "$1.879.999"],
      ["PS5 Slim Digital + Fortnite", "$1.700.000"],
      ["Joystick PS5 DualSense", "$150.000"],
      ["PS5 Slim con lector + Astro Bot + GT7", "$1.999.999"],
    ];
    vi.stubGlobal("fetch", async () => respuesta(titulos.map(([n, p]) => tarjetaMegatone(n, p)).join("")));
    const m = await consultarFuente(megatone, "ps5 slim", "fetch");
    const r = calcular(aPublicaciones(m), { objetivo, hoy: "2026-11-16", cotizacionDolar: null });
    expect(r.cantidad).toBe(3);
    expect(r.medianaGeneral).toBe(1879999);
    expect(r.descartadas.map((d) => d.motivo)).toEqual(expect.arrayContaining(["otro paquete de juegos", "otra edición (digital / disco)"]));
  });
});

import { diagnosticarResultados, limpiar } from "../src/buscador/diagnostico";
describe("diagnóstico: no copia datos de sesión", () => {
  const sucio = `melidata("add","platform",{"http":{"cookies":{"LAST_SEARCH":"ps5","_d2id":"4ea7a928","orguseridp":"269396064"},"headers":{"host":"x","x-request-id":"abc"}}}); {"orguseridp":"269396064","_fbp":"fb.2.1"}`;
  it("limpiar borra cookies, ids de usuario y cabeceras", () => {
    const l = limpiar(sucio);
    expect(l).not.toContain("269396064");
    expect(l).not.toContain("4ea7a928");
    expect(l).not.toContain("fb.2.1");
  });
  it("el diagnóstico completo no los incluye aunque estén en un script grande", () => {
    const grande = "a".repeat(60000) + `"cookies":{"_d2id":"SECRETO1","orguseridp":"SECRETO2"}` + ` "components":[{"type":"title"}] ` + `"orguseridp":"SECRETO3"`;
    const html = `<html><head><title>t</title><script>${grande}</script></head><body><p>nada</p></body></html>`;
    const d = diagnosticarResultados(html, "ps5 slim", "https://x.com/", "https://x.com/");
    expect(d).not.toContain("SECRETO");
  });
});

describe("usado: no se consulta a las tiendas que solo venden nuevo", () => {
  it("nuevo: todas", () => expect(fuentesParaEstado(FUENTES, "nuevo").consultar).toHaveLength(FUENTES.length));
  it("usado: solo Mercado Libre; las tiendas quedan omitidas", () => {
    const r = fuentesParaEstado(FUENTES, "usado");
    expect(r.consultar.map((f) => f.id)).toEqual(["ml"]);
    expect(r.omitidas.map((f) => f.id)).toEqual(["fravega", "megatone", "hardgamers"]);
  });
});

describe("tiendas que devuelven de todo: el filtro deja solo las consolas (caso real Megatone/Xbox)", () => {
  it("auriculares, juegos y joysticks no entran al cálculo", async () => {
    const objetivo = identificar("Xbox Series X 1TB");
    const titulos: Array<[string, string]> = [
      ["Microsoft Xbox Series X 1tb", "$2.210.000"],
      ["Consola Xbox Series X 1TB Negra", "$2.300.000"],
      ["Xbox Series X 1TB Microsoft Digital", "$2.250.000"],
      ["Auriculares inalámbricos Xbox Bluetooth para Xbox Series X|S", "$422.865"],
      ["Forza Horizon 5 - Xbox Series X", "$80.000"],
      ["Joystick Xbox Series X Inalámbrico", "$150.000"],
      ["Cable HDMI para Xbox Series X", "$20.000"],
    ];
    vi.stubGlobal("fetch", async () => respuesta(titulos.map(([n, p]) => `<a href="/producto/x/" class="producto"><div class="detalles"><div class="nombre"><h3>${n}</h3></div><div class="precios sin-descuento"><div class="lista">${p}</div></div></div></a>`).join("")));
    const m = await consultarFuente(megatone, "xbox series x", "fetch");
    const r = calcular(aPublicaciones(m), { objetivo, hoy: "2026-11-16", cotizacionDolar: null });
    expect(r.cantidad).toBe(3);
    expect(r.medianaGeneral).toBe(2250000);
    expect(r.descartadas).toHaveLength(4);
  });
});

describe("de la tarjeta de Mercado Libre al estado", () => {
  it("usado y reacondicionado salen de item_condition; sin marca es nuevo", () => {
    const m = { fuente: ml, ok: true, ms: 1, url: "x", items: [
      { titulo: "Consola Sony Playstation 5 Slim Digital", precio: 1869999, moneda: "ARS" as const, url: null, texto: "condicion:nuevo", origen: "json-embebido" as const },
      { titulo: "Consola Sony Playstation 5 Slim Digital", precio: 1300000, moneda: "ARS" as const, url: null, texto: "condicion:usado", origen: "json-embebido" as const },
      { titulo: "Consola Sony Playstation 5 Slim Digital", precio: 1100000, moneda: "ARS" as const, url: null, texto: "condicion:reacondicionado", origen: "json-embebido" as const },
    ] };
    expect(aPublicaciones(m).map((p) => p.estado)).toEqual(["nuevo", "usado", "reacondicionado"]);
  });
  it("buscando usado, entra el usado y se descartan nuevo y reacondicionado", () => {
    const objetivo = identificar("PS5 Slim Digital");
    const mk = (t: string, p: number, cond: string) => ({ titulo: t, precio: p, moneda: "ARS" as const, url: null, texto: "condicion:" + cond, origen: "json-embebido" as const });
    const m = { fuente: ml, ok: true, ms: 1, url: "x", items: [mk("Sony PS5 Slim Digital", 1869999, "nuevo"), mk("Sony PS5 Slim Digital", 1300000, "usado"), mk("Sony PS5 Slim Digital", 1100000, "reacondicionado")] };
    const r = calcular(aPublicaciones(m), { objetivo, hoy: "2026-11-16", cotizacionDolar: null, estadoBuscado: "usado" });
    expect(r.cantidad).toBe(1);
    expect(r.descartadas.map((d) => d.motivo)).toEqual(expect.arrayContaining(["es nuevo (estás buscando usado)", "reacondicionado (se compara por separado)"]));
  });
});
