import { aPublicaciones, consultaAmplia, consultaDeFicha, consultarTodas, FUENTES, fuentesParaEstado, type Modo } from "./buscador";
import { calcularEscalonado } from "../calculo/filtro";
import { formatoPesos } from "../calculo/calculo";
import { identificar } from "../identificador/consolas";
import { diagnosticarResultados } from "./diagnostico";
import { almacenChrome, crearCache, TTL_RESULTADOS_MS } from "../cache/cache";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const esc = (s: string) => { const d = document.createElement("div"); d.textContent = s; return d.innerHTML; };
const cache = crearCache(almacenChrome);
$("version").textContent = __VERSION__;

// Casillas para elegir qué fuentes consultar
const cont = $("fuentes");
for (const f of FUENTES) {
  const l = document.createElement("label");
  l.innerHTML = `<input type="checkbox" value="${f.id}" ${f.secundaria ? "" : "checked"}> ${esc(f.nombre)}`;
  cont.appendChild(l);
}

$("buscar").addEventListener("click", async () => {
  const estado = $<HTMLSelectElement>("estado").value as "nuevo" | "usado";
  const modo = $<HTMLSelectElement>("modo").value as Modo;
  const marcadas = FUENTES.filter((f) => cont.querySelector<HTMLInputElement>(`input[value="${f.id}"]`)!.checked);
  const { consultar: elegidas, omitidas } = fuentesParaEstado(marcadas, estado);
  const ficha = identificar($<HTMLInputElement>("producto").value);
  const consulta = consultaDeFicha(ficha);
  const amplia = consultaAmplia(ficha);
  if (!ficha.esConsola || !consulta) { $("estado-busqueda").textContent = "No reconocí una consola en ese título."; return; }

  if (!elegidas.length) { $("estado-busqueda").textContent = "Ninguna de las fuentes elegidas vende usados."; return; }
  // Permisos de sitio: se piden ahora, con tu clic (no al instalar).
  const origenes = [...new Set(elegidas.flatMap((f) => f.origenes))];
  $("estado-busqueda").textContent = "Pidiendo permiso…";
  const concedido = await chrome.permissions.request({ origins: origenes });
  if (!concedido) { $("estado-busqueda").textContent = "No diste el permiso: no se consultó nada."; return; }

  $("estado-busqueda").textContent = `Buscando "${amplia}" (en Megatone: "${consulta}")…`;
  const t0 = performance.now();
  const clave = `busqueda3:${modo}:${consulta}|${amplia}:${elegidas.map((f) => f.id).join(",")}`;
  const ignorarCache = $<HTMLInputElement>("ignorar-cache").checked;
  const guardada = ignorarCache ? null : await cache.leer<{ mediciones: Awaited<ReturnType<typeof consultarTodas>> }>(clave, TTL_RESULTADOS_MS);
  const mediciones = guardada?.mediciones ?? (await consultarTodas(elegidas, consulta, modo, amplia));
  // Solo se guardan búsquedas donde TODAS las fuentes respondieron bien (un fallo no se repite durante 24 h).
  if (!guardada && mediciones.every((m) => m.ok)) await cache.guardar(clave, { mediciones: mediciones.map((m) => ({ ...m, html: undefined, fuente: { ...m.fuente, url: undefined } })) as never });
  const total = (performance.now() - t0) / 1000;
  $("estado-busqueda").textContent = (guardada ? "Resultado desde caché (24 h)." : "Listo.") + (omitidas.length ? ` No se consultó ${omitidas.map((f) => f.nombre).join(", ")}: no vende(n) usados.` : "");

  // ---- Resumen de tiempos
  const resumen = $("resumen");
  resumen.hidden = false;
  resumen.innerHTML = `<b>Tiempo total: <span class="${total <= 10 ? "ok" : "mal"}">${total.toFixed(1)} s</span></b> (criterio: 10 s o menos)${guardada ? " · desde caché" : ""}<br>
    ${mediciones.map((m) => `${esc(m.fuente.nombre)}: <span class="${m.ok ? "ok" : "mal"}">${m.ok ? m.items.length + " productos" : "falló"}</span> en ${(m.ms / 1000).toFixed(1)} s`).join(" · ")}`;

  // ---- Detalle por fuente (lo que necesito para depurar)
  $("fuentes-detalle").innerHTML = mediciones.map((m) => `
    <div class="fuente"><b>${esc(m.fuente.nombre)}</b> — <span class="${m.ok ? "ok" : "mal"}">${m.ok ? "leyó " + m.items.length + " productos" : "no se pudo leer"}</span>
      <div class="chico">${esc(m.url)}<br>${m.status !== undefined ? "HTTP " + m.status + " · " : ""}${m.bytes !== undefined ? (m.bytes / 1024).toFixed(0) + " KB · " : ""}${(m.ms / 1000).toFixed(1)} s${m.extraccion?.capa ? " · capa usada: " + esc(m.extraccion.capa) : ""}${m.reintentoEnPestana ? "<br><b>Se reintentó en una ventana chica</b> (la consulta directa no trajo productos)" : ""}${m.urlFinal && m.urlFinal !== m.url ? "<br>URL final: " + esc(m.urlFinal) : ""}${m.motivo ? `<br><span class="mal">Motivo: ${esc(m.motivo)}</span>` : ""}
      ${m.extraccion ? "<br>Productos por capa: " + esc(JSON.stringify(m.extraccion.probadas)) : ""}</div>
      ${m.html ? `<details class="tecnico"><summary class="chico">Diagnóstico técnico (solo si algo falla)</summary><button type="button" class="diag" data-f="${m.fuente.id}">Copiar diagnóstico de esta fuente</button> <span class="chico" id="dm-${m.fuente.id}"></span></details>` : ""}
      ${m.items.length ? `<details><summary>Ver los primeros productos</summary><table>${m.items.slice(0, 8).map((i) => `<tr><td>${esc(i.titulo.slice(0, 80))}</td><td>${i.moneda === "USD" ? "USD " + i.precio : formatoPesos(i.precio)}</td></tr>`).join("")}</table></details>` : ""}
    </div>`).join("");

  document.querySelectorAll<HTMLButtonElement>("button.diag").forEach((b) =>
    b.addEventListener("click", async () => {
      const m = mediciones.find((x) => x.fuente.id === b.dataset.f)!;
      await navigator.clipboard.writeText(diagnosticarResultados(m.html ?? "", consulta, m.url, m.urlFinal));
      document.getElementById("dm-" + m.fuente.id)!.textContent = "Copiado. Pegalo en el chat.";
    }));

  // ---- Cálculo con el pipeline real
  const publicaciones = mediciones.flatMap(aPublicaciones);
  const r = calcularEscalonado(publicaciones, { objetivo: ficha, hoy: new Date().toISOString().slice(0, 10), cotizacionDolar: null, estadoBuscado: estado });
  ultimoResumen = armarResumen($<HTMLInputElement>("producto").value, estado, total, !!guardada, mediciones, r);
  $("copiar-caja").hidden = false;
  const area = $<HTMLTextAreaElement>("resumen-texto");
  area.value = ultimoResumen;
  $("resumen-msg").textContent = "";
  const caja = $("calculo");
  caja.hidden = false;
  const motivos = new Map<string, number>();
  r.descartadas.forEach((d) => motivos.set(d.motivo, (motivos.get(d.motivo) ?? 0) + 1));
  caja.innerHTML = `<b>Resultado del cálculo (${estado})</b><br>
    <p class="chico">Comparación: <b>${esc(r.nivel.nombre)}</b> (${esc(r.nivel.descripcion)}). Intentos: ${r.intentos.map((i) => `${esc(i.nivel.nombre)}: ${i.cantidad}`).join(" · ")}</p>
    ${r.desacuerdoCanales ? `<p class="amarillo"><b>Los canales no coinciden (${Math.round(r.desacuerdoCanales.diferencia * 100)}% de diferencia): no hay un único número.</b><br>Mercado Libre: <b>${formatoPesos(r.desacuerdoCanales.mercadoLibre.mediana)}</b> (${r.desacuerdoCanales.mercadoLibre.cantidad} precios) · Tiendas: <b>${formatoPesos(r.desacuerdoCanales.tiendas.mediana)}</b> (${r.desacuerdoCanales.tiendas.cantidad} precios)</p>` : ""}
    ${r.medianaGeneral ? `Precio justo${r.desacuerdoCanales ? " (mezcla, solo de referencia)" : ""}: <b>${formatoPesos(r.medianaGeneral)}</b>` : `<span class="amarillo">Sin número: hay ${r.cantidad} precios comparables (hacen falta 3 o más)</span>`}
    · basado en ${r.cantidad} precios · confianza: ${r.confianza}
    <details open><summary>Precios usados (${r.usadas.length})</summary><table>${r.usadas.map((u) => `<tr><td>${esc(u.publicacion.titulo.slice(0, 70))}</td><td>${esc(u.publicacion.fuente)}</td><td>${formatoPesos(u.precioPesos)}</td></tr>`).join("")}</table></details>
    <details><summary>Descartados por motivo</summary><table>${[...motivos].sort((a, b) => b[1] - a[1]).map(([mo, n]) => `<tr><td>${n}</td><td>${esc(mo)}</td></tr>`).join("")}</table></details>
    <p class="chico">Dispersión (mínimo–máximo de los usados): ${r.usadas.length ? formatoPesos(Math.min(...r.usadas.map((u) => u.precioPesos))) + " – " + formatoPesos(Math.max(...r.usadas.map((u) => u.precioPesos))) : "—"}</p>`;
});

// ---- Botón: copia un resumen de TODO (tiempo, fuentes, cálculo, usados, descartados) para pegarlo en el chat
let ultimoResumen = "";
function armarResumen(titulo: string, estado: string, total: number, desdeCache: boolean, mediciones: Awaited<ReturnType<typeof consultarTodas>>, r: ReturnType<typeof calcularEscalonado>): string {
  const L: string[] = [];
  L.push(`# RESUMEN DE LA PRUEBA (versión ${__VERSION__})`);
  L.push(`producto: ${titulo} | estado: ${estado} | tiempo total: ${total.toFixed(1)} s${desdeCache ? " (desde caché)" : ""} (criterio 10 s)`);
  mediciones.forEach((m) => L.push(`- ${m.fuente.nombre}: ${m.ok ? m.items.length + " productos" + (m.fuente.id === "ml" ? ` (${m.items.filter((i) => /\botra-opcion\b/.test(i.texto)).length} son "otra opción de compra")` : "") : "FALLÓ (" + (m.motivo ?? "?") + ")"} en ${(m.ms / 1000).toFixed(1)} s${m.reintentoEnPestana ? " [con ventana]" : ""}`));
  L.push(`COMPARACIÓN: nivel ${r.nivel.id} (${r.nivel.nombre}): ${r.nivel.descripcion}. Intentos: ${r.intentos.map((i) => `nivel ${i.nivel.id}=${i.cantidad} precios`).join(", ")}`);
  L.push(r.medianaGeneral ? `PRECIO JUSTO: ${formatoPesos(r.medianaGeneral)} | basado en ${r.cantidad} precios | confianza ${r.confianza}` : `SIN NÚMERO: ${r.cantidad} precios comparables (hacen falta 3)`);
  if (r.desacuerdoCanales) L.push(`CANALES NO COINCIDEN (${Math.round(r.desacuerdoCanales.diferencia * 100)}%): Mercado Libre ${formatoPesos(r.desacuerdoCanales.mercadoLibre.mediana)} (${r.desacuerdoCanales.mercadoLibre.cantidad}) vs. tiendas ${formatoPesos(r.desacuerdoCanales.tiendas.mediana)} (${r.desacuerdoCanales.tiendas.cantidad}) → no hay un único número; confianza máxima: orientativo`);
  const prec = r.usadas.map((u) => u.precioPesos);
  if (prec.length) L.push(`rango usado: ${formatoPesos(Math.min(...prec))} a ${formatoPesos(Math.max(...prec))}`);
  (Object.entries(r.medianaPorVendedor) as Array<[string, { mediana: number; cantidad: number }]>).forEach(([v, d]) => L.push(`mediana ${v}: ${formatoPesos(d.mediana)} (${d.cantidad})`));
  L.push(`## PRECIOS USADOS (${r.usadas.length})`);
  r.usadas.forEach((u) => L.push(`- ${formatoPesos(u.precioPesos)} | ${u.publicacion.fuente}${u.publicacion.otraOpcion ? " (otra opción de compra)" : ""} | ${u.publicacion.titulo.slice(0, 80)}`));
  const porMotivo = new Map<string, string[]>();
  r.descartadas.forEach((d) => porMotivo.set(d.motivo, [...(porMotivo.get(d.motivo) ?? []), `${formatoPesos(d.publicacion.precio)} ${d.publicacion.titulo.slice(0, 110)}${d.detalle ? " [" + d.detalle + "]" : ""}`]));
  L.push(`## DESCARTADOS (${r.descartadas.length})`);
  [...porMotivo].sort((a, b) => b[1].length - a[1].length).forEach(([mo, ej]) => L.push(`- ${ej.length}× ${mo}. Ej: ${ej.slice(0, 4).join(" || ")}`));
  return L.join("\n");
}
$("copiar-resumen").addEventListener("click", async () => {
  await navigator.clipboard.writeText(ultimoResumen);
  $("resumen-msg").textContent = "Copiado. Pegalo en el chat.";
});
