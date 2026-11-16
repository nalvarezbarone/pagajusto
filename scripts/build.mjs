// Arma la carpeta "dist/", que es la que se carga en Chrome o Edge.
import { build } from "esbuild";
import { cpSync, mkdirSync, rmSync, copyFileSync } from "node:fs";

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist", { recursive: true });
cpSync("public", "dist", { recursive: true });
copyFileSync("src/panel/panel.html", "dist/panel.html");
copyFileSync("src/panel/panel.css", "dist/panel.css");
await build({
  entryPoints: { panel: "src/panel/panel.ts" },
  outdir: "dist",
  bundle: true,
  format: "iife",
  target: "chrome110",
});
console.log("Listo: carpeta dist/ armada.");
