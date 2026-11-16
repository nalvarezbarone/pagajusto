// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { detectarBloqueo, extraerGenerico, extraerJsonLd, extraerNextData, extraerTarjetasML, extraerTarjetasMegatone, extraerTodo } from "../src/buscador/extractores";

const doc = (html: string) => { document.documentElement.innerHTML = html; return document; };
const BASE = "https://ejemplo.com.ar/lista";

describe("JSON-LD", () => {
  it("ItemList de productos", () => {
    const d = doc(`<script type="application/ld+json">{"@type":"ItemList","itemListElement":[
      {"@type":"ListItem","item":{"@type":"Product","name":"PS5 Slim Digital","url":"/p/1","offers":{"price":"1869999","priceCurrency":"ARS","availability":"https://schema.org/InStock"}}},
      {"@type":"ListItem","item":{"@type":"Product","name":"PS5 Slim Disco","url":"/p/2","offers":{"price":1999999,"availability":"https://schema.org/OutOfStock"}}}]}</script>`);
    const r = extraerJsonLd(d, BASE);
    expect(r).toHaveLength(2);
    expect(r[0]).toMatchObject({ titulo: "PS5 Slim Digital", precio: 1869999, url: "https://ejemplo.com.ar/p/1" });
    expect(r[1].agotado).toBe(true);
  });
});

describe("__NEXT_DATA__ (estilo Frávega)", () => {
  it("encuentra objetos con título y precio en cualquier lugar", () => {
    const d = doc(`<script id="__NEXT_DATA__" type="application/json">{"props":{"pageProps":{"results":{"items":[{"title":"Consola PlayStation 5 Slim Digital","salePrice":1869999,"slug":"/p/ps5"},{"title":"Joystick DualSense","salePrice":150000}]}}}}</script>`);
    const r = extraerNextData(d, BASE);
    expect(r.map((x) => x.precio)).toEqual([1869999, 150000]);
  });
  it("JSON roto no rompe", () => expect(extraerNextData(doc(`<script id="__NEXT_DATA__">{no</script>`), BASE)).toEqual([]));
});

describe("tarjetas de Mercado Libre", () => {
  it("toma el precio actual, no el anterior ni las cuotas", () => {
    const d = doc(`<ol><li class="ui-search-layout__item"><a class="poly-component__title" href="/MLA-1">Sony Playstation 5 Slim Digital 1tb</a>
      <s class="andes-money-amount andes-money-amount--previous"><span class="andes-money-amount__fraction">2.200.000</span></s>
      <div class="poly-price__current"><span class="andes-money-amount"><span class="andes-money-amount__currency-symbol">$</span><span class="andes-money-amount__fraction">1.899.999</span></span></div>
      <div class="poly-component__installments"><span class="andes-money-amount"><span class="andes-money-amount__fraction">158.333</span></span></div><span>Usado</span></li></ol>`);
    const r = extraerTarjetasML(d, "https://listado.mercadolibre.com.ar/x");
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ titulo: "Sony Playstation 5 Slim Digital 1tb", precio: 1899999, url: "https://listado.mercadolibre.com.ar/MLA-1" });
    expect(r[0].texto).toContain("Usado");
  });
});

describe("tarjetas de Megatone", () => {
  it("nombre + precio", () => {
    const d = doc(`<a href="/producto/x/"><div><h3 class="Nombre NovaLight">Smart Tv 43 FHD</h3><p class="Precio NovaBold">$399.999</p></div></a>`);
    expect(extraerTarjetasMegatone(d, "https://www.megatone.net/")[0]).toMatchObject({ titulo: "Smart Tv 43 FHD", precio: 399999, url: "https://www.megatone.net/producto/x/" });
  });
});

describe("extraerTodo", () => {
  it("elige la capa con resultados y cuenta las demás", () => {
    const d = doc(`<a><div><h3 class="Nombre">A producto largo</h3><p class="Precio">$1.000</p></div></a><a><div><h3 class="Nombre">B producto largo</h3><p class="Precio">$2.000</p></div></a><a><div><h3 class="Nombre">C producto largo</h3><p class="Precio">$3.000</p></div></a>`);
    const r = extraerTodo(d, "https://www.megatone.net/");
    expect(r.capa).toBe("tarjetas-megatone");
    expect(r.items).toHaveLength(3);
    expect(r.probadas["json-ld"]).toBe(0);
  });
  it("sin nada → capa null", () => expect(extraerTodo(doc("<p>nada</p>"), BASE).capa).toBeNull());
});

describe("detectarBloqueo", () => {
  it("403", () => expect(detectarBloqueo("", 403)).toContain("403"));
  it("verificación de Mercado Libre", () => expect(detectarBloqueo('<link href=".../suspicious-traffic-frontend/gz-account-verification-index.css">', 200)).toContain("verificación"));
  it("página normal", () => expect(detectarBloqueo("<html>" + "x".repeat(70000) + "</html>", 200)).toBeNull());
});

describe("lector genérico (sin depender de nombres de clases)", () => {
  it("tarjetas con símbolo y número separados, precio anterior y cuotas", () => {
    const tarjeta = (t: string, ant: string, act: string, cuota: string, href: string) => `
      <li><div class="aaa"><a href="${href}"><h2>${t}</h2></a>
        <div class="b1"><s><span>$</span><span>${ant}</span></s></div>
        <div class="b2"><span>$</span><span>${act}</span></div>
        <div class="b3">en 12 cuotas de <span>$</span><span>${cuota}</span></div></div></li>`;
    const d = doc(`<ul>${tarjeta("Sony Playstation 5 Slim Digital 1tb", "2.200.000", "1.899.999", "158.333", "/MLA-1")}${tarjeta("Consola Playstation 5 Slim Standard", "2.500.000", "1.999.999", "166.666", "/MLA-2")}${tarjeta("Playstation 5 Slim Digital + Astro Bot", "2.100.000", "1.869.999", "155.833", "/MLA-3")}</ul>`);
    const r = extraerGenerico(d, "https://listado.mercadolibre.com.ar/x");
    expect(r.map((x) => x.precio)).toEqual([1899999, 1999999, 1869999]);
    expect(r[0]).toMatchObject({ titulo: "Sony Playstation 5 Slim Digital 1tb", url: "https://listado.mercadolibre.com.ar/MLA-1" });
  });
  it("tienda en React: precio en un <span>$ 1.869.999</span>", () => {
    const item = (t: string, p: string) => `<article><a href="/p/${t.length}"><img alt=""><span>${t}</span></a><div><span>${p}</span></div></article>`;
    const d = doc(`<main>${item("PS5 Slim Digital Astro Bot Gran Turismo 7", "$ 1.869.999")}${item("PS5 Slim Standard Astro Bot Gran Turismo 7", "$ 1.999.999")}${item("Joystick DualSense Blanco Original", "$ 150.000")}</main>`);
    expect(extraerGenerico(d, "https://www.fravega.com/").map((x) => x.precio)).toEqual([1869999, 1999999, 150000]);
  });
  it("una lista entera (muchos precios) no se toma por una tarjeta", () => {
    const d = doc(`<div><a href="/x">Enlace largo de navegación aquí</a>${Array.from({ length: 6 }, (_, i) => `<span>$ ${1000 + i}.000</span>`).join("")}</div>`);
    expect(extraerGenerico(d, "https://x.com/")).toHaveLength(0);
  });
  it("extraerTodo lo usa cuando las demás capas no encuentran nada", () => {
    const d = doc(`<main>${["Producto uno largo", "Producto dos largo", "Producto tres largo"].map((t, i) => `<article><a href="/p/${i}"><h3>${t}</h3></a><span>$ ${i + 1}.000.000</span></article>`).join("")}</main>`);
    const r = extraerTodo(d, "https://x.com/");
    expect(r.capa).toBe("tarjetas-genericas");
    expect(r.items).toHaveLength(3);
  });
});
