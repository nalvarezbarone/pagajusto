# Hito 5 — Resultados de la prueba de fuentes

## Ronda 1 (16/11/2026) — producto: PS5 Slim Standard + Astro Bot + GT7, estado Nuevo

| Fuente | Modo A (directo, con la sesión) | Modo B (pestaña en segundo plano) |
|---|---|---|
| Mercado Libre | HTTP 200 · 794 KB · 2,4 s · **0 productos leídos** | 895 KB · 2,5 s · 0 productos |
| Frávega | HTTP 200 · 696 KB · 1,9 s · 0 productos | 678 KB · 7,3 s · 0 productos |
| Megatone | **404** (la ruta `/search/…` no existe) · 0,1 s | HTTP 200 · 87 KB · 9,0 s · 0 productos |
| **Tiempo total** | **2,4 s** | **9,0 s** (al límite de 10 s) |

**Conclusiones (parciales):**
- ✔ **Con la sesión de Mercado Libre iniciada, la consulta directa devuelve la página completa** (desde un servidor veía una pantalla de verificación de 41 KB). La hipótesis del dueño se cumple.
- ✔ **El tiempo cumple el criterio en modo A (2,4 s).** El modo B queda al límite.
- ✘ **El lector no reconoció la estructura de ninguna de las tres páginas** (0 productos). Es un problema del lector, no de acceso.
- ✘ Megatone: la ruta de búsqueda no existe; usar páginas de categoría (`/listado/…`) o una búsqueda que funcione.
- No se pudo evaluar aún la regla "la dispersión de la PS5 baja al controlar fechas": sin productos leídos no hay datos.

**Cambios posteriores:** lector genérico (precio → tarjeta, sin depender de clases), botón "Copiar diagnóstico de esta fuente", espera de render en modo B, y la caché ya no guarda búsquedas fallidas.
