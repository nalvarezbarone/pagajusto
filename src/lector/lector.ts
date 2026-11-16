// Lector de la página que la persona tiene abierta. Corre SOLO cuando aprieta el botón.
// Capas, de la más confiable a la menos: datos estructurados (JSON-LD) → metadatos → precio cercano al título → texto.

import { leerPrecios, MARCA_TACHADO } from "../ocr/precios";
import { identificar, type EstadoTitulo, type GradoUsado } from "../identificador/consolas";

export type Sitio = "instagram" | "marketplace" | "mercado-libre" | "fravega" | "megatone" | "otro";
export type OrigenPrecio = "json-ld" | "meta" | "cerca-del-titulo" | "texto";

export interface Lectura {
  sitio: Sitio;
  url: string;
  titulo: string | null;
  precio: { valor: number; moneda: "ARS" | "USD"; texto: string; origen: OrigenPrecio; posibleDolares: boolean } | null;
  estado: { valor: EstadoTitulo; origen: string } | null;
  /** Fecha de la publicación (AAAA-MM-DD). `aproximada` si salió de un "hace 3 semanas". */
  fecha: { iso: string; aproximada: boolean; origen: string } | null;
  /** Grado del usado si la página lo dice (ej: "Usado - Como nuevo"). */
  grado: GradoUsado | null;
  /** Texto de la descripción del vendedor (Marketplace), útil para reconocer el modelo cuando el título es corto ("Ps5"). */
  descripcion: string | null;
  sinStock: boolean;
  vendida: boolean;
  avisos: string[];
}

export function detectarSitio(url: string): Sitio {
  let host = "", ruta = "";
  try { const u = new URL(url); host = u.hostname.toLowerCase(); ruta = u.pathname; } catch { return "otro"; }
  if (host.endsWith("instagram.com")) return "instagram";
  if (host.endsWith("facebook.com") && ruta.includes("/marketplace")) return "marketplace";
  if (host.includes("mercadolibre.")) return "mercado-libre";
  if (host.endsWith("fravega.com")) return "fravega";
  if (host.endsWith("megatone.net")) return "megatone";
  return "otro";
}

// ---------- JSON-LD ----------
function nodosJsonLd(doc: Document): any[] {
  const salida: any[] = [];
  const visitar = (n: any) => {
    if (!n || typeof n !== "object") return;
    if (Array.isArray(n)) { n.forEach(visitar); return; }
    salida.push(n);
    if (n["@graph"]) visitar(n["@graph"]);
  };
  doc.querySelectorAll('script[type="application/ld+json"]').forEach((s) => {
    try { visitar(JSON.parse(s.textContent ?? "")); } catch { /* JSON roto: se ignora */ }
  });
  return salida;
}
const esTipo = (n: any, tipo: string) => [].concat(n?.["@type"] ?? []).some((t: string) => String(t).toLowerCase() === tipo.toLowerCase());

function ofertaDe(producto: any): any | null {
  const o = producto?.offers;
  if (!o) return null;
  const lista = Array.isArray(o) ? o : [o];
  // "AggregateOffer" trae lowPrice; una oferta simple trae price.
  return lista.find((x) => x?.price != null || x?.lowPrice != null) ?? null;
}

function aNumero(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) && v > 0 ? v : null;
  if (typeof v !== "string") return null;
  // "399999.00" o "399.999,00" o "399999"
  let t = v.trim().replace(/[^\d.,]/g, "");
  if (/,\d{1,2}$/.test(t)) t = t.replace(/\./g, "").replace(",", ".");
  else if (/\.\d{1,2}$/.test(t) && !/\.\d{3}/.test(t)) { /* decimal con punto */ }
  else t = t.replace(/[.,]/g, "");
  const n = Number(t);
  return Number.isFinite(n) && n > 0 ? n : null;
}

const MONEDAS: Record<string, "ARS" | "USD"> = { ARS: "ARS", USD: "USD", U$S: "USD", US$: "USD" };

// ---------- Fecha relativa ("hace 3 semanas") ----------
export function fechaRelativa(texto: string, ahora: Date): { iso: string; aproximada: boolean } | null {
  const t = texto.toLowerCase();
  const m = t.match(/hace\s+(\d+|una?|unos?|un par de)\s*(minutos?|horas?|d[ií]as?|semanas?|meses|mes|a[ñn]os?)/);
  if (!m) { if (/\bayer\b/.test(t)) return { iso: dia(ahora, -1), aproximada: true }; return null; }
  const n = /^\d+$/.test(m[1]) ? Number(m[1]) : 1;
  const u = m[2];
  const dias = u.startsWith("minuto") || u.startsWith("hora") ? 0 : u.startsWith("d") ? n : u.startsWith("semana") ? 7 * n : u.startsWith("mes") ? 30 * n : 365 * n;
  return { iso: dia(ahora, -dias), aproximada: true };
}
function dia(base: Date, delta: number): string {
  const d = new Date(base.getTime() + delta * 86_400_000);
  return d.toISOString().slice(0, 10);
}

// ---------- Texto visible ----------
const EN_LINEA = new Set(["A", "B", "I", "U", "EM", "STRONG", "SPAN", "SMALL", "SUP", "SUB", "MARK", "ABBR", "LABEL", "FONT"]);
const IGNORAR = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "SVG", "HEAD"]);

function estaTachado(el: Element, doc: Document): boolean {
  const tag = el.tagName.toUpperCase();
  if (tag === "S" || tag === "DEL" || tag === "STRIKE") return true;
  try {
    const estilo = doc.defaultView?.getComputedStyle(el);
    return !!estilo && (estilo.textDecorationLine ?? estilo.textDecoration ?? "").includes("line-through");
  } catch { return false; }
}

/** Texto con un salto de línea por cada bloque (como lo vería una persona). Funciona igual en el navegador y en las pruebas. */
function textoPlano(desde: Node | null, doc: Document, max: number, raiz0?: Element): string {
  const salida: string[] = [];
  let largo = 0;
  const raiz = raiz0 ?? doc.body;
  if (!raiz) return "";
  const caminar = (n: Node, activo: boolean): boolean => {
    for (const hijo of Array.from(n.childNodes)) {
      if (largo >= max) return activo;
      if (!activo) {
        if (hijo === desde) { activo = true; continue; }
        if (hijo.contains(desde)) { activo = caminar(hijo, false); continue; }
        continue;
      }
      if (hijo.nodeType === 3) { const t = (hijo.textContent ?? "").replace(/\s+/g, " "); salida.push(t); largo += t.length; continue; }
      if (hijo.nodeType !== 1) continue;
      const el = hijo as Element;
      if (IGNORAR.has(el.tagName.toUpperCase())) continue;
      const bloque = !EN_LINEA.has(el.tagName.toUpperCase());
      if (bloque) salida.push("\n");
      if (estaTachado(el, doc)) salida.push(` ${MARCA_TACHADO} `);
      activo = caminar(el, true) || activo;
      if (bloque) salida.push("\n");
    }
    return activo;
  };
  caminar(raiz, desde === null);
  return salida.join("").replace(/[ \t]*\n[ \t\n]*/g, "\n").trim().slice(0, max);
}

function textoVisible(doc: Document, max = 6000, raiz?: Element): string {
  return textoPlano(null, doc, max, raiz);
}

/** Texto que viene después del título (donde suele estar el precio). */
function textoDespuesDelTitulo(doc: Document, tituloEl: Element | null, raiz: Element, max = 1500): string | null {
  if (!tituloEl) return null;
  return textoPlano(tituloEl, doc, max, raiz);
}

// ---------- Páginas tipo "aplicación" (Marketplace, Instagram) ----------
/** Encabezados que NO son el título de la publicación (menús, secciones de la interfaz). */
const ENCABEZADOS_GENERICOS = /^(notificaciones|marketplace|inicio|messenger|men[uú]|buscar|facebook|instagram|detalles?|descripci[oó]n|informaci[oó]n del vendedor|publicaciones? similares?|sugerencias?|chats?|clasificados|categor[ií]as?|filtros?|contactos?|explorar|reels?|historias?|comentarios?|publicidad|patrocinado|anuncio|sponsored|ver todo|ver m[aá]s)$/i;

/**
 * En Marketplace e Instagram la publicación suele abrirse en una ventana emergente (role="dialog") encima del resto de la página.
 * Se lee SOLO esa ventana; si no hay, la zona principal (role="main"); si no, toda la página.
 */
function raizPrincipal(doc: Document, sitio: Sitio): Element {
  if (sitio === "marketplace" || sitio === "instagram") {
    const ventanas = Array.from(doc.querySelectorAll('[role="dialog"]')).filter((d) => (d.textContent ?? "").trim().length > 40);
    if (ventanas.length) return ventanas[ventanas.length - 1];
    const main = doc.querySelector('[role="main"]');
    if (main) return main;
  }
  return doc.body;
}

/** Primer texto de la zona que contiene un precio (para ubicar dónde está el título: justo antes). */
function nodoConPrecio(raiz: Element): Node | null {
  const doc = raiz.ownerDocument;
  const w = doc.createTreeWalker(raiz, 4 /* NodeFilter.SHOW_TEXT */);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const t = n.textContent ?? "";
    if (t.trim().length < 60 && leerPrecios(t).base) return n;
  }
  return null;
}

function elementoTitulo(doc: Document, sitio: Sitio, raiz: Element): Element | null {
  if (sitio === "marketplace" || sitio === "instagram") {
    const validos = Array.from(raiz.querySelectorAll('h1, h2, h3, [role="heading"]')).filter((e) => {
      const t = (e.textContent ?? "").trim();
      return t.length >= 2 && !ENCABEZADOS_GENERICOS.test(t);
    });
    // El título de una publicación está justo ANTES del precio: se elige el encabezado más cercano que lo precede.
    const precio = nodoConPrecio(raiz);
    if (precio) {
      const antes = validos.filter((e) => e.compareDocumentPosition(precio) & 4 /* Node.DOCUMENT_POSITION_FOLLOWING */);
      if (antes.length) return antes[antes.length - 1];
    }
    return validos[0] ?? null;
  }
  return doc.querySelector("h1");
}

/** Respaldo: la línea de texto justo arriba del precio (en Marketplace el título suele ser texto común, no un encabezado). */
function tituloPorTexto(doc: Document, raiz: Element): string | null {
  const lineas = textoPlano(null, doc, 6000, raiz).split("\n").map((l) => l.trim());
  const i = lineas.findIndex((l) => l.length < 80 && leerPrecios(l).base);
  for (let j = i - 1; j >= 0 && i > 0; j--) {
    const l = lineas[j];
    if (l.length >= 2 && l.length <= 150 && !ENCABEZADOS_GENERICOS.test(l)) return l;
  }
  return null;
}

/** Saca de un título sobrante: "... | HardGamers", "... - Precio $1.349.000 en Liontech Gaming". */
export function limpiarTitulo(t: string): string {
  return t
    .replace(/\s*[-–|]\s*Precio\s+(?:U\$S|USD|\$)\s*[\d.,]+.*$/i, "")
    .replace(/\s*\|\s*[^|]{2,30}$/i, "")
    .trim();
}

/** Sitios que listan productos NUEVOS (tiendas y comparadores): si la página no dice el estado, se supone nuevo y se avisa. */
const SITIOS_DE_PRODUCTO_NUEVO = /(hardgamers|mejorescompras|lowpi|musimundo|cetrogar|garbarino|compumundo|coppel|tiendamia)/i;

export function leerPagina(doc: Document, url: string, ahora: Date = new Date()): Lectura {
  const sitio = detectarSitio(url);
  const avisos: string[] = [];
  const raiz = raizPrincipal(doc, sitio);
  const tituloEl = elementoTitulo(doc, sitio, raiz);
  const esAplicacion = sitio === "marketplace" || sitio === "instagram";
  const nodos = nodosJsonLd(doc);
  const producto = nodos.find((n) => esTipo(n, "Product")) ?? null;
  const oferta = ofertaDe(producto);

  // --- Título
  const meta = (nombre: string) =>
    doc.querySelector(`meta[property="${nombre}"], meta[name="${nombre}"], meta[itemprop="${nombre}"]`)?.getAttribute("content") ?? null;
  // En Marketplace/Instagram la página es una aplicación: og:title puede ser de la pantalla anterior, así que primero el título que se ve.
  const noGenerico = (t: string | null | undefined) => (t && !ENCABEZADOS_GENERICOS.test(t.trim()) ? t.trim() : null);
  const tituloCrudo =
    (typeof producto?.name === "string" && producto.name.trim()) ||
    (esAplicacion ? noGenerico(tituloEl?.textContent) || tituloPorTexto(doc, raiz) : null) ||
    noGenerico(meta("og:title")) ||
    noGenerico(tituloEl?.textContent) ||
    noGenerico(doc.title) ||
    null;
  const titulo = tituloCrudo ? limpiarTitulo(tituloCrudo) : null;

  // --- Precio
  let precio: Lectura["precio"] = null;
  const monedaDe = (c: unknown): "ARS" | "USD" => MONEDAS[String(c ?? "ARS").toUpperCase()] ?? "ARS";
  const jp = aNumero(oferta?.price ?? oferta?.lowPrice);
  if (jp !== null) {
    const moneda = monedaDe(oferta.priceCurrency);
    precio = { valor: jp, moneda, texto: String(oferta.price ?? oferta.lowPrice), origen: "json-ld", posibleDolares: false };
  }
  if (!precio) {
    const mp = aNumero(meta("product:price:amount") ?? meta("og:price:amount") ?? meta("price"));
    if (mp !== null) {
      const moneda = monedaDe(meta("product:price:currency") ?? meta("og:price:currency") ?? meta("priceCurrency"));
      precio = { valor: mp, moneda, texto: String(mp), origen: "meta", posibleDolares: false };
    }
  }
  if (!precio) {
    const cerca = textoDespuesDelTitulo(doc, tituloEl, raiz);
    const l = cerca ? leerPrecios(cerca) : null;
    if (l?.base) precio = { valor: l.base.valor, moneda: l.base.moneda, texto: l.base.texto, origen: "cerca-del-titulo", posibleDolares: l.base.posibleDolares };
  }
  const texto = textoVisible(doc, 6000, raiz);
  if (!precio) {
    const l = leerPrecios(texto);
    if (l.base) precio = { valor: l.base.valor, moneda: l.base.moneda, texto: l.base.texto, origen: "texto", posibleDolares: l.base.posibleDolares };
  }
  if (precio && precio.origen !== "json-ld" && precio.origen !== "meta") avisos.push("precio sacado del texto de la página (menos confiable)");
  if (precio?.posibleDolares) avisos.push("monto bajo con $: podrían ser dólares; confirmar");
  if (!precio && /por\s+privado|consult(?:a|ar|á)\b/i.test(texto)) avisos.push('dice "por privado" / consultar: no hay precio');

  // --- Estado
  let estado: Lectura["estado"] = null;
  const cond = String(oferta?.itemCondition ?? producto?.itemCondition ?? "").toLowerCase();
  if (cond.includes("new")) estado = { valor: "nuevo", origen: "json-ld" };
  else if (cond.includes("refurb")) estado = { valor: "reacondicionado", origen: "json-ld" };
  else if (cond.includes("used")) estado = { valor: "usado", origen: "json-ld" };
  if (!estado) {
    const m = texto.match(/(?:Condici\S{1,3}n|Estado)\s*[:\n]?\s*(Nuevo|Usado|Reacondicionado)/i);
    if (m) estado = { valor: m[1].toLowerCase() as EstadoTitulo, origen: "texto de la página" };
  }
  // Grado: "Usado - Como nuevo" / "Usado - Buen estado" / "Usado - Aceptable" (Marketplace)
  let grado: GradoUsado | null = null;
  const mg = texto.match(/(?:Condici\S{1,3}n|Estado)\s*[:\n]?\s*Usado\s*[-–:]\s*(Como nuevo|Buen estado|Aceptable|Con detalles)/i);
  if (mg) {
    const g = mg[1].toLowerCase();
    grado = g === "como nuevo" ? "como-nuevo" : g === "con detalles" ? "con-detalles" : "buen-estado";
    if (g === "aceptable") avisos.push('grado "Aceptable" tomado como "buen estado" (supuesto)');
  }
  if (!estado && titulo) {
    const e = identificar(titulo).estado;
    if (e) estado = { valor: e, origen: "título" };
  }
  if (!estado && (sitio === "fravega" || sitio === "megatone" || SITIOS_DE_PRODUCTO_NUEVO.test(url))) {
    estado = { valor: "nuevo", origen: "supuesto: tienda o comparador de productos nuevos" };
    avisos.push("estado supuesto (tienda/comparador): no figuraba en la página");
  }

  // --- Descripción (Marketplace): lo que viene después del estado, hasta "Ver más" u otra sección
  let descripcion: string | null = null;
  if (esAplicacion && mg) {
    const resto = texto.slice((mg.index ?? 0) + mg[0].length);
    const corte = resto.search(/Ver m[aá]s|Publicidad|Informaci[oó]n del vendedor|La ubicaci[oó]n es aproximada/i);
    const d = (corte === -1 ? resto.slice(0, 300) : resto.slice(0, corte)).replace(/\s+/g, " ").trim();
    if (d.length >= 3) descripcion = d.slice(0, 300);
  }

  // --- Fecha
  let fecha: Lectura["fecha"] = null;
  const iso = (producto?.datePublished ?? (esAplicacion ? null : meta("article:published_time")) ?? raiz.querySelector("time[datetime]")?.getAttribute("datetime")) as string | null;
  if (iso && !Number.isNaN(Date.parse(iso))) fecha = { iso: iso.slice(0, 10), aproximada: false, origen: "dato de la página" };
  if (!fecha) {
    const r = fechaRelativa(texto, ahora);
    if (r) fecha = { ...r, origen: "texto relativo" };
  }
  if (!fecha && sitio === "instagram") avisos.push("no se pudo leer la fecha (en Instagram se exige menos de 30 días)");
  if (!fecha && sitio === "marketplace") avisos.push("Marketplace no muestra la fecha de publicación: no se puede aplicar el límite de 30 días");
  if (texto.includes(MARCA_TACHADO)) avisos.push("había un precio tachado (precio anterior): se ignoró");

  // --- Stock / vendida
  const disp = String(oferta?.availability ?? "").toLowerCase();
  const cerca = (textoDespuesDelTitulo(doc, tituloEl, raiz, 800) ?? texto.slice(0, 800)).toLowerCase();
  const sinStock = /outofstock|soldout|discontinued/.test(disp) || /\bagotado\b|sin stock|no disponible para tu ubicaci/.test(cerca);
  const vendida = /\bvendid[oa]\b|ya no est[aá] disponible/.test(cerca);

  return { sitio, url, titulo, precio, estado, fecha, grado, descripcion, sinStock, vendida, avisos };
}
