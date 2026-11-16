# Hito 4 — Resultados de la prueba del lector (ronda 1)

Fecha: 16/11/2026. Hecha por el dueño con 10 publicaciones reales (versión 1 del lector).

| Sitio | Cantidad | Resultado |
|---|---|---|
| Mercado Libre (consolas usadas) | 4 | ✔ 4 de 4 (título, precio y estado "usado") |
| Frávega (consolas nuevas) | 2 | ✔ 2 de 2 |
| HardGamers (comparador) | 1 | ✘ estado no leído (título con sufijo "- Precio $… | HardGamers") |
| Marketplace | 3 | ✘ 0 de 3: título "Notificaciones" y precio "USD 800" iguales en las tres |

**Total: 6 de 10** con todos los campos bien. Criterio: 7 de 10 → **no alcanzado**.
Nota del dueño: Mercado Libre no muestra fecha de publicación (la fecha solo se exige en Instagram y Marketplace).

**Causa en Marketplace (hipótesis de Claude, sin confirmar con la página real):** la publicación se abre en una ventana emergente encima del resto de Facebook; el lector tomaba el primer título y precio de toda la página (el menú de notificaciones y el fondo).

**Cambios de la versión 2 (sin reprobar con páginas reales):** en Marketplace e Instagram se lee solo la ventana de la publicación (`role="dialog"`, si no `role="main"`); se saltan encabezados genéricos; se acepta la palabra "Estado" además de "Condición"; se limpia el título de comparadores; en HardGamers y similares el estado se supone "nuevo" con aviso. Se agregó un botón de **Diagnóstico** para que el dueño copie la estructura real de una página de Marketplace.

## Ronda 2 (Marketplace) — 16/11/2026

- Captura del dueño de una publicación real de Marketplace: título **"Ps5"** (3 letras), precio `$1 000 000` con `$1 200 000` **tachado** al lado, estado **"Usado - Como nuevo"**, descripción "Ps5 slim / Dos joystick…", **sin fecha** ("Publicado en Claypole, BA").
- Segunda publicación: el lector leyó la **fecha 02/11/2026** → algunas publicaciones de Marketplace sí la traen. La fecha se exige solo si aparece.
- El título seguía saliendo "Publicidad" (aparentemente no es un encabezado HTML y la regla anterior exigía 6 letras).
- Cambios: títulos cortos permitidos, respaldo "línea de texto arriba del precio", "Publicidad" nunca es título, precio tachado ignorado, grado del usado leído de "Usado - Como nuevo", descripción capturada para reconocer el modelo.
- **Pendiente:** diagnóstico real de la estructura de Marketplace (el dueño aún no lo pegó).
