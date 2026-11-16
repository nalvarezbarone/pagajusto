// Arma la carpeta "dist/", que es la que se carga en Chrome o Edge.
import { build } from "esbuild";
import { cpSync, mkdirSync, rmSync, copyFileSync } from "node:fs";
import { execSync } from "node:child_process";

let commit = "sin-git";
try { commit = execSync("git rev-parse --short HEAD").toString().trim(); } catch { /* sin git */ }
const VERSION = `${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC · ${commit}`;

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist", { recursive: true });
cpSync("public", "dist", { recursive: true });
copyFileSync("src/panel/panel.html", "dist/panel.html");
copyFileSync("src/panel/panel.css", "dist/panel.css");
copyFileSync("src/flyers/flyers.html", "dist/flyers.html");
copyFileSync("src/flyers/flyers.css", "dist/flyers.css");
copyFileSync("src/titulos/titulos.html", "dist/titulos.html");
copyFileSync("src/titulos/titulos.css", "dist/titulos.css");
copyFileSync("src/buscador/fuentes.html", "dist/fuentes.html");
copyFileSync("src/buscador/fuentes.css", "dist/fuentes.css");
// Lector de texto (OCR) y diccionario de español: todo local, dentro de la extensión.
mkdirSync("dist/ocr", { recursive: true });
copyFileSync("node_modules/tesseract.js/dist/worker.min.js", "dist/ocr/worker.min.js");
for (const f of ["tesseract-core.wasm.js", "tesseract-core-lstm.wasm.js", "tesseract-core-simd.wasm.js", "tesseract-core-simd-lstm.wasm.js"]) {
  copyFileSync("node_modules/tesseract.js-core/" + f, "dist/ocr/" + f);
}
copyFileSync("node_modules/@tesseract.js-data/spa/4.0.0_best_int/spa.traineddata.gz", "dist/ocr/spa.traineddata.gz");
await build({
  entryPoints: { panel: "src/panel/panel.ts", flyers: "src/flyers/flyers.ts", titulos: "src/titulos/titulos.ts", lector: "src/lector/inyectado.ts", fuentes: "src/buscador/fuentes.ts", diagnostico: "src/lector/inyectado-diagnostico.ts" },
  outdir: "dist",
  bundle: true,
  format: "iife",
  target: "chrome110",
  define: { __VERSION__: JSON.stringify(VERSION) },
});
console.log("Listo: carpeta dist/ armada.");
