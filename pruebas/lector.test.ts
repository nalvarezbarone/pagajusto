// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { detectarSitio, fechaRelativa, leerPagina, limpiarTitulo } from "../src/lector/lector";

function pagina(html: string): Document {
  document.documentElement.innerHTML = html;
  return document;
}
const AHORA = new Date("2026-11-16T12:00:00Z");

describe("detectarSitio", () => {
  it.each([
    ["https://www.instagram.com/p/abc/", "instagram"],
    ["https://www.facebook.com/marketplace/item/123/", "marketplace"],
    ["https://articulo.mercadolibre.com.ar/MLA-1-algo", "mercado-libre"],
    ["https://www.fravega.com/p/consola-1/", "fravega"],
    ["https://www.megatone.net/producto/x/", "megatone"],
    ["https://otra.com/", "otro"],
  ])("%s → %s", (u, s) => expect(detectarSitio(u)).toBe(s));
});

describe("JSON-LD (capa más confiable)", () => {
  const doc = () => pagina(`<head><script type="application/ld+json">{"@context":"https://schema.org","@type":"Product","name":"Consola PlayStation 5 Slim Digital + Astro Bot",
    "offers":{"@type":"Offer","price":"1869999.00","priceCurrency":"ARS","availability":"https://schema.org/InStock","itemCondition":"https://schema.org/NewCondition"}}</script></head><body><h1>otro título</h1></body>`);
  it("título, precio y estado", () => {
    const l = leerPagina(doc(), "https://www.fravega.com/p/x/", AHORA);
    expect(l.titulo).toContain("PlayStation 5 Slim");
    expect(l.precio).toMatchObject({ valor: 1869999, moneda: "ARS", origen: "json-ld" });
    expect(l.estado).toEqual({ valor: "nuevo", origen: "json-ld" });
    expect(l.sinStock).toBe(false);
  });
  it("agotado", () => {
    document.head.innerHTML = '<script type="application/ld+json">{"@type":"Product","name":"X","offers":{"price":100,"priceCurrency":"ARS","availability":"https://schema.org/OutOfStock"}}</script>';
    expect(leerPagina(document, "https://www.fravega.com/p/x/", AHORA).sinStock).toBe(true);
  });
  it("@graph y dólares", () => {
    const d = pagina(`<script type="application/ld+json">{"@graph":[{"@type":"WebSite"},{"@type":"Product","name":"PS5","offers":[{"price":"1200","priceCurrency":"USD"}]}]}</script>`);
    expect(leerPagina(d, "https://otra.com/", AHORA).precio).toMatchObject({ valor: 1200, moneda: "USD" });
  });
  it("JSON roto no rompe", () => {
    const d = pagina(`<script type="application/ld+json">{roto</script><h1>PS5 Slim</h1><p>$ 900.000</p>`);
    expect(leerPagina(d, "https://otra.com/", AHORA).precio?.valor).toBe(900000);
  });
});

describe("metadatos", () => {
  it("og + product:price", () => {
    const d = pagina(`<head><meta property="og:title" content="Xbox Series X 1TB"><meta property="product:price:amount" content="1500000"><meta property="product:price:currency" content="ARS"></head><body></body>`);
    const l = leerPagina(d, "https://otra.com/", AHORA);
    expect(l.titulo).toBe("Xbox Series X 1TB");
    expect(l.precio).toMatchObject({ valor: 1500000, origen: "meta" });
  });
});

describe("sin datos estructurados (como Megatone)", () => {
  it("precio más cercano al título, no el de productos relacionados", () => {
    const d = pagina(`<body><h1>Smart Tv 43 FHD</h1><div>Precio <b>$ 399.999</b></div><div>Cuotas $ 33.333 por mes</div><h3>Rack</h3><p>$129.919</p></body>`);
    const l = leerPagina(d, "https://www.megatone.net/producto/x/", AHORA);
    expect(l.precio).toMatchObject({ valor: 399999, origen: "cerca-del-titulo" });
    expect(l.avisos.join()).toContain("texto de la página");
  });
  it("tienda grande: estado supuesto con aviso", () => {
    const d = pagina(`<body><h1>PS5 Slim</h1><p>$ 1.000.000</p></body>`);
    const l = leerPagina(d, "https://www.megatone.net/producto/x/", AHORA);
    expect(l.estado?.valor).toBe("nuevo");
    expect(l.avisos.join()).toContain("estado supuesto");
  });
  it("agotado", () => {
    const d = pagina(`<body><h1>PS5 Slim</h1><p>Agotado</p><p>$ 1.000.000</p></body>`);
    expect(leerPagina(d, "https://www.megatone.net/producto/x/", AHORA).sinStock).toBe(true);
  });
});

describe("redes: Marketplace e Instagram", () => {
  it("Marketplace: condición y 'hace 3 semanas'", () => {
    const d = pagina(`<body><h1>PS5 Slim digital</h1><p>$ 950.000</p><p>Publicado hace 3 semanas en Monte Grande</p><p>Condición Usado - Buen estado</p></body>`);
    const l = leerPagina(d, "https://www.facebook.com/marketplace/item/1/", AHORA);
    expect(l.estado).toMatchObject({ valor: "usado" });
    expect(l.fecha).toEqual({ iso: "2026-10-26", aproximada: true, origen: "texto relativo" });
  });
  it("Instagram: <time datetime> es exacta", () => {
    const d = pagina(`<body><h1>@vendedor</h1><p>PS5 Slim usada $950.000</p><time datetime="2026-11-10T10:00:00Z">6 d</time></body>`);
    const l = leerPagina(d, "https://www.instagram.com/p/a/", AHORA);
    expect(l.fecha).toEqual({ iso: "2026-11-10", aproximada: false, origen: "dato de la página" });
  });
  it("sin fecha: avisa", () => {
    const d = pagina(`<body><h1>PS5</h1><p>$ 900.000</p></body>`);
    expect(leerPagina(d, "https://www.instagram.com/p/a/", AHORA).avisos.join()).toContain("fecha");
  });
  it("por privado: sin precio y lo dice", () => {
    const d = pagina(`<body><h1>PS5 Slim nueva</h1><p>Precio por privado</p></body>`);
    const l = leerPagina(d, "https://www.instagram.com/p/a/", AHORA);
    expect(l.precio).toBeNull();
    expect(l.avisos.join()).toContain("por privado");
  });
  it("vendida", () => {
    const d = pagina(`<body><h1>PS5</h1><p>Vendido</p><p>$ 900.000</p></body>`);
    expect(leerPagina(d, "https://www.facebook.com/marketplace/item/1/", AHORA).vendida).toBe(true);
  });
});

describe("fechaRelativa", () => {
  it.each([
    ["hace 5 días", "2026-11-11"], ["hace una semana", "2026-11-09"], ["hace 2 meses", "2026-09-17"], ["hace 3 horas", "2026-11-16"], ["ayer", "2026-11-15"],
  ])("%s", (t, iso) => expect(fechaRelativa(t, AHORA)?.iso).toBe(iso));
  it("sin match → null", () => expect(fechaRelativa("hola", AHORA)).toBeNull());
});

describe("Marketplace como ventana emergente (estructura SUPUESTA, a confirmar con la página real)", () => {
  const html = `<body>
    <div role="banner"><h1>Notificaciones</h1><div>USD 800 · otro artículo</div></div>
    <div role="main"><h2>Marketplace</h2><div>Un auto USD 800</div></div>
    <div role="dialog"><h1>PS5 Slim digital + 2 joysticks</h1><div>$ 950.000</div><div>Publicado hace 2 semanas en Monte Grande</div><div>Estado</div><div>Usado - Buen estado</div></div>
  </body>`;
  it("lee solo la ventana de la publicación, no el menú ni el fondo", () => {
    const l = leerPagina(pagina(html), "https://www.facebook.com/marketplace/item/1/", AHORA);
    expect(l.titulo).toBe("PS5 Slim digital + 2 joysticks");
    expect(l.precio).toMatchObject({ valor: 950000, moneda: "ARS" });
    expect(l.estado?.valor).toBe("usado");
    expect(l.fecha?.iso).toBe("2026-11-02");
  });
  it("sin ventana: usa la zona principal y salta encabezados genéricos", () => {
    const d = pagina(`<body><h1>Notificaciones</h1><div role="main"><h1>Marketplace</h1><h2>Xbox Series X 1TB</h2><div>US$800</div><div>Estado: Usado</div></div></body>`);
    const l = leerPagina(d, "https://www.facebook.com/marketplace/item/2/", AHORA);
    expect(l.titulo).toBe("Xbox Series X 1TB");
    expect(l.precio).toMatchObject({ valor: 800, moneda: "USD" });
  });
});

describe("comparadores de precios (HardGamers)", () => {
  it("limpia el título y supone estado nuevo con aviso", () => {
    const d = pagina(`<head><title>x</title></head><body><h1>CONSOLA PLAYSTATION 5 PS5 SLIM EDICION DIGITAL CON 1 JOYSTICK - Precio $1.349.000 en Liontech Gaming | HardGamers</h1><p>$1.349.000</p></body>`);
    const l = leerPagina(d, "https://www.hardgamers.com.ar/product/liontech:gro1j6", AHORA);
    expect(l.titulo).toBe("CONSOLA PLAYSTATION 5 PS5 SLIM EDICION DIGITAL CON 1 JOYSTICK");
    expect(l.estado?.valor).toBe("nuevo");
    expect(l.avisos.join()).toContain("estado supuesto");
  });
  it("limpiarTitulo", () => {
    expect(limpiarTitulo("PS5 Slim | HardGamers")).toBe("PS5 Slim");
    expect(limpiarTitulo("PS5 Slim - Precio $1.349.000 en Liontech | HardGamers")).toBe("PS5 Slim");
    expect(limpiarTitulo("PS5 Slim")).toBe("PS5 Slim");
  });
});

describe("Marketplace: el título es el encabezado más cercano antes del precio", () => {
  it("ignora anuncios y secciones que están antes o después", () => {
    const d = pagina(`<body><div role="dialog"><h2>Publicidad</h2><h2>Oferta imperdible en tu zona</h2><h1>PS5 Slim digital 1TB</h1><div>$ 950.000</div><h2>Sugerencias para vos</h2></div></body>`);
    const l = leerPagina(d, "https://www.facebook.com/marketplace/item/3/", AHORA);
    expect(l.titulo).toBe("PS5 Slim digital 1TB");
  });
  it("'Publicidad' y 'Patrocinado' nunca son el título", () => {
    const d = pagina(`<body><div role="dialog"><h2>Publicidad</h2><h2>Patrocinado</h2><h1>Xbox Series X</h1><div>$ 1.200.000</div></div></body>`);
    expect(leerPagina(d, "https://www.facebook.com/marketplace/item/4/", AHORA).titulo).toBe("Xbox Series X");
  });
});

describe("Marketplace real (según captura del dueño, 16/11/2026)", () => {
  // Estructura reproducida del texto visible; los nombres de elementos son SUPUESTOS (el diagnóstico real todavía no llegó).
  const html = `<body>
    <div role="banner"><h1>Notificaciones</h1></div>
    <div role="dialog"><div><h2>Publicidad</h2></div>
      <div><h1>Ps5</h1><div><span>$1 000 000</span> <s>$1 200 000</s> · Disponible</div><div>Publicado en Claypole, BA</div></div>
      <h2>Detalles</h2><div><span>Estado</span><span>Usado - Como nuevo</span></div>
      <div>Ps5 slim</div><div>Dos joystick ...</div><div>Ver más</div>
      <h2>Publicidad</h2><div>TikTok For Business</div><h2>Información del vendedor</h2><div>Javier Corvalan</div></div>
  </body>`;
  const l = () => leerPagina(pagina(html), "https://www.facebook.com/marketplace/item/1563386082497548/", AHORA);
  it("título corto 'Ps5'", () => expect(l().titulo).toBe("Ps5"));
  it("precio actual, no el tachado", () => {
    expect(l().precio).toMatchObject({ valor: 1000000, moneda: "ARS" });
    expect(l().avisos.join()).toContain("tachado");
  });
  it("estado y grado", () => {
    expect(l().estado?.valor).toBe("usado");
    expect(l().grado).toBe("como-nuevo");
  });
  it("descripción para reconocer el modelo", () => expect(l().descripcion).toContain("Ps5 slim"));
  it("sin fecha: avisa que Marketplace no la muestra", () => {
    expect(l().fecha).toBeNull();
    expect(l().avisos.join()).toContain("Marketplace no muestra la fecha");
  });
});

describe("título que NO es un encabezado (caso real: salía 'Publicidad')", () => {
  it("usa la línea de texto justo arriba del precio", () => {
    const d = pagina(`<head><title>Publicidad</title></head><body><div role="dialog"><div>Publicidad</div><div><span>Ps5 slim 2 joystick</span></div><div><span>$1 280 000</span></div><div>Estado</div><div>Usado - Buen estado</div></div></body>`);
    const l = leerPagina(d, "https://www.facebook.com/marketplace/item/1096926202964848/", AHORA);
    expect(l.titulo).toBe("Ps5 slim 2 joystick");
    expect(l.precio?.valor).toBe(1280000);
  });
  it("nunca devuelve 'Publicidad' como título, ni siquiera desde document.title", () => {
    const d = pagina(`<head><title>Publicidad</title></head><body><div role="dialog"><div>Publicidad</div><div>$ 900.000</div></div></body>`);
    expect(leerPagina(d, "https://www.facebook.com/marketplace/item/5/", AHORA).titulo).not.toBe("Publicidad");
  });
});
