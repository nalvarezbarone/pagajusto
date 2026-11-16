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

## Ronda 2 — diagnóstico de Mercado Libre (16/11/2026)

- ML (modo A): HTTP 200 · 795 KB. **Los productos no están como HTML visible** (0 elementos de precio): vienen dentro de un `<script>` de ~527.000 caracteres y el navegador los dibuja después. Marcas en el HTML: `polycard`, `ui-search`. Por eso fallaron todas las capas de "tarjetas".
- Cambio: nuevo lector de **JSON embebido** (busca objetos JSON dentro de los scripts: forma "polycard" `components[title, price.current_price]` y una forma genérica `{title, price}`). **Pendiente de confirmar con la página real.**
- **Incidente de privacidad (corregido):** el diagnóstico copió un trozo de un script de seguimiento de ML que incluía cookies e identificadores de sesión del dueño (id de usuario, `_d2id`, `_fbp`). No son contraseñas. Ahora el diagnóstico solo mira scripts grandes de datos y **borra cookies, ids y cabeceras** antes de copiar (con pruebas automáticas). Se sugirió al dueño, por precaución, cerrar y reiniciar sesión en ML.

## Ronda 3 — diagnósticos de Mercado Libre, Frávega y Megatone (16/11/2026)

**Mercado Libre:** los productos están dentro de un script de ~527 KB como un **texto escapado**: `_n.ctx.s["nr"].q("0:{\"optimizedResponse\":{…")`, con `polycard` (169 veces) y `current_price` (69). Mi lector buscaba JSON suelto y no desenvolvía ese texto. Cambio: `literalesGrandes()` desenvuelve los textos largos antes de buscar productos. Los contadores del diagnóstico también contaban mal por el escapado (mostraba `"components"=0`).

**Frávega:** los productos **sí están en el HTML** (30 elementos de precio, 15 tarjetas). Tarjeta real: `article > a > … <span>Título</span> … <div data-test-id="product-price"><span>$3.327.812 (precio de lista)</span><span data-test-id="discount-tag">34</span></div><span>$2.179.999 (el que se paga)</span> <p>Precio s/imp. nac. $1.972.850</p>`. El lector genérico devolvió 0 por **dos errores míos**: (1) su regla de "precio anterior" miraba todos los ancestros hasta `<body>`, y un contenedor con una clase que contuviera "old"/"holder" invalidaba todos los precios; (2) elegía el precio de lista en vez del que se paga. Cambios: la regla mira solo 4 niveles y palabras completas; se elige el **menor** entre los precios de la tarjeta (sin cuotas ni "sin impuestos"); el título sale de un texto limpio, no de toda la tarjeta. Cubierto con la tarjeta real como prueba automática.

**Megatone:** `/search/ps5-slim/` devuelve **404** ("Página no encontrada"). La ruta de búsqueda no sirve; **pendiente:** que el dueño haga una búsqueda en el sitio y diga a qué URL llega (el modo B mostrará la URL final).

**Megatone — URL de búsqueda real (aportada por el dueño):** `https://www.megatone.net/resultados-busqueda/?q=ps5`. Su `robots.txt` no la lista entre las rutas permitidas para robots (`/producto/`, `/listado/`…), pero es la búsqueda que el propio sitio ofrece a las personas; queda anotado para el abogado. Como probablemente dibuja los productos con JavaScript, la consulta directa reintenta sola en una pestaña en segundo plano si no trae nada.

## Ronda 4 — resultados del dueño con la página visible (16/11/2026)

**Lo que pasó:** el reintento en pestaña abrió pestañas **en segundo plano** y se cerraron con error; cuando el dueño entró a la pestaña (pasó a estar visible) los productos cargaron y **Mercado Libre y Megatone funcionaron**. Conclusión: **una pestaña en segundo plano no dibuja los productos** (el navegador la duerme). Cambio: el plan B abre una **ventana chica visible sin quitar el foco** y espera hasta 18 s a que aparezcan precios.

**Diagnósticos recibidos (con la página dibujada):**
- **Mercado Libre:** 1462 KB; `json-ld`: 48, `tarjetas-ml`: 144, `json-embebido`: **0** (error mío). Forma real de los datos: `…"metadata":{…"url":"www.mercadolibre.com.ar/…"}…"components":[{"type":"title","id":"title","title":{"text":"…"}},…{"type":"price","id":"price_v2","price":{"current_price":{"value":2099999,"currency":"ARS"},"installments":{…}}}]`. La url viene **sin `https://`**. Cambio: lectura por texto (no depende de recorrer el JSON), profundidad máxima 40, y se completa la url.
- **Frávega:** los 15 productos están en el HTML. Tarjeta: `<article><a href><… <span>título</span> … <div data-test-id="product-price"><span>$3.327.812 (lista)</span><span data-test-id="discount-tag">34</span></div><span>$2.179.999 (actual)</span><p>Precio s/imp. nac. $1.972.850</p>`. El lector genérico seguía devolviendo 0 (causa no confirmada); se agregó un lector propio basado en `data-test-id="product-price"` y una **traza** en el diagnóstico para ver por qué el genérico descarta.
- **Megatone** (`/resultados-busqueda/?q=ps5+slim&p=1`, redirige agregando `&p=1`): 15 productos. Diseño real: `<a class="producto"> … <div class="nombre"><h3>título <span>marca</span></h3></div> … <div class="precios"><div class="lista">$3.515.535</div><div class="promocional">$2.199.999</div></div> … <div class="precio-neto">Precio sin Impuestos Nacionales: $1.990.949</div>`. El lector buscaba otro diseño (`h3.Nombre` + `p.Precio`). Cambio: lee `a.producto` y toma el **promocional**.
- Las tres lecturas nuevas tienen **pruebas automáticas con los trozos reales** del diagnóstico.

## Ronda 5 — versión 8a956a2 (16/11/2026) — ✔ las tres fuentes leen productos

| Fuente | Productos | Capa | Observación |
|---|---|---|---|
| Mercado Libre | **47** | `json-embebido` | Directo, con la sesión del dueño (796 KB). La lectura por texto funcionó con datos reales. |
| Frávega | **15** | `tarjetas-fravega` | Directo. El lector genérico sigue sin ver las tarjetas ("SIN ancla… en 9 niveles"): el DOM real tiene más niveles de los previstos; no hace falta mientras exista el lector específico. |
| Megatone | **9** | `tarjetas-megatone` | Necesita la ventana chica (la respuesta directa no trae los productos). El dueño notó que "se abre un pop-up un segundo y se cierra": es lo esperado. El sitio avisa "No hay resultados para 'ps5 slim'. Te mostramos las opciones que coinciden" → entran productos que no son PS5; los descarta el filtro. |

**Pendiente de medir:** tiempo total (criterio 10 s) y resultado del cálculo (precio justo, usados, descartados por motivo).
**Anotado (baja prioridad):** evitar la ventana de Megatone buscando el servicio interno que usa el sitio para traer los datos.
**Bug menor conocido:** la traza del lector genérico cuenta mal "precios en esa tarjeta" (muestra el total de la página).

## Ronda 6 — Xbox Series X (16/11/2026): las tiendas devuelven de todo

- ML (47–48 productos) y Frávega (15) leen bien. Megatone (con su ventana): **56 resultados** para "xbox series", pero el propio sitio avisa *"No hay resultados para 'xbox series'. Te mostramos las opciones que coinciden"* y muestra auriculares, joysticks, videojuegos.
- **Observación del dueño:** las tiendas de electrodomésticos devuelven cualquier cosa que tenga la palabra; además **no venden usados ni reacondicionados**, así que es raro que den resultados en ese caso.
- **Error mío encontrado:** un videojuego como "Forza Horizon 5 - Xbox Series X" se tomaba por una consola. Cambio: si antes del nombre de la consola hay otras palabras (ej. el nombre de un juego), o dice "para/compatible con Xbox…", no es la consola. Cubierto con pruebas (títulos reales de Megatone).
- **Cambio:** si se busca **Usado**, no se consultan las tiendas (solo Mercado Libre): menos consultas y sin sentido consultar donde no hay usados.
- **Pendiente:** ver cómo marca Mercado Libre el estado "Usado" dentro de sus resultados (el diagnóstico ahora trae las apariciones de "usado"). Si no lo marca, hay que usar el filtro de condición en la URL.

## Ronda 7 — versión 46d8a47: cómo marca Mercado Libre el estado (16/11/2026)

- Mercado Libre marca el estado con un **componente propio al final de cada tarjeta**: `{"type":"item_condition","id":"item_condition","item_condition":{"text":"Usado"}}`. Sin ese componente el producto es nuevo. 26 apariciones de "usado/reacondicionado" en la búsqueda de PS5 y 28 en la de Xbox. La URL también delata ("…-excelente-reacondicionado/…").
- **Error mío:** el lector solo miraba los primeros 1.500 caracteres de cada producto y la condición está más lejos (después de precio, promociones y envío), así que los usados se contaban como nuevos. Corregido: se lee `item_condition` de toda la tarjeta; prioridad: tarjeta > título > texto > supuesto de la fuente.
- Frávega (15) y Megatone (9 PS5 / 56 Xbox, con su aviso "No hay resultados para… te mostramos opciones") se mantienen. Frávega devuelve precios con centavos ("$4.862.075,75"): se leen bien.
- Nuevo botón **"Copiar resumen de resultados"** en la página de pruebas: copia tiempo, fuentes, precio justo, precios usados y descartados por motivo, para no depender de capturas.

## Ronda 8 — PRIMER RESUMEN REAL (versión 1077be3, 16/11/2026)

**Producto:** PS5 Slim Standard + Astro Bot + Gran Turismo 7 · Nuevo · modo A.
- ✔ **Tiempo total: 2,5 s** (criterio: 10 s o menos) — ML 48 productos en 2,4 s; Frávega 15 en 2,1 s; Megatone 6 en 1,5 s (con ventana).
- ✘ **SIN NÚMERO: 1 precio comparable de 68** (hacen falta 3). Mediana imposible.

**Descartados (68):** 27 otra edición · 11 paquete no reconocido · 8 "no dice si es digital o con disco" · 7 otro modelo · 5 otro paquete · 4 accesorio · 3 joystick suelto · 3 "título empieza con otro nombre".

**Análisis:** el filtro acierta en la mayoría (stands, hubs, cables, juegos, joysticks sueltos, otras ediciones, otros paquetes). Errores míos encontrados y corregidos (con los títulos reales como pruebas):
1. **"Disco / Física / Lectora" no se entendían como edición con disco** → 8 productos caían en "no dice si es digital o con disco". Ahora sí; "sin lector" = digital.
2. **"1 Control" / "+ dos joystick" dentro del pack** se tomaban por joystick suelto. Ahora el joystick *después* del nombre de la consola, con otras marcas de consola, es parte del pack.
3. **Modelo no indicado ("Consola Ps5 Digital + Juegos…" sin la palabra Slim)** descartaba todo como "otro modelo". Ahora se acepta con un **supuesto declarado** ("no dice el modelo") y, si más de la mitad de los precios usados descansa en él, **la confianza baja un nivel**. *Decisión a confirmar con el dueño: se aparta de la regla estricta del documento ("comparar solo con lo que sí lo es").*
4. Reglas nuevas: packs con 2 joysticks no se comparan con los de 1 (distorsionan el precio); "Astro" solo = Astro Bot; lectoras externas ("lectora disco consola…", "disc drive") son accesorios; "Consola Física…", "Consola Digital…" ya no se descartan por el prefijo.

**Limitación estructural (no es un error):** un paquete tan específico (Standard + Astro Bot + GT7, edición de disco) tiene pocos vendedores. El documento ya advertía que la dispersión de ese caso era grande. 27 de 68 resultados son la edición *Digital* del mismo pack. Para probar el número conviene también el caso "PS5 Slim Digital + Astro Bot + GT7", donde el documento observó coincidencia de precios.

## Ronda 9 — 2º resumen real (versión 8b819f4, 16/11/2026)

Mismo producto (Standard + Astro Bot + GT7, Nuevo). Tiempo **2,6 s** ✔. ML 47 · Frávega 15 · Megatone 6. **2 comparables** ($2.099.999 ML; $2.812.499 Megatone) → todavía sin número.

De los 66 descartados, errores míos:
- `$2.549.056 · "Combo Playstation: Consola Ps5 Slim **Std** Astro Bot Y Gt7"` → **es exactamente el producto buscado**; "Std" (= Standard) no se reconocía. Con él serían 3 comparables.
- "Disk Edition" (con k) no se reconocía como edición con disco; "GOW (Ragnarok)" figuraba como paquete no reconocido.

**Cambios:** `std`/`disk`/`gow ragnarok` reconocidos; **búsqueda amplia**: Mercado Libre y Frávega reciben las palabras del paquete (ej. "ps5 slim astro bot gran turismo") para que el paquete exacto salga entre los primeros resultados (ML solo muestra ~48 de miles); Megatone sigue con la corta (su buscador devuelve resultados sin relación si la búsqueda es larga).
