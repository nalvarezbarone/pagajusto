// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { aPublicaciones, consultaDeFicha, consultarFuente, consultarTodas, FUENTES } from "../src/buscador/buscador";
import { calcular } from "../src/calculo/filtro";
import { identificar } from "../src/identificador/consolas";

const tarjetaMegatone = (n: string, p: string) => `<a href="/producto/${n}/"><div><h3 class="Nombre">${n}</h3><p class="Precio">${p}</p></div></a>`;
const respuesta = (html: string, status = 200) => ({ status, text: async () => html }) as Response;
const megatone = FUENTES.find((f) => f.id === "megatone")!;
const ml = FUENTES.find((f) => f.id === "ml")!;

afterEach(() => vi.unstubAllGlobals());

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
