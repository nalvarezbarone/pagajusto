import { CASOS, type CasoEjemplo } from "../datos/ejemplos";
import { confianza, formatoPesos, mediana, semaforo } from "../calculo/calculo";

const ETIQUETA_SEMAFORO = {
  barato: "Barato",
  justo: "Precio justo",
  amarillo: "Algo caro",
  caro: "Caro",
} as const;

const ETIQUETA_CONFIANZA = {
  "muy-confiable": "Muy confiable",
  orientativo: "Orientativo",
  "pocos-datos": "Pocos datos",
} as const;

function dibujar(caso: CasoEjemplo): void {
  const panel = document.getElementById("panel")!;
  const n = caso.preciosComparables.length;
  const nivel = confianza(n);
  const med = mediana(caso.preciosComparables);

  let bloqueNumero: string;
  let bloqueSemaforo: string;

  if (nivel === "pocos-datos" || med === null) {
    // Regla del documento: sin suficientes precios no se inventa un número.
    bloqueNumero = `<p class="sin-numero">No hay suficientes precios comparables para dar un número.</p>`;
    bloqueSemaforo = `<span class="semaforo s-ninguno">Sin semáforo</span>`;
  } else {
    const color = semaforo(caso.precioVisto, med);
    bloqueNumero = `<p class="frase">Pagá justo un precio similar a:</p><p class="numero">${formatoPesos(med)}</p>`;
    bloqueSemaforo = `<span class="semaforo s-${color}">${ETIQUETA_SEMAFORO[color]}</span>`;
  }

  panel.innerHTML = `
    <p class="producto">${caso.producto} · precio visto: ${formatoPesos(caso.precioVisto)}</p>
    ${bloqueNumero}
    ${bloqueSemaforo}
    <p class="detalle">Basado en ${n} ${n === 1 ? "precio" : "precios"}</p>
    <span class="confianza">${ETIQUETA_CONFIANZA[nivel]}</span>
    <div class="consejo">${caso.consejo}</div>
  `;
}

const selector = document.getElementById("caso") as HTMLSelectElement;
for (const c of CASOS) {
  const op = document.createElement("option");
  op.value = c.id;
  op.textContent = c.nombre;
  selector.appendChild(op);
}
selector.addEventListener("change", () => dibujar(CASOS.find((c) => c.id === selector.value)!));
dibujar(CASOS[0]);

document.getElementById("abrir-flyers")!.addEventListener("click", () => {
  void chrome.tabs.create({ url: chrome.runtime.getURL("flyers.html") });
});
document.getElementById("abrir-titulos")!.addEventListener("click", () => {
  void chrome.tabs.create({ url: chrome.runtime.getURL("titulos.html") });
});
