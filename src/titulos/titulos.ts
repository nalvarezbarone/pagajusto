import { identificar, mismoProducto } from "../identificador/consolas";

const entrada = document.getElementById("entrada") as HTMLTextAreaElement;
const referencia = document.getElementById("referencia") as HTMLInputElement;
const salida = document.getElementById("salida")!;

function celda(texto: string, clase = ""): string {
  const td = document.createElement("td");
  td.textContent = texto;
  if (clase) td.className = clase;
  return td.outerHTML;
}

function dibujar(): void {
  const titulos = entrada.value.split("\n").map((l) => l.trim()).filter(Boolean);
  const ref = referencia.value.trim() ? identificar(referencia.value) : null;
  const filas = titulos.map((t) => {
    const f = identificar(t);
    let comp = "";
    if (ref) {
      const r = mismoProducto(ref, f);
      comp = celda(r.igual ? "✔ mismo producto" : "✘ " + r.motivo, r.igual ? "si" : "no");
    }
    return `<tr>${celda(t)}${
      f.esConsola
        ? celda("Consola", "si") + celda(f.familia ?? "") + celda(f.modelo ?? "—") + celda(f.edicion ?? "—") + celda(f.capacidad ?? "—") +
          celda(f.paquete.join(" + ") || "—") + celda(f.paqueteNoReconocido ? "⚠ paquete no reconocido" : "", "aviso") + celda(f.estado ?? "—")
        : celda("Excluido: " + f.excluidoPor, "no") + celda("") + celda("") + celda("") + celda("") + celda("") + celda("") + celda("")
    }${comp}</tr>`;
  });
  salida.innerHTML = titulos.length
    ? `<table><tr><th>Título</th><th>¿Qué es?</th><th>Familia</th><th>Modelo</th><th>Edición</th><th>Capacidad</th><th>Paquete</th><th>Aviso</th><th>Estado</th>${ref ? "<th>Vs. referencia</th>" : ""}</tr>${filas.join("")}</table>`
    : "";
}
entrada.addEventListener("input", dibujar);
referencia.addEventListener("input", dibujar);
