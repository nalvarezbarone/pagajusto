// Extractores: convierten el HTML de una página de resultados en una lista de productos {título, precio, url}.
// Van de la capa más confiable (datos estructurados) a la menos. Cada producto dice con qué capa se leyó.

export interface ItemCrudo {
  titulo: string;
  precio: number;
  moneda: "ARS" | "USD";
  url: string | null;
  /** Texto suelto de la tarjeta (sirve para detectar "Usado", "Agotado", etc.). */
  texto: string;
  origen: "json-ld" | "next-data" | "json-embebido" | "tarjetas-ml" | "tarjetas-megatone" | "tarjetas-fravega" | "tarjetas-genericas";
  agotado?: boolean;
}

const numero = (v: unknown): number | null => {
  if (typeof v === "number") return Number.isFinite(v) && v > 0 ? v : null;
  if (typeof v !== "string") return null;
  const t = v.replace(/[^\d.,]/g, "");
  if (!t) return null;
  const n = /,\d{1,2}$/.test(t) ? Number(t.replace(/\./g, "").replace(",", ".")) : /\.\d{1,2}$/.test(t) && !/\.\d{3}/.test(t) ? Number(t) : Number(t.replace(/[.,]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
};
const abs = (href: string | null | undefined, base: string): string | null => {
  if (!href) return null;
  if (/^(?:[a-z0-9-]+\.)+[a-z]{2,}\//i.test(href)) href = "https://" + href; // "www.sitio.com/ruta" sin https
  try { return new URL(href, base).toString(); } catch { return null; }
};

// ---- 1) JSON-LD: ItemList / Product con offers
export function extraerJsonLd(doc: Document, base: string): ItemCrudo[] {
  const salida: ItemCrudo[] = [];
  const visitar = (n: any): void => {
    if (!n || typeof n !== "object") return;
    if (Array.isArray(n)) return n.forEach(visitar);
    const tipos = ([] as string[]).concat(n["@type"] ?? []).map((t) => String(t).toLowerCase());
    if (tipos.includes("product")) {
      const o = Array.isArray(n.offers) ? n.offers[0] : n.offers;
      const p = numero(o?.price ?? o?.lowPrice);
      if (p && typeof n.name === "string")
        salida.push({ titulo: n.name, precio: p, moneda: String(o?.priceCurrency ?? "ARS").toUpperCase() === "USD" ? "USD" : "ARS", url: abs(n.url ?? o?.url, base), texto: "",
          origen: "json-ld", agotado: /outofstock|soldout/i.test(String(o?.availability ?? "")) });
    }
    for (const k of ["@graph", "itemListElement", "item", "mainEntity"]) if (n[k]) visitar(n[k]);
  };
  doc.querySelectorAll('script[type="application/ld+json"]').forEach((s) => { try { visitar(JSON.parse(s.textContent ?? "")); } catch { /* ignorar */ } });
  return salida;
}

// ---- 2) __NEXT_DATA__ (sitios hechos con Next.js, como Frávega): se busca cualquier objeto con título y precio
export function extraerNextData(doc: Document, base: string): ItemCrudo[] {
  const s = doc.getElementById("__NEXT_DATA__");
  if (!s?.textContent) return [];
  let raiz: unknown;
  try { raiz = JSON.parse(s.textContent); } catch { return []; }
  const vistos = new Set<string>();
  const salida: ItemCrudo[] = [];
  const CLAVES_TITULO = ["title", "name", "nombre", "description"];
  const CLAVES_PRECIO = ["salePrice", "price", "precio", "finalPrice", "currentPrice", "listPrice", "amount"];
  const caminar = (n: any, profundidad: number): void => {
    if (!n || typeof n !== "object" || profundidad > 14) return;
    if (Array.isArray(n)) { n.forEach((x) => caminar(x, profundidad + 1)); return; }
    const titulo = CLAVES_TITULO.map((k) => n[k]).find((v) => typeof v === "string" && v.length > 8);
    const precio = CLAVES_PRECIO.map((k) => numero(n[k])).find((v) => v !== null && v !== undefined);
    if (titulo && precio) {
      const clave = `${titulo}|${precio}`;
      if (!vistos.has(clave)) {
        vistos.add(clave);
        salida.push({ titulo, precio, moneda: "ARS", url: abs(n.url ?? n.slug ?? n.link, base), texto: "", origen: "next-data" });
      }
    }
    for (const v of Object.values(n)) caminar(v, profundidad + 1);
  };
  caminar(raiz, 0);
  return salida;
}

// ---- 3) Tarjetas de Mercado Libre (clases conocidas "poly-card" / "ui-search"; pueden cambiar)
export function extraerTarjetasML(doc: Document, base: string): ItemCrudo[] {
  const tarjetas = Array.from(doc.querySelectorAll("li.ui-search-layout__item, .poly-card, div.ui-search-result__wrapper"));
  const salida: ItemCrudo[] = [];
  for (const t of tarjetas) {
    const a = t.querySelector("a.poly-component__title, a.ui-search-link, h2 a, h3 a, .ui-search-item__title a") as HTMLAnchorElement | null;
    const titulo = (a?.textContent ?? t.querySelector(".poly-component__title, .ui-search-item__title")?.textContent ?? "").trim();
    // El precio ACTUAL (no el anterior tachado, que tiene la clase --previous).
    const fr = Array.from(t.querySelectorAll(".andes-money-amount")).find((m) => !m.classList.contains("andes-money-amount--previous") && !m.closest(".andes-money-amount--previous, .poly-component__installments, .ui-search-installments"));
    const entero = fr?.querySelector(".andes-money-amount__fraction")?.textContent ?? "";
    const centavos = fr?.querySelector(".andes-money-amount__cents")?.textContent ?? "";
    const precio = numero(entero.replace(/\./g, "") + (centavos ? "." + centavos : ""));
    if (!titulo || !precio) continue;
    const dolar = (fr?.querySelector(".andes-money-amount__currency-symbol")?.textContent ?? "").includes("U");
    salida.push({ titulo, precio, moneda: dolar ? "USD" : "ARS", url: abs(a?.getAttribute("href"), base), texto: (t.textContent ?? "").replace(/\s+/g, " ").slice(0, 300), origen: "tarjetas-ml" });
  }
  return salida;
}

// ---- 4) Tarjetas de Megatone. Diseño real (16/11/2026): <a class="producto"> … <div class="nombre"><h3>título</h3></div> … <div class="precios"><div class="lista">$3.515.535</div><div class="promocional">$2.199.999</div></div>
export function extraerTarjetasMegatone(doc: Document, base: string): ItemCrudo[] {
  const salida: ItemCrudo[] = [];
  const agregarItem = (titulo: string, precio: number | null, href: string | null | undefined, texto: string) => {
    if (!titulo || !precio) return;
    salida.push({ titulo, precio, moneda: "ARS", url: abs(href, base), texto: texto.replace(/\s+/g, " ").slice(0, 300), origen: "tarjetas-megatone" });
  };
  doc.querySelectorAll('a[class~="producto"]').forEach((a) => {
    const titulo = (a.querySelector(".nombre h3, h3")?.textContent ?? "").replace(/\s+/g, " ").trim();
    // El precio que se paga es el "promocional"; si no hay descuento, solo hay "lista". No se toma el "precio neto" (sin impuestos) ni la cuota.
    const el = a.querySelector(".precios .promocional") ?? a.querySelector(".precios .lista");
    agregarItem(titulo, numero(el?.textContent ?? ""), a.getAttribute("href"), a.textContent ?? "");
  });
  if (salida.length) return salida;
  // Diseño anterior (por si el sitio lo vuelve a usar): <h3 class="Nombre"> + <p class="Precio">
  doc.querySelectorAll("h3.Nombre").forEach((n) => {
    const precioEl = n.parentElement?.querySelector(".Precio");
    const a = n.closest("a") ?? n.parentElement?.querySelector("a");
    agregarItem((n.textContent ?? "").trim(), numero(precioEl?.textContent ?? ""), a?.getAttribute("href"), n.parentElement?.textContent ?? "");
  });
  return salida;
}

// ---- 4b) Tarjetas de Frávega. Se apoya en un atributo estable: data-test-id="product-price" (las clases cambian en cada versión)
export function extraerTarjetasFravega(doc: Document, base: string): ItemCrudo[] {
  const salida: ItemCrudo[] = [];
  const todos = elementosDePrecio(doc);
  doc.querySelectorAll('[data-test-id="product-price"]').forEach((bloque) => {
    const a = bloque.closest("a[href]") as HTMLAnchorElement | null;
    const tarjeta = bloque.closest("article") ?? a ?? bloque.parentElement;
    if (!tarjeta) return;
    // De los precios del bloque se descarta el "sin impuestos" y se toma el MENOR (el otro es el de lista).
    const candidatos = todos.filter((e) => bloque.contains(e) && !esSinImpuestos(e));
    const precio = candidatos.map((e) => numero(e.textContent ?? "")).filter((n): n is number => n !== null).sort((x, y) => x - y)[0];
    const titulo = tituloDeTarjeta(tarjeta, a ?? tarjeta);
    if (!precio || titulo.length < 8) return;
    salida.push({ titulo: titulo.slice(0, 200), precio, moneda: "ARS", url: abs(a?.getAttribute("href"), base), texto: (tarjeta.textContent ?? "").replace(/\s+/g, " ").slice(0, 300), origen: "tarjetas-fravega" });
  });
  return salida;
}

// ---- 5) Genérico: no depende de nombres de clases. Busca los precios y deduce la tarjeta que los rodea.
const RE_PRECIO_EXACTO = /^(?:U\$S|US\$|USD|\$)\s*\d{1,3}(?:[.\s]\d{3})+(?:,\d{1,2})?$|^(?:U\$S|US\$|USD|\$)\s*\d{4,9}$/;

function elementosDePrecio(doc: Document): Element[] {
  const salida: Element[] = [];
  doc.body.querySelectorAll("*").forEach((el) => {
    if (["SCRIPT", "STYLE", "NOSCRIPT"].includes(el.tagName)) return;
    const t = (el.textContent ?? "").replace(/\s+/g, " ").trim();
    if (t.length > 22 || !RE_PRECIO_EXACTO.test(t)) return;
    // Nos quedamos con el elemento MÁS CHICO que contiene el precio completo.
    if (Array.from(el.children).some((h) => RE_PRECIO_EXACTO.test((h.textContent ?? "").replace(/\s+/g, " ").trim()))) return;
    salida.push(el);
  });
  return salida;
}

/** ¿Es un precio anterior/tachado? Solo se mira el propio elemento y 3 niveles hacia arriba (no toda la página), y por palabras completas. */
const CLASE_ANTERIOR = /(?:^|[\s_-])(?:old|previous|before|antes|strike|strikethrough|tachad[oa]|list-?price)(?:$|[\s_-])/i;
function esAnterior(el: Element): boolean {
  let e: Element | null = el;
  for (let i = 0; e && i < 4; i++, e = e.parentElement) {
    if (["S", "DEL", "STRIKE"].includes(e.tagName)) return true;
    if (CLASE_ANTERIOR.test(typeof e.className === "string" ? e.className : "")) return true;
  }
  return false;
}

/** El nombre del producto: un encabezado, o el primer texto "suelto" largo de la tarjeta que no sea un precio ni "Vendido por…". */
function tituloDeTarjeta(tarjeta: Element, ancla: Element): string {
  const limpio = (t: string | null | undefined) => (t ?? "").replace(/\s+/g, " ").trim();
  const h = limpio(tarjeta.querySelector("h1,h2,h3,h4")?.textContent);
  if (h.length >= 8) return h;
  const hojas = Array.from(tarjeta.querySelectorAll("*")).filter((e) => e.children.length === 0);
  const hoja = hojas.map((e) => limpio(e.textContent)).find((t) => t.length >= 12 && t.length <= 180 && !/[$]\s?\d/.test(t) && !/^(vendido por|env[ií]o|llega|retir|\d+% ?off|precio s|cuotas?)/i.test(t));
  return hoja ?? limpio(ancla.textContent).slice(0, 120);
}

export function extraerGenerico(doc: Document, base: string): ItemCrudo[] {
  const porTarjeta = new Map<Element, { precio: Element }>();
  for (const p of elementosDePrecio(doc)) {
    if (esAnterior(p)) continue;
    // Se sube hasta encontrar un contenedor que tenga un enlace con texto largo (el título del producto).
    let tarjeta: Element | null = p.parentElement;
    let ancla: HTMLAnchorElement | null = null;
    for (let n = 0; tarjeta && n < 9; n++, tarjeta = tarjeta.parentElement) {
      ancla = Array.from(tarjeta.querySelectorAll("a[href]")).find((a) => (a.textContent ?? "").trim().length >= 12) as HTMLAnchorElement | undefined ?? null;
      if (ancla) break;
    }
    if (!tarjeta || !ancla) continue;
    // Un contenedor con muchos precios "actuales" es la lista entera, no una tarjeta.
    const actuales = elementosDePrecioEn(tarjeta).filter((e) => !esAnterior(e));
    if (actuales.length > 3) continue;
    if (!porTarjeta.has(tarjeta)) {
      // Entre los precios de la tarjeta (sin cuotas ni "sin impuestos") el que se paga es el MENOR: el otro es el de lista, aunque su tachado sea solo CSS.
      const candidatos = actuales.filter((e) => !esCuotaTexto(e) && !esSinImpuestos(e));
      const elegido = candidatos.sort((a, b) => (numero(a.textContent ?? "") ?? Infinity) - (numero(b.textContent ?? "") ?? Infinity))[0];
      if (elegido) porTarjeta.set(tarjeta, { precio: elegido });
    }
  }
  const vistos = new Set<string>();
  const salida: ItemCrudo[] = [];
  for (const [tarjeta, { precio }] of porTarjeta) {
    const ancla = Array.from(tarjeta.querySelectorAll("a[href]")).find((a) => (a.textContent ?? "").trim().length >= 12) as HTMLAnchorElement;
    const titulo = tituloDeTarjeta(tarjeta, ancla);
    const txt = (precio.textContent ?? "").replace(/\s+/g, " ").trim();
    const n = numero(txt);
    if (!n || titulo.length < 8) continue;
    const clave = `${titulo}|${n}`;
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    salida.push({ titulo: titulo.slice(0, 200), precio: n, moneda: /^(U\$S|US\$|USD)/i.test(txt) ? "USD" : "ARS", url: abs(ancla.getAttribute("href"), base),
      texto: (tarjeta.textContent ?? "").replace(/\s+/g, " ").slice(0, 300), origen: "tarjetas-genericas" });
  }
  return salida;
}

function elementosDePrecioEn(raiz: Element): Element[] {
  return elementosDePrecio(raiz.ownerDocument).filter((e) => raiz.contains(e));
}
const esSinImpuestos = (el: Element) => /s\/\s?imp|sin impuestos/i.test((el.parentElement?.textContent ?? "").slice(0, 80));

/** ¿Este precio es el de una cuota? Se mira solo el texto inmediato: lo que viene justo antes ("12 cuotas de") y justo después ("por mes"). */
function esCuotaTexto(el: Element): boolean {
  const cont = el.parentElement?.textContent ?? "";
  const mio = el.textContent ?? "";
  const i = cont.indexOf(mio);
  if (i < 0) return false;
  const antes = cont.slice(Math.max(0, i - 45), i);
  const despues = cont.slice(i + mio.length, i + mio.length + 18);
  return /cuotas?\s*(?:sin inter[eé]s\s*)?(?:de|x)?\s*$/i.test(antes) || /\bx\s?\d{1,2}\s*$/i.test(antes) || /^\s*(?:por mes|\/\s?mes|c\/u)/i.test(despues);
}

// ---- 6) JSON embebido en <script> (Mercado Libre y otros dibujan la lista desde datos incluidos en la página)
/** Saca los objetos JSON de primer nivel que hay dentro de un script JS ("x = {…};"), respetando comillas. */
export function objetosJson(texto: string, maxObjetos = 12): unknown[] {
  const salida: unknown[] = [];
  let i = 0;
  const tope = Math.min(texto.length, 4_000_000);
  while (i < tope && salida.length < maxObjetos) {
    const ini = texto.indexOf("{", i);
    if (ini === -1) break;
    let prof = 0, enCad = false, esc = false, fin = -1;
    for (let j = ini; j < tope; j++) {
      const c = texto[j];
      if (enCad) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') enCad = false; continue; }
      if (c === '"') enCad = true;
      else if (c === "{") prof++;
      else if (c === "}" && --prof === 0) { fin = j; break; }
    }
    if (fin === -1) break;
    if (fin - ini > 2000) { try { salida.push(JSON.parse(texto.slice(ini, fin + 1))); } catch { /* no era JSON puro */ } }
    i = fin + 1;
  }
  return salida;
}

/**
 * Mercado Libre pasa los datos como un TEXTO entre comillas dentro de una llamada: q("0:{\\"optimizedResponse\\":…").
 * Esta función encuentra esos textos largos y los "desenvuelve" (les saca el escapado), para poder leer el JSON de adentro.
 */
export function literalesGrandes(texto: string, minimo = 3000): string[] {
  const salida: string[] = [];
  const tope = Math.min(texto.length, 4_000_000);
  let i = 0;
  while (i < tope) {
    const ini = texto.indexOf('"', i);
    if (ini === -1) break;
    let j = ini + 1, esc = false;
    for (; j < tope; j++) {
      const c = texto[j];
      if (esc) { esc = false; continue; }
      if (c === "\\") esc = true; else if (c === '"') break;
    }
    if (j >= tope) break;
    if (j - ini > minimo) { try { salida.push(JSON.parse(texto.slice(ini, j + 1)) as string); } catch { /* no era un texto JSON válido */ } }
    i = j + 1;
  }
  return salida;
}

/**
 * Mercado Libre (forma real vista el 16/11/2026): …"metadata":{…,"url":"www.mercadolibre.com.ar/…"} … "components":[{"type":"title","id":"title","title":{"text":"…"}} … {"type":"price","price":{"current_price":{"value":2099999,"currency":"ARS"}}} …
 * Se lee con expresiones sobre el TEXTO: no depende de que el JSON se pueda recorrer entero ni de su profundidad.
 */
/**
 * Cada tarjeta de Mercado Libre puede traer "Otra opción de compra": otro vendedor del mismo producto, casi siempre más barato.
 * Esos precios también son ofertas reales. Se buscan TODOS los "current_price" de la tarjeta (los de cuotas usan otra clave).
 */
export function preciosDeLaTarjeta(ventana: string): Array<{ valor: number; moneda: "ARS" | "USD" }> {
  const vistos = new Set<number>();
  const salida: Array<{ valor: number; moneda: "ARS" | "USD" }> = [];
  for (const m of ventana.matchAll(/"current_price":\{"value":(\d+(?:\.\d+)?),"currency":"([A-Za-z]+)"/g)) {
    const valor = Number(m[1]);
    if (!valor || vistos.has(valor)) continue;
    vistos.add(valor);
    salida.push({ valor, moneda: /^u/i.test(m[2]) ? "USD" : "ARS" });
  }
  return salida;
}

export function extraerPolycardsPorTexto(texto: string, base: string): ItemCrudo[] {
  const salida: ItemCrudo[] = [];
  const vistos = new Set<string>();
  const marcas = Array.from(texto.matchAll(/"type":"title","id":"title","title":\{"text":"((?:[^"\\]|\\.)*)"/g));
  marcas.forEach((m, k) => {
    const i = m.index ?? 0;
    const hasta = Math.min(marcas[k + 1]?.index ?? texto.length, i + 9000);
    const ventana = texto.slice(i, hasta);
    const mp = ventana.match(/"current_price":\{"value":(\d+(?:\.\d+)?),"currency":"([A-Za-z]+)"/);
    if (!mp) return;
    let titulo = m[1];
    try { titulo = JSON.parse(`"${m[1]}"`); } catch { /* se deja como vino */ }
    // La url está en "metadata" (antes de los componentes): se busca hacia atrás.
    const antes = texto.slice(Math.max(0, i - 7000), i);
    const posMeta = antes.lastIndexOf('"metadata":{');
    const mu = posMeta >= 0 ? antes.slice(posMeta, posMeta + 2500).match(/"url":"((?:[^"\\]|\\.)*)"/) : null;
    let url: string | null = null;
    if (mu) { try { url = JSON.parse(`"${mu[1]}"`); } catch { url = mu[1]; } }
    const todos = preciosDeLaTarjeta(ventana);
    // Estado: Mercado Libre lo marca con un componente propio al final de cada tarjeta: {"type":"item_condition","item_condition":{"text":"Usado"}}. Sin ese componente, es nuevo.
    const mc = ventana.match(/"item_condition":\{"text":"((?:[^"\\]|\\.)*)"/);
    const condicion = (mc?.[1] ?? "").toLowerCase();
    todos.forEach((pr, idx) => {
      const clave = `${titulo}|${pr.valor}`;
      if (titulo.length < 8 || vistos.has(clave)) return;
      vistos.add(clave);
      salida.push({ titulo: String(titulo).slice(0, 200), precio: pr.valor, moneda: pr.moneda, url: abs(url, base),
        texto: `${ventana.slice(0, 1500).toLowerCase()} condicion:${condicion || "nuevo"} ${idx > 0 ? "otra-opcion " : ""}${String(url ?? "").toLowerCase()}`, origen: "json-embebido" });
    });
  });
  return salida;
}

export function extraerJsonEmbebido(doc: Document, base: string): ItemCrudo[] {
  const salida: ItemCrudo[] = [];
  const vistos = new Set<string>();
  const agregar = (titulo: string, precio: number | null, moneda: "ARS" | "USD", url: string | null, texto: string) => {
    if (!precio || titulo.length < 8) return;
    const clave = `${titulo}|${precio}`;
    if (vistos.has(clave)) return;
    vistos.add(clave);
    salida.push({ titulo: titulo.slice(0, 200), precio, moneda, url: abs(url, base), texto: texto.slice(0, 300), origen: "json-embebido" });
  };
  const monto = (o: any): { v: number | null; m: "ARS" | "USD" } => {
    const v = numero(o?.value ?? o?.amount ?? o);
    return { v, m: String(o?.currency ?? o?.currency_id ?? "ARS").toUpperCase().startsWith("U") ? "USD" : "ARS" };
  };
  const caminar = (n: any, prof: number): void => {
    if (!n || typeof n !== "object" || prof > 40) return;
    if (Array.isArray(n)) { n.forEach((x) => caminar(x, prof + 1)); return; }
    // Forma 1 (estilo "polycard"): { metadata:{url}, components:[ {type:"title", title:{text}}, {type:"price", price:{current_price:{value}}} ] }
    if (Array.isArray(n.components)) {
      const tit = n.components.find((c: any) => c?.type === "title");
      const pre = n.components.find((c: any) => c?.type === "price");
      const titulo = tit?.title?.text ?? tit?.text ?? "";
      const cur = pre?.price?.current_price ?? pre?.current_price ?? pre?.price;
      const { v, m } = monto(cur);
      if (titulo && v) {
        const crudo = JSON.stringify(n.components);
        const cond = crudo.match(/"item_condition":\{"text":"([^"]*)"/)?.[1]?.toLowerCase() ?? "nuevo";
        const url = n.metadata?.url ?? n.url ?? null;
        agregar(String(titulo), v, m, url, `${crudo.toLowerCase().slice(0, 1500)} condicion:${cond}`);
        // "Otra opción de compra": otros vendedores del mismo producto
        for (const pr of preciosDeLaTarjeta(crudo)) agregar(String(titulo), pr.valor, pr.moneda, url, `${crudo.toLowerCase().slice(0, 1500)} condicion:${cond} otra-opcion`);
      }
    } else {
      // Forma 2 (genérica): { title|name: "...", price|current_price|sale_price: número o {value} }
      const titulo = [n.title, n.name].find((x) => typeof x === "string" && x.length >= 8) ?? (typeof n.title?.text === "string" ? n.title.text : "");
      const p = n.current_price ?? n.sale_price ?? n.price;
      if (titulo && p !== undefined && p !== null && typeof p !== "string") {
        const { v, m } = monto(p);
        if (v) agregar(String(titulo), v, m, n.permalink ?? n.url ?? n.link ?? null, JSON.stringify(n).slice(0, 300).toLowerCase());
      }
    }
    for (const v of Object.values(n)) caminar(v, prof + 1);
  };
  doc.querySelectorAll("script:not([src])").forEach((s) => {
    const t = s.textContent ?? "";
    if (t.length < 5000 || /application\/ld\+json/.test(s.getAttribute("type") ?? "")) return;
    // Primero el script tal cual; después cada texto largo desenvuelto (caso Mercado Libre).
    const fuentes = [t, ...literalesGrandes(t)];
    for (const fuente of fuentes) objetosJson(fuente).forEach((o) => caminar(o, 0));
    // Respaldo: lectura por texto (si recorrer el JSON no alcanzó, p. ej. por profundidad o por un detalle del formato).
    if (salida.length < 3) for (const fuente of fuentes) for (const i of extraerPolycardsPorTexto(fuente, base)) agregar(i.titulo, i.precio, i.moneda, i.url, i.texto);
  });
  return salida;
}

export interface ResultadoExtraccion { items: ItemCrudo[]; capa: string | null; probadas: Record<string, number> }

/** Prueba todas las capas y se queda con la que más productos devuelve (anota cuántos dio cada una, para depurar). */
export function extraerTodo(doc: Document, base: string): ResultadoExtraccion {
  const capas: Record<string, ItemCrudo[]> = {
    "json-ld": extraerJsonLd(doc, base),
    "next-data": extraerNextData(doc, base),
    "tarjetas-ml": extraerTarjetasML(doc, base),
    "tarjetas-megatone": extraerTarjetasMegatone(doc, base),
    "tarjetas-fravega": extraerTarjetasFravega(doc, base),
    "tarjetas-genericas": extraerGenerico(doc, base),
    "json-embebido": extraerJsonEmbebido(doc, base),
  };
  const probadas = Object.fromEntries(Object.entries(capas).map(([k, v]) => [k, v.length]));
  // Preferimos datos estructurados si hay; si no, la capa con más resultados.
  const orden = ["json-embebido", "tarjetas-fravega", "tarjetas-megatone", "tarjetas-ml", "json-ld", "tarjetas-genericas", "next-data"];
  const elegida = orden.find((k) => capas[k].length >= 3) ?? orden.sort((a, b) => capas[b].length - capas[a].length)[0];
  return { items: capas[elegida] ?? [], capa: capas[elegida]?.length ? elegida : null, probadas };
}

/** Páginas "de bloqueo": no son resultados. */
export function detectarBloqueo(html: string, status: number): string | null {
  if (status === 403 || status === 429) return `la fuente respondió ${status} (acceso bloqueado)`;
  if (/suspicious-traffic|account-verification|gz-account-verification/i.test(html)) return "Mercado Libre mostró una pantalla de verificación (tráfico sospechoso)";
  if (/captcha|are you a robot|verificaci[oó]n de seguridad/i.test(html.slice(0, 20000)) && html.length < 60000) return "la fuente pidió un captcha o verificación";
  if (/\/login|iniciar sesi[oó]n/i.test(html.slice(0, 3000)) && html.length < 30000) return "la fuente pidió iniciar sesión";
  return null;
}

/** Para el diagnóstico: explica qué hizo el lector genérico con los primeros precios (por qué los aceptó o los descartó). */
export function trazaGenerico(doc: Document): string[] {
  const L: string[] = [];
  const precios = elementosDePrecio(doc);
  L.push(`precios "solo precio" encontrados: ${precios.length}`);
  precios.slice(0, 4).forEach((p, n) => {
    const partes = [`#${n + 1} "${(p.textContent ?? "").trim()}"`, `anterior=${esAnterior(p)}`];
    let t: Element | null = p.parentElement;
    let nivel = 0;
    let ancla: Element | null = null;
    for (; t && nivel < 9; nivel++, t = t.parentElement) {
      ancla = Array.from(t.querySelectorAll("a[href]")).find((a) => (a.textContent ?? "").trim().length >= 12) ?? null;
      if (ancla) break;
    }
    partes.push(ancla ? `ancla a ${nivel} niveles ("${(ancla.textContent ?? "").trim().slice(0, 30)}")` : "SIN ancla con texto en 9 niveles");
    if (t) partes.push(`precios en esa tarjeta=${elementosDePrecio(doc).filter((e) => t!.contains(e)).length}`);
    L.push(partes.join(" | "));
  });
  return L;
}
