# Precio Justo

> **Descargar la última versión (ZIP):** https://github.com/nalvarezbarone/pagajusto/archive/refs/heads/claude/determined-babbage-yf1zpn.zip
> Dentro del ZIP, la carpeta **`extension-lista`** es la extensión ya armada: se carga en `chrome://extensions` (Modo de desarrollador → Cargar descomprimida). No hace falta instalar nada.

Extensión de Chrome y Edge (Manifest V3, TypeScript) que muestra un precio de referencia para no pagar de más. Plan: `docs/plan-mvp.md`. Decisiones: `docs/decisiones.md`.

**Traspaso / estado detallado:** ver `docs/traspaso.md`.

**Estado:** Hitos 1, 2 (cerrado: precio de imágenes a mano), 6, 7 y 10 (usados) hechos; 8 y 9 parciales (dólar real y caché, consejos sin fechas cargadas) (el panel usa el cálculo real pero con publicaciones de EJEMPLO; ninguna parte lee todavía sitios reales). Hitos 3, 4 y 5 esperan al dueño.

## Armar y probar
```
npm install
npm run build     # arma la carpeta dist/
npm test          # pruebas automáticas del cálculo
```

## Cargarla en el navegador (modo desarrollador)
**Chrome:** `chrome://extensions` → activar "Modo de desarrollador" (arriba a la derecha) → "Cargar descomprimida" → elegir la carpeta `dist`.
**Edge:** `edge://extensions` → activar "Modo de desarrollador" (barra lateral) → "Cargar extracción" → elegir la carpeta `dist`.
Después, tocá el ícono de rompecabezas y fijá "Precio Justo" para verlo en la barra. Al cambiar el código: `npm run build` y botón "Recargar" en la tarjeta de la extensión.

## Sin instalar nada (carpeta ya armada)
La carpeta **`extension-lista/`** es la extensión ya compilada. Se carga directo en `chrome://extensions` (Modo de desarrollador → Cargar descomprimida). Se actualiza en cada entrega; si instalás Node.js podés armarla vos con `npm run build` (queda en `dist/`).
