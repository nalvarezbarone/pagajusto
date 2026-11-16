// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { detectarBloqueo, extraerGenerico, extraerJsonEmbebido, literalesGrandes, objetosJson, extraerJsonLd, extraerNextData, extraerTarjetasML, extraerTarjetasMegatone, extraerTodo } from "../src/buscador/extractores";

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

describe("JSON embebido en <script> (Mercado Libre dibuja la lista desde datos)", () => {
  const tarjeta = (t: string, valor: number, url: string, extra = "") => ({ metadata: { id: "MLA1", url },
    components: [{ type: "title", title: { text: t } }, { type: "price", price: { current_price: { value: valor, currency: "ARS" }, previous_price: { value: valor + 300000 } } }, { type: "text", text: extra }] });
  const estado = { search: { results: [tarjeta("Sony Playstation 5 Slim Digital 1tb", 1899999, "https://articulo.mercadolibre.com.ar/MLA-1"), tarjeta("PS5 Slim Standard Astro Bot Gt7", 1999999, "https://articulo.mercadolibre.com.ar/MLA-2", "Usado"), tarjeta("Playstation 5 Slim Digital Astro Bot", 1869999, "https://articulo.mercadolibre.com.ar/MLA-3")] }, relleno: "x".repeat(6000) };
  const pagina = (js: string) => { document.documentElement.innerHTML = `<body><script>${js}</script></body>`; return document; };

  it("polycards: título, precio actual (no el anterior) y url", () => {
    const r = extraerJsonEmbebido(pagina(`window.__PRELOADED_STATE__ = ${JSON.stringify(estado)};`), "https://listado.mercadolibre.com.ar/x");
    expect(r.map((x) => x.precio)).toEqual([1899999, 1999999, 1869999]);
    expect(r[0]).toMatchObject({ titulo: "Sony Playstation 5 Slim Digital 1tb", url: "https://articulo.mercadolibre.com.ar/MLA-1" });
    expect(r[1].texto).toContain("usado");
  });
  it("sirve aunque haya otras asignaciones y llaves dentro de textos", () => {
    const js = `var a = {"nota":"texto con } llave y \\" comillas"}; _n.ctx.r=${JSON.stringify(estado)}; var z = 1;`;
    expect(extraerJsonEmbebido(pagina(js), "https://x.com/")).toHaveLength(3);
  });
  it("forma genérica: {title, price:{value}}", () => {
    const e = { items: [1, 2, 3].map((i) => ({ title: "Consola de juegos número " + i, price: { value: 1000000 + i, currency: "ARS" }, permalink: "/p/" + i })), relleno: "y".repeat(6000) };
    expect(extraerJsonEmbebido(pagina(`x=${JSON.stringify(e)};`), "https://x.com/").map((x) => x.precio)).toEqual([1000001, 1000002, 1000003]);
  });
  it("objetosJson ignora lo que no es JSON", () => {
    expect(objetosJson("if(a){b()} " + JSON.stringify({ k: "z".repeat(2500) }))).toHaveLength(1);
  });
});

describe("datos escritos como texto escapado (Mercado Libre: q(\"0:{\\\"…\"))", () => {
  const tarjeta = (t: string, v: number, url: string) => ({ polycard: { metadata: { id: "MLA1", url }, components: [{ type: "title", title: { text: t } }, { type: "price", price: { current_price: { value: v, currency: "ARS" } } }] } });
  const datos = { optimizedResponse: { results: [tarjeta("Sony Playstation 5 Slim Digital 1tb", 1899999, "www.mercadolibre.com.ar/sony-ps5/p/MLA1"), tarjeta("Consola Playstation 5 Slim Standard", 1999999, "https://www.mercadolibre.com.ar/ps5/p/MLA2"), tarjeta("Playstation 5 Slim Astro Bot Gt7", 1869999, "https://www.mercadolibre.com.ar/ps5b/p/MLA3")] }, relleno: "z".repeat(5000) };
  const js = `_n.ctx.s["nr"].q(${JSON.stringify("0:" + JSON.stringify(datos))});_n.ctx.s["nr"].q("1:[]");`;
  const pagina = () => { document.documentElement.innerHTML = `<body><script>${js}</script></body>`; return document; };

  it("literalesGrandes desenvuelve el texto", () => {
    const l = literalesGrandes(js);
    expect(l).toHaveLength(1);
    expect(l[0].startsWith('0:{"optimizedResponse"')).toBe(true);
  });
  it("lee los productos de adentro del texto escapado", () => {
    const r = extraerJsonEmbebido(pagina(), "https://listado.mercadolibre.com.ar/ps5-slim");
    expect(r.map((x) => x.precio)).toEqual([1899999, 1999999, 1869999]);
    expect(r[0].url).toBe("https://www.mercadolibre.com.ar/sony-ps5/p/MLA1"); // la url sin https se completa
  });
});

describe("Frávega real (tarjeta copiada del diagnóstico del dueño, 16/11/2026)", () => {
  const tarjeta = (t: string, ant: string, act: string, sin: string, href: string) => `<article class="sc-87b0945d-1 bwMsmt"><a class="sc-87b0945d-3 dQujLs" href="${href}"><div class="sc-84d95419-0 jcbvdu"><div class="sc-87b0945d-0 frSXlL"><div><span class="sc-1fa74e6c-0 kUaLHc">${t}</span><p class="sc-1a6e2bdb-0 gEGRJy">Vendido por <!-- -->Maxihome</p></div><div data-test-id="product-price" class="sc-b3af6b1a-0 cOAVlH"><div class="sc-b3af6b1a-3 jWfKDq"><div class="sc-b3af6b1a-1 fiVmPH"><span class="sc-e081bce1-0 eudnWN">${ant}</span><span data-test-id="discount-tag" class="sc-b3af6b1a-4 dlxdmf">34</span></div><span class="sc-1d9b1d9e-0 OZgQ">${act}</span></div><p class="sc-b3af6b1a-2 bBZuDj">Precio s/imp. nac.<!-- --> <!-- -->${sin}</p></div></div></div></a></article>`;
  const lista = `<main><div class="image-placeholder holder"><section>${tarjeta("PlayStation PS5 Slim digital 825GB", "$3.327.812", "$2.179.999", "$1.972.850", "/p/a")}${tarjeta("Consola PS5 Slim Standard 1TB Astro Bot", "$2.900.000", "$2.499.999", "$2.300.000", "/p/b")}${tarjeta("Sony PlayStation 5 Slim Digital Gt7", "$2.100.000", "$1.869.999", "$1.700.000", "/p/c")}</section></div></main>`;
  it("toma el precio que se paga (el menor), no el de lista ni el 'sin impuestos'", () => {
    const r = extraerGenerico(doc(lista), "https://www.fravega.com/l/");
    expect(r.map((x) => x.precio)).toEqual([2179999, 2499999, 1869999]);
    expect(r[0]).toMatchObject({ titulo: "PlayStation PS5 Slim digital 825GB", url: "https://www.fravega.com/p/a" });
  });
  it("un contenedor de la página con 'holder' o 'old' en la clase NO invalida todos los precios (el error real)", () => {
    expect(extraerGenerico(doc(lista), "https://www.fravega.com/l/")).toHaveLength(3);
  });
  it("sigue ignorando un precio realmente tachado con clase 'previous'", () => {
    const d = doc(`<ul>${[1, 2, 3].map((i) => `<li><a href="/p/${i}">Producto de prueba número ${i}</a><span class="price-previous">$ 9.000.000</span><span class="price-now">$ ${i}.000.000</span></li>`).join("")}</ul>`);
    expect(extraerGenerico(d, "https://x.com/").map((x) => x.precio)).toEqual([1000000, 2000000, 3000000]);
  });
});
