// Diagnóstico de estructura: sirve para que Claude vea cómo está armada una página (Marketplace, Instagram...) sin tener que abrirla.
// Se ejecuta SOLO si la persona toca el botón. No envía nada a ningún lado: el texto se copia y la persona decide si lo comparte.
// Junta: título, metadatos, encabezados, ventanas (role=dialog), y los textos que parecen precio, con su "camino" de elementos.
import { leerPagina } from "./lector";

function camino(el: Element | null, niveles = 6): string {
  const partes: string[] = [];
  for (let e = el; e && partes.length < niveles; e = e.parentElement) {
    const rol = e.getAttribute("role");
    const aria = e.getAttribute("aria-label");
    partes.push(e.tagName.toLowerCase() + (rol ? `[role=${rol}]` : "") + (aria ? `[aria-label="${aria.slice(0, 30)}"]` : ""));
  }
  return partes.join(" < ");
}
const corto = (t: string | null | undefined, n = 70) => (t ?? "").replace(/\s+/g, " ").trim().slice(0, n);

export function diagnosticar(doc: Document, url: string): string {
  const L: string[] = [];
  const u = new URL(url);
  L.push(`# DIAGNÓSTICO ${u.hostname}${u.pathname.slice(0, 50)} (versión ${typeof __VERSION__ !== "undefined" ? __VERSION__ : "pruebas"})`);
  L.push(`document.title: ${corto(doc.title, 120)}`);
  doc.querySelectorAll('meta[property^="og:"], meta[property^="product:"], meta[name="description"]').forEach((m) =>
    L.push(`meta ${m.getAttribute("property") ?? m.getAttribute("name")}: ${corto(m.getAttribute("content"), 100)}`));
  L.push(`JSON-LD: ${doc.querySelectorAll('script[type="application/ld+json"]').length} bloques`);
  const ventanas = Array.from(doc.querySelectorAll('[role="dialog"]'));
  L.push(`role=dialog: ${ventanas.length} (largos de texto: ${ventanas.map((v) => (v.textContent ?? "").length).join(", ")})`);
  L.push(`role=main: ${doc.querySelectorAll('[role="main"]').length}`);
  L.push(`time[datetime]: ${Array.from(doc.querySelectorAll("time[datetime]")).slice(0, 4).map((t) => t.getAttribute("datetime")).join(", ") || "ninguno"}`);

  L.push("## Encabezados (h1, h2, h3, role=heading)");
  Array.from(doc.querySelectorAll('h1, h2, h3, [role="heading"]')).slice(0, 14).forEach((h) =>
    L.push(`- "${corto(h.textContent)}" ← ${camino(h, 5)}`));

  L.push("## Textos que parecen precio ($ / US$ / USD)");
  const w = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  let n = 0;
  for (let nodo = w.nextNode(); nodo && n < 10; nodo = w.nextNode()) {
    const t = nodo.textContent ?? "";
    if (/(?:U\$S|US\$|USD|\$)\s*\d|\d\s*\$/.test(t) && t.trim().length < 60) { L.push(`- "${corto(t, 50)}" ← ${camino(nodo.parentElement, 6)}`); n++; }
  }

  L.push("## Fragmentos con la palabra Estado / Condición / hace / Publicado");
  n = 0;
  const w2 = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  for (let nodo = w2.nextNode(); nodo && n < 8; nodo = w2.nextNode()) {
    const t = nodo.textContent ?? "";
    if (/^\s*(Estado|Condici\S{1,3}n|Publicad[oa]|hace\s+\d|Hace\s+\d)/.test(t) && t.trim().length < 70) { L.push(`- "${corto(t, 60)}" ← ${camino(nodo.parentElement, 4)}`); n++; }
  }

  const l = leerPagina(doc, url);
  L.push("## Lo que leyó el lector hoy");
  L.push(`título: ${l.titulo ?? "—"} | precio: ${l.precio ? l.precio.valor + " " + l.precio.moneda + " (" + l.precio.origen + ")" : "—"} | estado: ${l.estado?.valor ?? "—"} | fecha: ${l.fecha?.iso ?? "—"}`);
  return L.join("\n");
}
