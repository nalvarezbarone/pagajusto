// Diagnóstico de una página de resultados: muestra cómo está armada, para poder ajustar el lector sin ver la página.
// Se genera solo cuando la persona toca el botón y se copia; no se envía a ningún lado.
import { extraerTodo, literalesGrandes, trazaGenerico } from "./extractores";

/** Borra datos de sesión y de seguimiento antes de copiar cualquier trozo de script. */
export function limpiar(t: string): string {
  return t
    .replace(/"(?:cookies|headers)"\s*:\s*\{[^}]*\}/gi, '"$1":"[borrado]"')
    .replace(/"(?:orguseridp|user_?id|userid|_d2id|_fbp|_ga[^"]*|cp|x-[a-z0-9-]+|ip|email|nickname|cookie[^"]*)"\s*:\s*"[^"]*"/gi, '"[borrado]":"[borrado]"')
    .replace(/\b(?:orguseridp|_d2id|_fbp)=[^;\s"]+/gi, "[borrado]");
}
const corto = (t: string | null | undefined, n = 80) => (t ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const firma = (el: Element | null) => (el ? el.tagName.toLowerCase() + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).slice(0, 3).join(".") : "") : "?");
function cadena(el: Element | null, n = 7): string {
  const p: string[] = [];
  for (let e = el; e && p.length < n; e = e.parentElement) p.push(firma(e));
  return p.join(" < ");
}

export function diagnosticarResultados(html: string, consulta: string, urlPedida: string, urlFinal?: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const L: string[] = [];
  L.push(`# DIAGNÓSTICO DE FUENTE (versión ${typeof __VERSION__ !== "undefined" ? __VERSION__ : "pruebas"})`);
  L.push(`pedida: ${urlPedida}`);
  if (urlFinal && urlFinal !== urlPedida) L.push(`final (tras redirecciones): ${urlFinal}`);
  L.push(`tamaño: ${(html.length / 1024).toFixed(0)} KB | title: ${corto(doc.title, 100)}`);
  const ext = extraerTodo(doc, urlPedida);
  L.push(`productos por capa: ${JSON.stringify(ext.probadas)} | capa elegida: ${ext.capa ?? "ninguna"}`);

  const marcas = ["__NEXT_DATA__", "__PRELOADED_STATE__", "__NUXT__", "__INITIAL_STATE__", "polycard", "poly-card", "ui-search", "application/ld+json", "dataLayer"];
  L.push(`marcas en el HTML: ${marcas.filter((m) => html.includes(m)).join(", ") || "ninguna"}`);

  L.push("## Scripts más grandes");
  Array.from(doc.querySelectorAll("script")).map((s) => ({ s, n: (s.textContent ?? "").length })).sort((a, b) => b.n - a.n).slice(0, 6)
    .forEach(({ s, n }) => L.push(`- ${n} caracteres | id=${s.id || "-"} | type=${s.type || "-"} | src=${corto(s.getAttribute("src"), 60) || "-"}`));

  const palabras = consulta.toLowerCase().split(/\s+/).filter((x) => x.length >= 3).concat(["playstation"]);
  L.push(`## Textos de la página que contienen: ${palabras.join(" / ")}`);
  const w = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  let n = 0;
  for (let nodo = w.nextNode(); nodo && n < 3; nodo = w.nextNode()) {
    const t = nodo.textContent ?? "";
    const el = nodo.parentElement;
    if (!el || ["SCRIPT", "STYLE", "NOSCRIPT"].includes(el.tagName)) continue;
    if (t.trim().length < 10 || !palabras.some((p) => t.toLowerCase().includes(p))) continue;
    n++;
    L.push(`### Coincidencia ${n}: "${corto(t, 70)}"`);
    L.push(`camino: ${cadena(el)}`);
    // Tarjeta: el ancestro más chico que ya contiene un precio
    let card: Element | null = el;
    for (let i = 0; card && i < 8 && !/\$\s?\d/.test(card.textContent ?? ""); i++) card = card.parentElement;
    L.push(`HTML de la tarjeta (recortado): ${corto(card?.outerHTML.replace(/\s+style="[^"]*"/g, "").replace(/<svg[\s\S]*?<\/svg>/g, "<svg/>").replace(/\s(?:srcset|src|data-[a-z-]+)="[^"]{40,}"/g, ""), 1400)}`);
  }
  if (n === 0) L.push("(ningún texto visible coincide: los productos pueden venir dentro de un script)");

  // Solo scripts GRANDES (los datos de la lista) y SIN datos de sesión: se borran cookies, ids de usuario y cabeceras.
  L.push("## Datos de la lista dentro de scripts (sin datos de sesión)");
  let k = 0;
  for (const sc of Array.from(doc.querySelectorAll("script"))) {
    const t = sc.textContent ?? "";
    if (t.length < 50000 || k >= 1) continue;
    k++;
    L.push(`- script de ${t.length} caracteres | empieza con: ${corto(limpiar(t.slice(0, 160)), 160)}`);
    // Muchas páginas guardan los datos como texto escapado: se desenvuelve antes de mirar.
    const lit = literalesGrandes(t);
    const dec = lit.length ? lit.join("\n") : t;
    L.push(`- textos largos desenvueltos: ${lit.length} (${lit.map((x) => x.length).slice(0, 5).join(", ")} caracteres)`);
    L.push(`- empieza con (desenvuelto): ${corto(limpiar(dec.slice(0, 200)), 200)}`);
    L.push(`- apariciones: "polycard"=${(dec.match(/"polycard"/g) ?? []).length}, "components"=${(dec.match(/"components"/g) ?? []).length}, "current_price"=${(dec.match(/"current_price"/g) ?? []).length}, "title"=${(dec.match(/"title"/g) ?? []).length}`);
    const m2 = dec.search(/"current_price"/);
    if (m2 >= 0) L.push(`- fragmento alrededor del primer precio: …${corto(limpiar(dec.slice(Math.max(0, m2 - 900), m2 + 500)), 1500)}…`);
    // "Otra opción de compra": ¿está en los datos? ¿con qué forma? (para verificar que el lector la lee)
    const otras = Array.from(dec.matchAll(/otra[s]? opci[oó]n(?:es)? de compra|m[aá]s opciones de compra|mejor precio/gi)).length;
    L.push(`- apariciones de "otra opción de compra" / "más opciones de compra" / "mejor precio": ${otras}`);
    const mo = dec.search(/otra[s]? opci[oó]n(?:es)? de compra|m[aá]s opciones de compra/i);
    if (mo >= 0) L.push(`- fragmento alrededor de la primera: …${corto(limpiar(dec.slice(Math.max(0, mo - 700), mo + 700)), 1400)}…`);
    const usados = Array.from(dec.matchAll(/usado|reacondicionad/gi)).length;
    L.push(`- apariciones de "usado"/"reacondicionado": ${usados}`);
    const mu = dec.search(/usado|reacondicionad/i);
    if (mu >= 0) L.push(`- fragmento alrededor de la primera: …${corto(limpiar(dec.slice(Math.max(0, mu - 400), mu + 250)), 650)}…`);
    const m3 = dec.search(/"polycard"/);
    if (m3 >= 0) L.push(`- fragmento alrededor del primer "polycard": …${corto(limpiar(dec.slice(Math.max(0, m3 - 100), m3 + 700)), 800)}…`);
  }
  if (k === 0) L.push("(no hay scripts grandes con datos)");

  const enPagina = (doc.body.textContent ?? "").match(/otra[s]? opci[oó]n(?:es)? de compra|m[aá]s opciones de compra/gi)?.length ?? 0;
  L.push(`## "Otra opción de compra" escrita en la página visible: ${enPagina} veces`);
  L.push("## Traza del lector genérico");
  trazaGenerico(doc).forEach((x) => L.push("- " + x));
  const precios = Array.from(doc.body.querySelectorAll("*")).filter((e) => e.children.length === 0 && /^\$\s?[\d.]{5,}/.test((e.textContent ?? "").trim()));
  L.push(`## Elementos que son solo un precio: ${precios.length}`);
  const conteo = new Map<string, number>();
  precios.forEach((e) => conteo.set(cadena(e, 3), (conteo.get(cadena(e, 3)) ?? 0) + 1));
  [...conteo].sort((a, b) => b[1] - a[1]).slice(0, 4).forEach(([c, v]) => L.push(`- ${v} veces: ${c}`));
  return L.join("\n");
}
