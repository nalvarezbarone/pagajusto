// Extractores: convierten el HTML de una página de resultados en una lista de productos {título, precio, url}.
// Van de la capa más confiable (datos estructurados) a la menos. Cada producto dice con qué capa se leyó.

export interface ItemCrudo {
  titulo: string;
  precio: number;
  moneda: "ARS" | "USD";
  url: string | null;
  /** Texto suelto de la tarjeta (sirve para detectar "Usado", "Agotado", etc.). */
  texto: string;
  origen: "json-ld" | "next-data" | "tarjetas-ml" | "tarjetas-megatone" | "tarjetas-genericas";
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

// ---- 4) Tarjetas de Megatone: <h3 class="Nombre …">título</h3><p class="Precio …">$399.999</p>
export function extraerTarjetasMegatone(doc: Document, base: string): ItemCrudo[] {
  const salida: ItemCrudo[] = [];
  doc.querySelectorAll("h3.Nombre, .Nombre").forEach((n) => {
    const precioEl = n.parentElement?.querySelector(".Precio") ?? n.nextElementSibling;
    const precio = numero(precioEl?.textContent ?? "");
    const titulo = (n.textContent ?? "").trim();
    if (!titulo || !precio) return;
    const a = n.closest("a") ?? n.parentElement?.querySelector("a");
    salida.push({ titulo, precio, moneda: "ARS", url: abs(a?.getAttribute("href"), base), texto: (n.parentElement?.textContent ?? "").replace(/\s+/g, " ").slice(0, 200), origen: "tarjetas-megatone" });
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

const esAnterior = (el: Element) => !!el.closest("s, del, strike, [class*='previous'], [class*='old'], [class*='tachad'], [class*='before'], [class*='antes']");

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
    if (!porTarjeta.has(tarjeta)) porTarjeta.set(tarjeta, { precio: actuales.find((e) => !esCuotaTexto(e)) ?? p });
  }
  const vistos = new Set<string>();
  const salida: ItemCrudo[] = [];
  for (const [tarjeta, { precio }] of porTarjeta) {
    const ancla = Array.from(tarjeta.querySelectorAll("a[href]")).find((a) => (a.textContent ?? "").trim().length >= 12) as HTMLAnchorElement;
    const titulo = (tarjeta.querySelector("h1,h2,h3,h4")?.textContent ?? ancla.textContent ?? "").replace(/\s+/g, " ").trim();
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
/** ¿Este precio es el de una cuota? (mira el texto del contenedor inmediato: "12 cuotas de", "por mes") */
const esCuotaTexto = (el: Element) => /cuotas?\b|por mes/i.test((el.parentElement?.parentElement?.textContent ?? el.parentElement?.textContent ?? "").slice(0, 120));

export interface ResultadoExtraccion { items: ItemCrudo[]; capa: string | null; probadas: Record<string, number> }

/** Prueba todas las capas y se queda con la que más productos devuelve (anota cuántos dio cada una, para depurar). */
export function extraerTodo(doc: Document, base: string): ResultadoExtraccion {
  const capas: Record<string, ItemCrudo[]> = {
    "json-ld": extraerJsonLd(doc, base),
    "next-data": extraerNextData(doc, base),
    "tarjetas-ml": extraerTarjetasML(doc, base),
    "tarjetas-megatone": extraerTarjetasMegatone(doc, base),
    "tarjetas-genericas": extraerGenerico(doc, base),
  };
  const probadas = Object.fromEntries(Object.entries(capas).map(([k, v]) => [k, v.length]));
  // Preferimos datos estructurados si hay; si no, la capa con más resultados.
  const orden = ["json-ld", "tarjetas-ml", "tarjetas-megatone", "tarjetas-genericas", "next-data"];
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
