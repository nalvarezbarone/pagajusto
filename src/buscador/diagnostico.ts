// Diagnóstico de una página de resultados: muestra cómo está armada, para poder ajustar el lector sin ver la página.
// Se genera solo cuando la persona toca el botón y se copia; no se envía a ningún lado.
import { extraerTodo } from "./extractores";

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
  L.push(`# DIAGNÓSTICO DE FUENTE`);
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

  L.push("## Dentro de scripts (primeras 2 coincidencias)");
  let k = 0;
  for (const s of Array.from(doc.querySelectorAll("script"))) {
    const t = s.textContent ?? "";
    const m = t.search(/playstation|ps5/i);
    if (m >= 0 && k < 2) { k++; L.push(`- script de ${t.length} caracteres, id=${s.id || "-"}: …${corto(t.slice(Math.max(0, m - 120), m + 260), 380)}…`); }
  }
  if (k === 0) L.push("(ningún script menciona el producto)");

  const precios = Array.from(doc.body.querySelectorAll("*")).filter((e) => e.children.length === 0 && /^\$\s?[\d.]{5,}/.test((e.textContent ?? "").trim()));
  L.push(`## Elementos que son solo un precio: ${precios.length}`);
  const conteo = new Map<string, number>();
  precios.forEach((e) => conteo.set(cadena(e, 3), (conteo.get(cadena(e, 3)) ?? 0) + 1));
  [...conteo].sort((a, b) => b[1] - a[1]).slice(0, 4).forEach(([c, v]) => L.push(`- ${v} veces: ${c}`));
  return L.join("\n");
}
