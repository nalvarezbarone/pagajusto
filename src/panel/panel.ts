import { CASOS, DOLAR_EJEMPLO, TITULO_EJEMPLO, publicacionesDeEjemplo, type CasoEjemplo } from "../datos/ejemplos";
import { diferencia, formatoPesos, posicionEnBarra } from "../calculo/calculo";
import { calcular, type Resultado, type TipoVendedor } from "../calculo/filtro";
import { identificar } from "../identificador/consolas";
import { almacenChrome, crearCache } from "../cache/cache";
import { esViejo, obtenerDolar, type Cotizacion } from "../dolar/dolar";
import type { Lectura } from "../lector/lector";
import { consejoDeEvento, consejosDePrecio, EVENTOS } from "../consejos/calendario";

const cache = crearCache(almacenChrome);
let dolar: Cotizacion | null = null;
const cotizacionUsada = () => dolar?.venta ?? DOLAR_EJEMPLO;

let casoActual: CasoEjemplo = CASOS[0];
let estadoBuscado: "nuevo" | "usado" = "nuevo";
let manual: { valor: number; moneda: "ARS" | "USD" } | null = null;
let hoy = "2026-11-16"; // fecha fija mientras los datos son de ejemplo

const VEREDICTO = {
  barato: { icono: "↓", titulo: "Barato", frase: "Está por debajo del precio justo. ¡Buena oportunidad!" },
  justo: { icono: "✓", titulo: "Precio justo", frase: "Está dentro de lo que se paga normalmente." },
  amarillo: { icono: "!", titulo: "Algo caro", frase: "Está un poco por encima del precio justo." },
  caro: { icono: "▲", titulo: "Caro", frase: "Está bastante por encima del precio justo." },
} as const;
const ETIQUETA_CONFIANZA = { "muy-confiable": ["Muy confiable", 3], orientativo: ["Orientativo", 2], "pocos-datos": ["Pocos datos", 1] } as const;
const ETIQUETA_VENDEDOR: Record<TipoVendedor, string> = {
  "tienda-grande": "Tiendas grandes", "mercado-libre": "Mercado Libre", importador: "Importadores", informal: "Informal (Instagram / Marketplace)",
};

function esc(s: string): string {
  const d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML;
}
const pct = (d: number) => `${Math.abs(Math.round(d * 100))}%`;

function medidor(precioVisto: number, med: number): string {
  const pos = posicionEnBarra(precioVisto, med) * 100;
  return `
    <div class="medidor" aria-label="Dónde está el precio que ves">
      <div class="barra"></div>
      <span class="pildora" style="left:${pos.toFixed(1)}%;transform:translateX(-${pos.toFixed(1)}%)">Vos: ${formatoPesos(precioVisto)}</span>
      <span class="flecha" style="left:${pos.toFixed(1)}%"></span>
      <div class="etiquetas"><span style="left:10%">Barato</span><span style="left:35%">Justo</span><span style="left:60%">Algo caro</span><span style="left:85%">Caro</span></div>
    </div>`;
}

function detalle(r: Resultado): string {
  const vendedores = (Object.keys(ETIQUETA_VENDEDOR) as TipoVendedor[])
    .map((v) => {
      const d = r.medianaPorVendedor[v];
      return `<li>${ETIQUETA_VENDEDOR[v]}: ${d ? `${formatoPesos(d.mediana)} (${d.cantidad} ${d.cantidad === 1 ? "precio" : "precios"})` : "sin datos"}</li>`;
    }).join("");
  const usadas = r.usadas
    .map((u) => `<li>${formatoPesos(u.precioPesos)} · ${esc(u.publicacion.fuente)}${u.publicacion.esLaVista ? " · <b>la que mirás</b>" : ""}${u.avisos.length ? ` <i>(${esc(u.avisos.join("; "))})</i>` : ""}</li>`).join("");
  const descartadas = r.descartadas
    .map((d) => `<li>${formatoPesos(d.publicacion.precio)} · ${esc(d.publicacion.titulo.slice(0, 40))} → <b>${esc(d.motivo)}</b></li>`).join("");
  return `
    <details class="origen"><summary>¿De dónde sale este número?</summary>
      <p class="chico">Mediana por tipo de vendedor</p><ul>${vendedores}</ul>
      <p class="chico">Precios usados (${r.usadas.length})</p><ul>${usadas || "<li>ninguno</li>"}</ul>
      <p class="chico">Precios descartados (${r.descartadas.length})</p><ul>${descartadas || "<li>ninguno</li>"}</ul>
    </details>`;
}

function dibujar(): void {
  const caso = casoActual;
  const visto = manual ?? { valor: caso.precioVisto, moneda: "ARS" as const };
  const r = calcular(publicacionesDeEjemplo(caso, visto), {
    objetivo: identificar(TITULO_EJEMPLO), hoy, cotizacionDolar: cotizacionUsada(), estadoBuscado,
  });
  const n = r.cantidad;
  const consejos = [consejoDeEvento(hoy, EVENTOS), ...consejosDePrecio(r, formatoPesos)].filter((c): c is string => !!c);
  const [etiqueta, puntos] = ETIQUETA_CONFIANZA[r.confianza];
  const textoVisto = manual
    ? `${manual.moneda === "USD" ? "USD " + manual.valor.toLocaleString("es-AR") + " ≈ " : ""}${formatoPesos(r.precioVisto ?? manual.valor)} (escrito a mano)`
    : formatoPesos(caso.precioVisto);

  let cuerpo: string;
  if (r.medianaGeneral === null || r.precioVisto === null) {
    cuerpo = `
      <p class="sin-numero">No hay suficientes precios para darte un número</p>
      <p class="sin-numero-sub">Encontré muy pocos precios comparables. Preferimos no inventar un número que te confunda.</p>`;
  } else {
    const dif = diferencia(r.precioVisto, r.medianaGeneral);
    const v = VEREDICTO[r.semaforo ?? "justo"];
    const cuanto = Math.abs(dif) < 0.005 ? "Es igual al precio justo." : `Estás ${dif > 0 ? "pagando" : "viendo"} un ${pct(dif)} ${dif > 0 ? "más" : "menos"} que el precio justo.`;
    cuerpo = `
      <p class="frase">Pagá un precio justo similar a</p>
      <p class="numero">${formatoPesos(r.medianaGeneral)}</p>
      ${medidor(r.precioVisto, r.medianaGeneral)}
      <div class="veredicto v-${r.semaforo}"><span>${v.icono}</span><div><b>${v.titulo}</b><br>${v.frase} ${cuanto}</div></div>`;
  }

  document.getElementById("panel")!.innerHTML = `
    <div class="tarjeta">
      <p class="producto">${esc(TITULO_EJEMPLO)} · ${estadoBuscado === "usado" ? "Usado" : "Nuevo"} · precio visto: ${textoVisto}</p>
      ${cuerpo}
      <div class="confianza"><span class="puntos">${[1, 2, 3].map((i) => `<span class="punto ${i <= puntos ? "on" : ""}"></span>`).join("")}</span>${etiqueta} · basado en ${n} ${n === 1 ? "precio" : "precios"}</div>
      ${r.bajoPorSupuestos ? `<p class="aviso-chico">Bajó la confianza: más de la mitad de los precios no indica el modelo y se supuso igual.</p>` : ""}
      ${r.bajoPorFaltaDeGrado ? `<p class="aviso-chico">Bajó la confianza: más de la mitad de los usados no dice en qué estado está.</p>` : ""}
      ${manual?.moneda === "USD" ? (dolar ? `<p class="aviso-chico">Convertido con el dólar oficial (venta) de $ ${dolar.venta.toLocaleString("es-AR")}.</p>` : `<p class="aviso-chico">No pude obtener el dólar oficial. Convertido con un dólar de EJEMPLO ($ ${DOLAR_EJEMPLO.toLocaleString("es-AR")}).</p>`) : ""}
    </div>
    <div class="consejo"><b>Consejo</b>${consejos.length ? consejos.map(esc).join("<br>") : "Sin consejos por ahora."}</div>
    ${detalle(r)}`;
}

// --- Controles
const selector = document.getElementById("caso") as HTMLSelectElement;
for (const c of CASOS) {
  const op = document.createElement("option");
  op.value = c.id; op.textContent = c.nombre; selector.appendChild(op);
}
selector.addEventListener("change", () => { casoActual = CASOS.find((c) => c.id === selector.value)!; dibujar(); });
document.querySelectorAll<HTMLInputElement>('input[name="estado"]').forEach((el) =>
  el.addEventListener("change", () => { estadoBuscado = el.value as "nuevo" | "usado"; dibujar(); }));
document.getElementById("manual-usar")!.addEventListener("click", () => {
  const v = Number((document.getElementById("manual-valor") as HTMLInputElement).value);
  if (!(v > 0)) return;
  manual = { valor: v, moneda: (document.getElementById("manual-moneda") as HTMLSelectElement).value as "ARS" | "USD" };
  dibujar();
});
document.getElementById("manual-borrar")!.addEventListener("click", () => {
  manual = null; (document.getElementById("manual-valor") as HTMLInputElement).value = ""; dibujar();
});
(document.getElementById("fecha-prueba") as HTMLInputElement).value = hoy;
(document.getElementById("fecha-prueba") as HTMLInputElement).addEventListener("change", (e) => {
  hoy = (e.target as HTMLInputElement).value || hoy; dibujar();
});
dibujar();

function notaDolar(): void {
  const el = document.getElementById("manual-dolar-nota")!;
  if (!dolar) { el.textContent = "No pude obtener el dólar oficial (se usa uno de EJEMPLO)."; return; }
  const f = dolar.fecha ? new Date(dolar.fecha) : null;
  el.textContent = `Dólar oficial (venta): $ ${dolar.venta.toLocaleString("es-AR")} · ${dolar.fuente}` +
    (f ? ` · actualizado ${f.toLocaleDateString("es-AR")}` : "") + (dolar.deCache ? " · desde caché" : "") +
    (esViejo(dolar.fecha, new Date()) ? " · ⚠ dato viejo" : "");
}
void obtenerDolar({ fetch: (...a) => fetch(...a), cache }).then((c) => { dolar = c; notaDolar(); dibujar(); });
document.getElementById("borrar-cache")!.addEventListener("click", async () => {
  const n = await cache.borrarTodo();
  document.getElementById("cache-msg")!.textContent = `Se borraron ${n} elemento(s).`;
});
document.getElementById("abrir-flyers")!.addEventListener("click", () => { void chrome.tabs.create({ url: chrome.runtime.getURL("flyers.html") }); });
document.getElementById("abrir-titulos")!.addEventListener("click", () => { void chrome.tabs.create({ url: chrome.runtime.getURL("titulos.html") }); });

// ---------- Lector de página (Hito 4) ----------
/** La fecha solo se exige en Instagram. Mercado Libre, Marketplace y las tiendas no muestran fecha de publicación. */
const requiereFecha = (sitio: string) => sitio === "instagram";
/** Marketplace: la fecha solo se exige si la página la mostró (algunas publicaciones no la traen). */
const camposRequeridos = (sitio: string, l?: Lectura): Array<"titulo" | "precio" | "estado" | "fecha"> =>
  requiereFecha(sitio) || (sitio === "marketplace" && !!l?.fecha) ? ["titulo", "precio", "estado", "fecha"] : ["titulo", "precio", "estado"];
type Marca = "ok" | "mal" | null;
interface FilaRegistro { n: number; sitio: string; url: string; lectura: Lectura; marcas: Record<"titulo" | "precio" | "estado" | "fecha", Marca> }
const CLAVE_REGISTRO = "h4:registro"; // prefijo distinto para que "Borrar caché" no lo borre
let registro: FilaRegistro[] = [];

async function cargarRegistro(): Promise<void> {
  registro = ((await chrome.storage.local.get(CLAVE_REGISTRO))[CLAVE_REGISTRO] as FilaRegistro[] | undefined) ?? [];
  dibujarRegistro();
  if (registro.length) dibujarLectura(registro[registro.length - 1]);
}
const guardarRegistro = () => chrome.storage.local.set({ [CLAVE_REGISTRO]: registro });

function textoCampo(l: Lectura, k: "titulo" | "precio" | "estado" | "fecha"): { v: string; sub?: string } | null {
  if (k === "titulo") return l.titulo ? { v: l.titulo } : null;
  if (k === "precio") return l.precio ? { v: `${l.precio.moneda === "USD" ? "USD " : "$ "}${l.precio.valor.toLocaleString("es-AR")}`, sub: `origen: ${l.precio.origen}` } : null;
  if (k === "estado") return l.estado ? { v: l.estado.valor, sub: `origen: ${l.estado.origen}` } : null;
  return l.fecha ? { v: l.fecha.iso.split("-").reverse().join("/") + (l.fecha.aproximada ? " (aprox.)" : ""), sub: `origen: ${l.fecha.origen}` } : null;
}

function dibujarLectura(fila: FilaRegistro): void {
  const l = fila.lectura;
  const nombres = { titulo: "Título", precio: "Precio", estado: "Estado", fecha: "Fecha" } as const;
  const filas = (Object.keys(nombres) as Array<keyof typeof nombres>).map((k) => {
    if (k === "fecha" && !requiereFecha(l.sitio) && !l.fecha) {
      return `<div class="campo"><span class="k">Fecha</span><span class="v">No aplica<small>este sitio no muestra la fecha de publicación</small></span><span></span></div>`;
    }
    const c = textoCampo(l, k);
    const m = fila.marcas[k];
    return `<div class="campo" data-k="${k}"><span class="k">${nombres[k]}</span>
      <span class="v ${c ? "" : "vacio"}">${c ? esc(c.v) + (c.sub ? `<small>${esc(c.sub)}</small>` : "") : "No se leyó"}</span>
      <span class="marcas"><button class="ok ${m === "ok" ? "on" : ""}" data-m="ok" type="button">✔</button> <button class="mal ${m === "mal" ? "on" : ""}" data-m="mal" type="button">✘</button></span></div>`;
  }).join("");
  const GRADO = { "como-nuevo": "Como nuevo", "buen-estado": "Buen estado", "con-detalles": "Con detalles" } as const;
  const extra = [l.grado ? `Grado del usado: ${GRADO[l.grado]}` : "", l.descripcion ? `Descripción: ${l.descripcion}` : "", l.sinStock ? "Detecté: agotado" : "", l.vendida ? "Detecté: vendida" : "", ...l.avisos].filter(Boolean);
  const el = document.getElementById("lectura")!;
  el.innerHTML = `<p class="ayuda"><b>Leí esto</b> (${esc(l.sitio)}) — marcá ✔ si está bien o ✘ si está mal:</p>${filas}${extra.length ? `<p class="avisos-l">${extra.map(esc).join("<br>")}</p>` : ""}`;
  el.querySelectorAll<HTMLButtonElement>(".marcas button").forEach((b) =>
    b.addEventListener("click", () => {
      const k = (b.closest(".campo") as HTMLElement).dataset.k as keyof typeof nombres;
      fila.marcas[k] = b.dataset.m as Marca;
      void guardarRegistro(); dibujarLectura(fila); dibujarRegistro();
    }));
}

function dibujarRegistro(): void {
  const el = document.getElementById("registro")!;
  if (!registro.length) { el.innerHTML = ""; return; }
  const completa = registro.filter((r) => camposRequeridos(r.sitio, r.lectura).every((k) => r.marcas[k] !== null));
  const bien = completa.filter((r) => camposRequeridos(r.sitio, r.lectura).every((k) => r.marcas[k] === "ok")).length;
  el.innerHTML = `<p class="ayuda"><b>Registro:</b> ${registro.length} páginas leídas · ${completa.length} marcadas · <b>${bien} con todos los campos que corresponden bien</b> (criterio: 7 de 10; la fecha cuenta en Instagram y en las publicaciones de Marketplace que la muestran)</p>
    <div class="fila-c"><button id="copiar-registro" type="button">Copiar resultados</button><button id="borrar-registro" type="button">Borrar registro</button></div>`;
  document.getElementById("copiar-registro")!.addEventListener("click", async () => {
    const t = ["N°\tSitio\tURL\tTítulo\tPrecio\tEstado\tFecha\tMarca título\tMarca precio\tMarca estado\tMarca fecha\tAvisos",
      ...registro.map((r) => [r.n, r.sitio, r.url, r.lectura.titulo ?? "", textoCampo(r.lectura, "precio")?.v ?? "", r.lectura.estado?.valor ?? "", r.lectura.fecha?.iso ?? "",
        r.marcas.titulo ?? "", r.marcas.precio ?? "", r.marcas.estado ?? "", r.marcas.fecha ?? "", r.lectura.avisos.join(" | ")].join("\t"))].join("\n");
    await navigator.clipboard.writeText(t);
    document.getElementById("copiar-registro")!.textContent = "¡Copiado!";
  });
  document.getElementById("borrar-registro")!.addEventListener("click", async () => {
    registro = []; await guardarRegistro(); dibujarRegistro(); document.getElementById("lectura")!.innerHTML = "";
  });
}

document.getElementById("leer-pagina")!.addEventListener("click", async () => {
  const el = document.getElementById("lectura")!;
  el.innerHTML = `<p class="ayuda">Leyendo…</p>`;
  try {
    const [pestana] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!pestana?.id || !pestana.url || !/^https?:/.test(pestana.url)) throw new Error("Abrí primero una publicación en una pestaña normal (http o https).");
    // Se inyecta el lector SOLO ahora, en la pestaña activa (permiso activeTab: lo da el clic de la persona).
    await chrome.scripting.executeScript({ target: { tabId: pestana.id }, files: ["lector.js"] });
    const [res] = await chrome.scripting.executeScript({ target: { tabId: pestana.id }, func: () => (window as any).__pjLectura });
    const lectura = res?.result as Lectura | undefined;
    if (!lectura) throw new Error("No pude leer la página.");
    let host = "";
    try { const u = new URL(lectura.url); host = u.hostname + u.pathname.slice(0, 40); } catch { host = lectura.url.slice(0, 60); }
    const fila: FilaRegistro = { n: registro.length + 1, sitio: lectura.sitio, url: host, lectura, marcas: { titulo: null, precio: null, estado: null, fecha: null } };
    registro.push(fila);
    await guardarRegistro(); dibujarLectura(fila); dibujarRegistro();
  } catch (e) {
    el.innerHTML = `<p class="avisos-l">${esc(String((e as Error).message ?? e))}</p>`;
  }
});
void cargarRegistro();

document.getElementById("diagnostico")!.addEventListener("click", async () => {
  const msg = document.getElementById("diag-msg")!;
  try {
    const [pestana] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!pestana?.id || !pestana.url || !/^https?:/.test(pestana.url)) throw new Error("Abrí primero una publicación en una pestaña normal.");
    await chrome.scripting.executeScript({ target: { tabId: pestana.id }, files: ["diagnostico.js"] });
    const [res] = await chrome.scripting.executeScript({ target: { tabId: pestana.id }, func: () => (window as any).__pjDiag });
    await navigator.clipboard.writeText(String(res?.result ?? ""));
    msg.textContent = "Copiado. Pegalo en el chat. Ojo: puede incluir títulos y precios de lo que estás mirando; revisalo antes de compartir.";
  } catch (e) { msg.textContent = String((e as Error).message ?? e); }
});
document.getElementById("abrir-fuentes")!.addEventListener("click", () => { void chrome.tabs.create({ url: chrome.runtime.getURL("fuentes.html") }); });
document.getElementById("version")!.textContent = __VERSION__;
