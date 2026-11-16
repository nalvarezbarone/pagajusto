import { createWorker, type Worker } from "tesseract.js";
import { leerPrecios } from "../ocr/precios";
import { formatoPesos } from "../calculo/calculo";

interface Fila {
  nombre: string;
  segundos: number | null;
  texto: string;
  precios: string[];
  porPrivado: boolean;
  veredicto: "ok" | "mal" | null;
  nota: string;
}

const filas: Fila[] = [];
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

let motor: Promise<Worker> | null = null;
let ready = false;
function obtenerMotor(): Promise<Worker> {
  if (!motor) {
    // Todo se carga desde archivos de la propia extensión (Manifest V3 no permite bajar código de internet).
    motor = createWorker("spa", 1, {
      workerPath: chrome.runtime.getURL("ocr/worker.min.js"),
      corePath: chrome.runtime.getURL("ocr/"),
      langPath: chrome.runtime.getURL("ocr/"),
      workerBlobURL: false,
      gzip: true,
      logger: (m) => {
        if (!ready) $("estado-motor").textContent = `Cargando el lector… ${m.status} ${m.progress ? Math.round(m.progress * 100) + "%" : ""}`;
      },
      errorHandler: (e) => {
        $("estado-motor").textContent = "Error del lector: " + String(e);
        console.error(e);
      },
    }).then((w) => {
      ready = true;
      $("estado-motor").textContent = "Lector listo. Podés arrastrar imágenes.";
      return w;
    });
    motor.catch((e) => {
      $("estado-motor").textContent = "No pude cargar el lector de texto: " + String(e);
    });
  }
  return motor;
}

function actualizarResumen(): void {
  $("resumen").hidden = filas.length === 0;
  const bien = filas.filter((f) => f.veredicto === "ok").length;
  const mal = filas.filter((f) => f.veredicto === "mal").length;
  const sinMarcar = filas.length - bien - mal;
  $("cuenta").textContent =
    `Bien: ${bien} · Mal: ${mal} · Sin marcar: ${sinMarcar} · Total: ${filas.length}` +
    (filas.length >= 10 ? (bien >= 7 ? " → ✔ llega a 7 de 10" : " → ✘ no llega a 7 de 10") : " (el criterio es 7 de 10)");
}

function dibujarFila(f: Fila, urlImagen: string): void {
  const div = document.createElement("div");
  div.className = "fila";
  const preciosTxt = f.precios.length
    ? f.precios.join("  ·  ")
    : "No detecté ningún precio";
  div.innerHTML = `
    <img alt="">
    <div>
      <p class="precios"></p>
      <p class="meta"></p>
      <details><summary>Ver todo el texto leído</summary><pre></pre></details>
      <div class="botones">
        <span>¿Leyó bien título, precio y datos?</span>
        <button type="button" class="ok">✔ Bien</button>
        <button type="button" class="mal">✘ Mal</button>
        <input class="nota" placeholder="Nota (opcional): ¿qué falló?">
      </div>
    </div>`;
  (div.querySelector("img") as HTMLImageElement).src = urlImagen;
  div.querySelector(".precios")!.textContent = preciosTxt;
  const meta = div.querySelector(".meta")!;
  meta.textContent = `${f.nombre} · tardó ${f.segundos?.toFixed(1)} s` + (f.porPrivado ? " · " : "");
  if (f.porPrivado) {
    const s = document.createElement("span");
    s.className = "aviso";
    s.textContent = "Dice \"por privado\" / consultar: no hay precio para leer";
    meta.appendChild(s);
  }
  div.querySelector("pre")!.textContent = f.texto || "(sin texto)";
  const ok = div.querySelector(".ok") as HTMLButtonElement;
  const mal = div.querySelector(".mal") as HTMLButtonElement;
  const marcar = (v: "ok" | "mal") => {
    f.veredicto = v;
    ok.classList.toggle("marcado", v === "ok");
    mal.classList.toggle("marcado", v === "mal");
    actualizarResumen();
  };
  ok.addEventListener("click", () => marcar("ok"));
  mal.addEventListener("click", () => marcar("mal"));
  (div.querySelector(".nota") as HTMLInputElement).addEventListener("input", (e) => {
    f.nota = (e.target as HTMLInputElement).value;
  });
  $("lista").prepend(div);
  actualizarResumen();
}

/** Prepara versiones de la imagen: los flyers con fondo de color o letras decoradas suelen leerse mejor así. */
async function variantes(archivo: File): Promise<Blob[]> {
  const bmp = await createImageBitmap(archivo);
  const escala = Math.min(3, Math.max(1, 1800 / bmp.width));
  const w = Math.round(bmp.width * escala);
  const h = Math.round(bmp.height * escala);
  const hacer = async (modo: "gris" | "invertida"): Promise<Blob> => {
    const c = new OffscreenCanvas(w, h);
    const g = c.getContext("2d")!;
    g.drawImage(bmp, 0, 0, w, h);
    const img = g.getImageData(0, 0, w, h);
    const d = img.data;
    // Pasamos a gris y estiramos el contraste (lo más oscuro a negro, lo más claro a blanco).
    let min = 255, max = 0;
    for (let i = 0; i < d.length; i += 4) {
      const v = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      d[i] = v;
      if (v < min) min = v;
      if (v > max) max = v;
    }
    const rango = Math.max(1, max - min);
    for (let i = 0; i < d.length; i += 4) {
      let v = ((d[i] - min) * 255) / rango;
      if (modo === "invertida") v = 255 - v;
      d[i] = d[i + 1] = d[i + 2] = v;
      d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return c.convertToBlob({ type: "image/png" });
  };
  const resultado = [archivo as Blob, await hacer("gris"), await hacer("invertida")];
  bmp.close();
  return resultado;
}

const ETIQUETA_TIPO = { base: "otro número", cuota: "cuota", "otra-opcion": "otra opción de compra", "sin-impuestos": "sin impuestos", tachado: "precio anterior tachado" } as const;

/** Primero el precio base, después los demás con su etiqueta. */
function etiquetar(l: ReturnType<typeof leerPrecios>): string[] {
  const ordenados = [...l.precios].sort((a, b) => Number(b === l.base) - Number(a === l.base));
  return ordenados.map((p) => {
    const monto = p.moneda === "USD" ? `${p.valor} dólares` : p.posibleDolares ? `${p.valor} (¿dólares? monto bajo para pesos)` : formatoPesos(p.valor);
    const etiqueta = p === l.base ? "PRECIO BASE: " : `(${ETIQUETA_TIPO[p.tipo]}) `;
    return etiqueta + monto;
  });
}

async function procesar(archivos: FileList | File[]): Promise<void> {
  // Copiamos la lista ya mismo: si no, al vaciar el selector de archivos se pierde.
  const lista = Array.from(archivos);
  const w = await obtenerMotor();
  for (const archivo of lista) {
    if (!archivo.type.startsWith("image/")) continue;
    const url = URL.createObjectURL(archivo);
    $("estado-motor").textContent = `Leyendo ${archivo.name}…`;
    const t0 = performance.now();
    // Varias pasadas: original, gris con contraste, e invertida. Se juntan los textos y se buscan precios en todos.
    const textos: string[] = [];
    await w.setParameters({ tessedit_pageseg_mode: "11" as never }); // texto suelto (típico de flyers)
    for (const version of await variantes(archivo)) {
      const { data } = await w.recognize(version);
      textos.push(data.text.trim());
    }
    const segundos = (performance.now() - t0) / 1000;
    const textoTotal = textos.map((t, i) => `--- pasada ${i + 1} ---\n${t}`).join("\n\n");
    const lectura = leerPrecios(textos.join("\n\n"));
    const f: Fila = {
      nombre: archivo.name,
      segundos,
      texto: textoTotal,
      precios: etiquetar(lectura),
      porPrivado: lectura.porPrivado,
      veredicto: null,
      nota: "",
    };
    filas.push(f);
    dibujarFila(f, url);
  }
  $("estado-motor").textContent = "Lector listo. Podés arrastrar más imágenes.";
}

const zona = $("zona");
zona.addEventListener("dragover", (e) => { e.preventDefault(); zona.classList.add("sobre"); });
zona.addEventListener("dragleave", () => zona.classList.remove("sobre"));
zona.addEventListener("drop", (e) => {
  e.preventDefault();
  zona.classList.remove("sobre");
  if (e.dataTransfer?.files) void procesar(e.dataTransfer.files);
});
$<HTMLInputElement>("archivos").addEventListener("change", (e) => {
  const input = e.target as HTMLInputElement;
  if (input.files) void procesar(input.files);
  input.value = "";
});
$("copiar").addEventListener("click", async () => {
  const lineas = filas.map((f, i) =>
    [i + 1, f.nombre, f.veredicto ?? "sin marcar", f.segundos?.toFixed(1) + "s", f.precios.join(" | ") || "sin precio", f.porPrivado ? "por privado" : "", f.nota].join("\t"));
  await navigator.clipboard.writeText(["N°\tArchivo\tResultado\tTiempo\tPrecios\tPor privado\tNota", ...lineas].join("\n"));
  $("copiar").textContent = "¡Copiado!";
  setTimeout(() => ($("copiar").textContent = "Copiar resultados"), 1500);
});

void obtenerMotor();
