import { CASOS, DOLAR_EJEMPLO, TITULO_EJEMPLO, publicacionesDeEjemplo, type CasoEjemplo } from "../datos/ejemplos";
import { diferencia, formatoPesos, posicionEnBarra } from "../calculo/calculo";
import { calcular, type Resultado, type TipoVendedor } from "../calculo/filtro";
import { identificar } from "../identificador/consolas";
import { almacenChrome, crearCache } from "../cache/cache";
import { esViejo, obtenerDolar, type Cotizacion } from "../dolar/dolar";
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
