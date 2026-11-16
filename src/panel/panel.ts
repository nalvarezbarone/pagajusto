import { CASOS, DOLAR_EJEMPLO, TITULO_EJEMPLO, publicacionesDeEjemplo, type CasoEjemplo } from "../datos/ejemplos";
import { formatoPesos } from "../calculo/calculo";
import { calcular, type Resultado, type TipoVendedor } from "../calculo/filtro";
import { identificar } from "../identificador/consolas";

const ETIQUETA_SEMAFORO = { barato: "Barato", justo: "Precio justo", amarillo: "Algo caro", caro: "Caro" } as const;
const ETIQUETA_CONFIANZA = { "muy-confiable": "Muy confiable", orientativo: "Orientativo", "pocos-datos": "Pocos datos" } as const;
const ETIQUETA_VENDEDOR: Record<TipoVendedor, string> = {
  "tienda-grande": "Tiendas grandes", "mercado-libre": "Mercado Libre", importador: "Importadores", informal: "Informal (Instagram / Marketplace)",
};

function esc(s: string): string {
  const d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML;
}

function detalle(r: Resultado): string {
  const vendedores = (Object.keys(ETIQUETA_VENDEDOR) as TipoVendedor[])
    .map((v) => {
      const d = r.medianaPorVendedor[v];
      return `<li>${ETIQUETA_VENDEDOR[v]}: ${d ? `${formatoPesos(d.mediana)} (${d.cantidad} ${d.cantidad === 1 ? "precio" : "precios"})` : "sin datos"}</li>`;
    })
    .join("");
  const usadas = r.usadas
    .map((u) => `<li>${formatoPesos(u.precioPesos)} · ${esc(u.publicacion.fuente)}${u.publicacion.esLaVista ? " · <b>la que mirás</b>" : ""}${u.avisos.length ? ` <i>(${esc(u.avisos.join("; "))})</i>` : ""}</li>`)
    .join("");
  const descartadas = r.descartadas
    .map((d) => `<li>${formatoPesos(d.publicacion.precio)} · ${esc(d.publicacion.titulo.slice(0, 40))} → <b>${esc(d.motivo)}</b></li>`)
    .join("");
  return `
    <details class="origen"><summary>¿De dónde sale este número?</summary>
      <p class="chico">Mediana por tipo de vendedor:</p><ul>${vendedores}</ul>
      <p class="chico">Precios usados (${r.usadas.length}):</p><ul>${usadas || "<li>ninguno</li>"}</ul>
      <p class="chico">Precios descartados (${r.descartadas.length}):</p><ul>${descartadas || "<li>ninguno</li>"}</ul>
    </details>`;
}

// Estado de la pantalla
let casoActual: CasoEjemplo = CASOS[0];
let estadoBuscado: "nuevo" | "usado" = "nuevo";
let manual: { valor: number; moneda: "ARS" | "USD" } | null = null;

function dibujar(): void {
  const caso = casoActual;
  const panel = document.getElementById("panel")!;
  const visto = manual ?? { valor: caso.precioVisto, moneda: "ARS" as const };
  const r = calcular(publicacionesDeEjemplo(caso, visto), {
    objetivo: identificar(TITULO_EJEMPLO),
    hoy: "2026-11-16",
    cotizacionDolar: DOLAR_EJEMPLO,
    estadoBuscado,
  });
  const textoVisto = manual
    ? `${manual.moneda === "USD" ? "USD " + manual.valor.toLocaleString("es-AR") + " ≈ " : ""}${formatoPesos(r.precioVisto ?? manual.valor)} (escrito a mano)`
    : formatoPesos(caso.precioVisto);
  const n = r.cantidad;

  let bloqueNumero: string;
  let bloqueSemaforo: string;
  if (r.medianaGeneral === null) {
    // Regla del documento: sin suficientes precios no se inventa un número.
    bloqueNumero = `<p class="sin-numero">No hay suficientes precios comparables para dar un número.</p>`;
    bloqueSemaforo = `<span class="semaforo s-ninguno">Sin semáforo</span>`;
  } else {
    bloqueNumero = `<p class="frase">Pagá justo un precio similar a:</p><p class="numero">${formatoPesos(r.medianaGeneral)}</p>`;
    bloqueSemaforo = r.semaforo
      ? `<span class="semaforo s-${r.semaforo}">${ETIQUETA_SEMAFORO[r.semaforo]}</span>`
      : `<span class="semaforo s-ninguno">Sin semáforo</span>`;
  }

  panel.innerHTML = `
    <p class="producto">Producto de ejemplo · ${estadoBuscado === "usado" ? "USADO" : "NUEVO"} · precio visto: ${textoVisto}</p>
    ${bloqueNumero}
    ${bloqueSemaforo}
    <p class="detalle">Basado en ${n} ${n === 1 ? "precio" : "precios"}</p>
    <span class="confianza">${ETIQUETA_CONFIANZA[r.confianza]}</span>
    ${r.bajoPorFaltaDeGrado ? `<p class="aviso-chico">Bajó la confianza: más de la mitad de los usados no dice en qué estado está.</p>` : ""}
    ${manual?.moneda === "USD" ? `<p class="aviso-chico">Convertido con un dólar de EJEMPLO ($ ${DOLAR_EJEMPLO.toLocaleString("es-AR")}). El dólar oficial real se conecta en el Hito 8.</p>` : ""}
    <div class="consejo">${caso.consejo}</div>
    ${detalle(r)}
  `;
}

const selector = document.getElementById("caso") as HTMLSelectElement;
for (const c of CASOS) {
  const op = document.createElement("option");
  op.value = c.id;
  op.textContent = c.nombre;
  selector.appendChild(op);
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
  manual = null;
  (document.getElementById("manual-valor") as HTMLInputElement).value = "";
  dibujar();
});
dibujar();

document.getElementById("abrir-flyers")!.addEventListener("click", () => {
  void chrome.tabs.create({ url: chrome.runtime.getURL("flyers.html") });
});
document.getElementById("abrir-titulos")!.addEventListener("click", () => {
  void chrome.tabs.create({ url: chrome.runtime.getURL("titulos.html") });
});
