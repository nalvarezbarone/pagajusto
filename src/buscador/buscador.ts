// Buscador: consulta cada fuente UNA vez, desde el navegador de la persona, solo cuando ella lo pide.
import { identificar, type Ficha } from "../identificador/consolas";
import type { Publicacion, TipoVendedor, Fuente } from "../calculo/filtro";
import { detectarBloqueo, extraerTodo, type ItemCrudo, type ResultadoExtraccion } from "./extractores";

export type Modo = "fetch" | "pestana";

export interface FuenteDef {
  id: string;
  nombre: string;
  /** Permisos de sitio que hay que pedir (se piden al tocar el botón, no al instalar). */
  origenes: string[];
  url: (consulta: string) => string;
  vendedor: TipoVendedor;
  fuente: Fuente;
  /** Estado que se supone si la tarjeta no dice nada. */
  estadoPorDefecto: "nuevo" | null;
  secundaria?: boolean;
}

const guiones = (q: string) => q.trim().toLowerCase().replace(/\s+/g, "-");
const mas = (q: string) => encodeURIComponent(q.trim());

export const FUENTES: FuenteDef[] = [
  { id: "ml", nombre: "Mercado Libre", origenes: ["https://listado.mercadolibre.com.ar/*", "https://www.mercadolibre.com.ar/*"],
    url: (q) => `https://listado.mercadolibre.com.ar/${guiones(q)}`, vendedor: "mercado-libre", fuente: "mercado-libre", estadoPorDefecto: "nuevo" },
  { id: "fravega", nombre: "Frávega", origenes: ["https://www.fravega.com/*"],
    url: (q) => `https://www.fravega.com/l/?keyword=${mas(q)}`, vendedor: "tienda-grande", fuente: "tienda", estadoPorDefecto: "nuevo" },
  { id: "megatone", nombre: "Megatone", origenes: ["https://www.megatone.net/*"],
    url: (q) => `https://www.megatone.net/resultados-busqueda/?q=${mas(q)}`, vendedor: "tienda-grande", fuente: "tienda", estadoPorDefecto: "nuevo" },
  { id: "hardgamers", nombre: "HardGamers (secundaria)", origenes: ["https://www.hardgamers.com.ar/*"],
    url: (q) => `https://www.hardgamers.com.ar/search?q=${mas(q)}`, vendedor: "tienda-grande", fuente: "otra", estadoPorDefecto: "nuevo", secundaria: true },
];

/** Palabras de búsqueda a partir de la ficha. Se busca amplio (familia + modelo) y se filtra después con el identificador. */
export function consultaDeFicha(f: Ficha): string {
  const base = f.familia === "ps5" ? "ps5" : f.familia === "xbox-series" ? "xbox series" : f.familia === "switch2" ? "nintendo switch 2" : f.familia === "switch" ? "nintendo switch" : "";
  const modelo = f.modelo && !["standard", "original"].includes(f.modelo) ? f.modelo : "";
  return [base, modelo].filter(Boolean).join(" ");
}

export interface Medicion {
  fuente: FuenteDef;
  ok: boolean;
  motivo?: string;
  ms: number;
  status?: number;
  bytes?: number;
  url: string;
  extraccion?: ResultadoExtraccion;
  items: ItemCrudo[];
  /** true si la consulta directa falló y se reintentó en una pestaña en segundo plano. */
  reintentoEnPestana?: boolean;
  /** URL final tras redirecciones (modo pestaña). */
  urlFinal?: string;
  /** HTML recibido: solo en memoria, para el diagnóstico (no se guarda en la caché). */
  html?: string;
}

// ---------- Descarga de HTML ----------
async function htmlPorFetch(url: string): Promise<{ html: string; status: number; urlFinal?: string }> {
  const r = await fetch(url, { credentials: "include", redirect: "follow" });
  return { html: await r.text(), status: r.status, urlFinal: r.url };
}

/** Plan B: abre la búsqueda en una pestaña en segundo plano (como si la persona la visitara) y lee el HTML ya renderizado. */
async function htmlPorPestana(url: string): Promise<{ html: string; status: number; urlFinal?: string }> {
  const pestana = await chrome.tabs.create({ url, active: false });
  try {
    await new Promise<void>((resolver, rechazar) => {
      const limite = setTimeout(() => { chrome.tabs.onUpdated.removeListener(oyente); rechazar(new Error("la pestaña tardó más de 20 segundos")); }, 20000);
      const oyente = (id: number, info: chrome.tabs.TabChangeInfo) => {
        if (id === pestana.id && info.status === "complete") { clearTimeout(limite); chrome.tabs.onUpdated.removeListener(oyente); resolver(); }
      };
      chrome.tabs.onUpdated.addListener(oyente);
    });
    // Espera (hasta 5 s) a que la página dibuje los productos: cuando aparecen varios precios en pantalla.
    for (let i = 0; i < 5; i++) {
      await new Promise((r) => setTimeout(r, 1000));
      const [c] = await chrome.scripting.executeScript({ target: { tabId: pestana.id! }, func: () => (document.body?.innerText.match(/\$\s?\d/g) ?? []).length });
      if (Number(c?.result ?? 0) >= 6) break;
    }
    const [res] = await chrome.scripting.executeScript({ target: { tabId: pestana.id! }, func: () => ({ html: document.documentElement.outerHTML, url: location.href }) });
    const r = res?.result as { html: string; url: string } | undefined;
    return { html: String(r?.html ?? ""), status: 200, urlFinal: r?.url };
  } finally {
    if (pestana.id) void chrome.tabs.remove(pestana.id);
  }
}

/** Consulta una fuente. Si en modo directo no se pudo leer nada, reintenta UNA vez en una pestaña en segundo plano (plan B). */
export async function consultarFuente(f: FuenteDef, consulta: string, modo: Modo): Promise<Medicion> {
  const primero = await consultarUnaVez(f, consulta, modo);
  if (primero.ok || modo !== "fetch" || typeof chrome === "undefined" || !chrome.tabs?.create) return primero;
  const reintento = await consultarUnaVez(f, consulta, "pestana");
  return {
    ...reintento,
    ms: primero.ms + reintento.ms,
    motivo: reintento.ok ? undefined : `${reintento.motivo ?? "sin productos"} (directo: ${primero.motivo ?? "sin productos"})`,
    reintentoEnPestana: true,
  };
}

async function consultarUnaVez(f: FuenteDef, consulta: string, modo: Modo): Promise<Medicion> {
  const url = f.url(consulta);
  const t0 = performance.now();
  try {
    const { html, status, urlFinal } = modo === "fetch" ? await htmlPorFetch(url) : await htmlPorPestana(url);
    const ms = performance.now() - t0;
    const bloqueo = detectarBloqueo(html, status);
    if (bloqueo) return { fuente: f, ok: false, motivo: bloqueo, ms, status, bytes: html.length, url, urlFinal, html, items: [] };
    const doc = new DOMParser().parseFromString(html, "text/html");
    const extraccion = extraerTodo(doc, url);
    return { fuente: f, ok: extraccion.items.length > 0, motivo: extraccion.items.length ? undefined : status >= 400 ? `respondió ${status}` : "la página no trajo productos que pueda leer", ms, status, bytes: html.length, url, urlFinal, html, extraccion, items: extraccion.items };
  } catch (e) {
    return { fuente: f, ok: false, motivo: String((e as Error).message ?? e), ms: performance.now() - t0, url, items: [] };
  }
}

/** Una consulta por fuente, todas a la vez (así el tiempo total es el de la más lenta). */
export async function consultarTodas(fuentes: FuenteDef[], consulta: string, modo: Modo): Promise<Medicion[]> {
  return Promise.all(fuentes.map((f) => consultarFuente(f, consulta, modo)));
}

// ---------- De productos crudos a publicaciones para el cálculo ----------
export function aPublicaciones(m: Medicion): Publicacion[] {
  return m.items.map((i): Publicacion => {
    const t = identificar(i.titulo);
    const texto = i.texto.toLowerCase();
    const estado = t.estado ?? (/\busado\b/.test(texto) ? "usado" : /reacondicionad/.test(texto) ? "reacondicionado" : m.fuente.estadoPorDefecto);
    return {
      titulo: i.titulo, precio: i.precio, moneda: i.moneda, tipoPrecio: "contado",
      fuente: m.fuente.fuente, vendedor: m.fuente.vendedor, hayStock: !i.agotado && !/agotado|sin stock/.test(texto), fecha: null, estado,
    };
  });
}
