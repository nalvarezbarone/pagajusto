// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { detectarBloqueo, extraerJsonLd, extraerNextData, extraerTarjetasML, extraerTarjetasMegatone, extraerTodo } from "../src/buscador/extractores";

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
