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
  /** ¿Vende usados? Las tiendas de electrodomésticos no: si se busca "usado" no se las consulta (menos consultas, y no tiene sentido). */
  vendeUsados: boolean;
  /** Esta fuente entiende búsquedas largas (con los juegos del paquete) y ordena por relevancia: ahí aparece primero el paquete exacto. */
  busquedaAmplia?: boolean;
}

const guiones = (q: string) => q.trim().toLowerCase().replace(/\s+/g, "-");
const mas = (q: string) => encodeURIComponent(q.trim());

export const FUENTES: FuenteDef[] = [
  { id: "ml", nombre: "Mercado Libre", origenes: ["https://listado.mercadolibre.com.ar/*", "https://www.mercadolibre.com.ar/*"],
    url: (q) => `https://listado.mercadolibre.com.ar/${guiones(q)}`, vendedor: "mercado-libre", fuente: "mercado-libre", estadoPorDefecto: "nuevo", vendeUsados: true, busquedaAmplia: true },
  { id: "fravega", nombre: "Frávega", origenes: ["https://www.fravega.com/*"],
    url: (q) => `https://www.fravega.com/l/?keyword=${mas(q)}`, vendedor: "tienda-grande", fuente: "tienda", estadoPorDefecto: "nuevo", vendeUsados: false, busquedaAmplia: true },
  { id: "megatone", nombre: "Megatone", origenes: ["https://www.megatone.net/*"],
    url: (q) => `https://www.megatone.net/resultados-busqueda/?q=${mas(q)}`, vendedor: "tienda-grande", fuente: "tienda", estadoPorDefecto: "nuevo", vendeUsados: false },
  { id: "hardgamers", nombre: "HardGamers (secundaria)", origenes: ["https://www.hardgamers.com.ar/*"],
    url: (q) => `https://www.hardgamers.com.ar/search?q=${mas(q)}`, vendedor: "tienda-grande", fuente: "otra", estadoPorDefecto: "nuevo", secundaria: true, vendeUsados: false },
];

/** Nombres de juegos de paquete tal como se escriben en un buscador. */
const JUEGO_EN_BUSCADOR: Record<string, string> = { "astro-bot": "astro bot", "gran-turismo-7": "gran turismo", fortnite: "fortnite", "spider-man": "spiderman", "god-of-war": "god of war", "call-of-duty": "call of duty", "ea-fc": "fc", forza: "forza", minecraft: "minecraft" };

/** Búsqueda larga: familia + modelo + (digital) + juegos del paquete. Pone primero los resultados que coinciden con el paquete buscado. */
export function consultaAmplia(f: Ficha): string {
  const base = consultaDeFicha(f);
  const edicion = f.edicion === "digital" ? "digital" : "";
  const juegos = f.paquete.map((j) => JUEGO_EN_BUSCADOR[j]).filter(Boolean);
  return [base, edicion, ...juegos].filter(Boolean).join(" ");
}

/** Si se busca "usado", las tiendas que solo venden nuevo no se consultan. */
export function fuentesParaEstado(fuentes: FuenteDef[], estado: "nuevo" | "usado"): { consultar: FuenteDef[]; omitidas: FuenteDef[] } {
  if (estado === "nuevo") return { consultar: fuentes, omitidas: [] };
  return { consultar: fuentes.filter((f) => f.vendeUsados), omitidas: fuentes.filter((f) => !f.vendeUsados) };
}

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
  /** true si la consulta directa falló y se reintentó en una ventana en segundo plano. */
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

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Plan B: abre la búsqueda en una ventana chica AL FRENTE (unos segundos), lee el HTML ya dibujado y te devuelve a tu ventana.
 * Una pestaña en segundo plano NO sirve: el navegador la "duerme" y los productos no se dibujan (lo comprobó el dueño el 16/11/2026).
 */
async function htmlPorPestana(url: string): Promise<{ html: string; status: number; urlFinal?: string }> {
  // Se abre AL FRENTE: una ventana tapada por otras no dibuja los productos (el navegador no la renderiza). Al terminar se devuelve el foco.
  const origen = await chrome.windows.getCurrent().catch(() => undefined);
  const ventana = await chrome.windows.create({ url, type: "popup", focused: true, width: 1100, height: 800 });
  const tabId = ventana.tabs?.[0]?.id;
  if (tabId === undefined || ventana.id === undefined) throw new Error("no pude abrir la ventana de consulta");
  try {
    // Espera (hasta 18 s) a que la página dibuje los productos: cuando hay varios precios en pantalla.
    let ultimoError = "";
    for (let t = 0; t < 18000; t += 700) {
      await esperar(700);
      try {
        const [c] = await chrome.scripting.executeScript({ target: { tabId }, func: () => ({ estado: document.readyState, precios: (document.body?.innerText.match(/\$\s?\d/g) ?? []).length }) });
        const r = c?.result as { estado: string; precios: number } | undefined;
        if (r && r.estado !== "loading" && r.precios >= 6) break;
      } catch (e) { ultimoError = String((e as Error).message ?? e); /* la página todavía no deja leerla: se reintenta */ }
    }
    try {
      const [res] = await chrome.scripting.executeScript({ target: { tabId }, func: () => ({ html: document.documentElement.outerHTML, url: location.href }) });
      const r = res?.result as { html: string; url: string } | undefined;
      return { html: String(r?.html ?? ""), status: 200, urlFinal: r?.url };
    } catch (e) {
      throw new Error(`no pude leer la ventana (${String((e as Error).message ?? e)}${ultimoError ? "; antes: " + ultimoError : ""})`);
    }
  } finally {
    void chrome.windows.remove(ventana.id).catch(() => undefined);
    if (origen?.id !== undefined) void chrome.windows.update(origen.id, { focused: true }).catch(() => undefined);
  }
}

/** Consulta una fuente. Si en modo directo no se pudo leer nada, reintenta UNA vez en una pestaña en segundo plano (plan B). */
export async function consultarFuente(f: FuenteDef, consulta: string, modo: Modo): Promise<Medicion> {
  const primero = await consultarUnaVez(f, consulta, modo);
  if (primero.ok || modo !== "fetch" || typeof chrome === "undefined" || !chrome.windows?.create) return primero;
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
export async function consultarTodas(fuentes: FuenteDef[], consulta: string, modo: Modo, amplia?: string): Promise<Medicion[]> {
  return Promise.all(fuentes.map((f) => consultarFuente(f, f.busquedaAmplia && amplia ? amplia : consulta, modo)));
}

// ---------- De productos crudos a publicaciones para el cálculo ----------
export function aPublicaciones(m: Medicion): Publicacion[] {
  return m.items.map((i): Publicacion => {
    const t = identificar(i.titulo);
    const texto = i.texto.toLowerCase();
    // Prioridad: lo que dice la propia tarjeta ("condicion:usado" en Mercado Libre) > lo que dice el título > texto suelto > supuesto de la fuente.
    const cond = texto.match(/condicion:(\S+)/)?.[1];
    const deTarjeta = cond === "usado" ? "usado" : cond?.startsWith("reacondicionad") ? "reacondicionado" : cond === "nuevo" ? "nuevo" : null;
    const estado = deTarjeta ?? t.estado ?? (/\busado\b/.test(texto) ? "usado" : /reacondicionad/.test(texto) ? "reacondicionado" : m.fuente.estadoPorDefecto);
    return {
      titulo: i.titulo, precio: i.precio, moneda: i.moneda, tipoPrecio: "contado",
      fuente: m.fuente.fuente, vendedor: m.fuente.vendedor, hayStock: !i.agotado && !/agotado|sin stock/.test(texto), fecha: null, estado,
      ...(/\botra-opcion\b/.test(texto) ? { otraOpcion: true } : {}),
    };
  });
}
