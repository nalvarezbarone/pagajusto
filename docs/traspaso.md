# Traspaso del proyecto "Precio Justo" (16/11/2026)

Para quien continúe (otro chat o persona). Leer primero: `docs/documento-base.pdf`, `docs/plan-mvp.md`, `docs/decisiones.md`. Los registros de pruebas reales están en `docs/pruebas/`.

## Dónde estamos
Extensión de Chrome/Edge (Manifest V3, TypeScript, esbuild, Vitest). Rama: `claude/determined-babbage-yf1zpn`. PR: https://github.com/nalvarezbarone/pagajusto/pull/1. La carpeta `extension-lista/` es la extensión ya compilada (se carga en `chrome://extensions`; la versión se ve en la tarjeta, formato 0.6.N). ~261 pruebas automáticas (`npm test`).

| Hito | Estado |
|---|---|
| 0 Términos/marca/dominio | Borrador en `docs/terminos-de-uso.md` (con precedentes y robots.txt). **Falta: abogado, búsqueda de marca/dominio (NIC, INPI).** |
| 1 Esqueleto | ✔ Panel moderno con barra de color y flecha (datos de EJEMPLO). |
| 2 Flyers | ✔ cerrado: los flyers NO se leen solos; el precio de imágenes se escribe a mano (Pesos/USD). |
| 3 Prueba con personas | **Sin hacer.** Guía en `docs/hito3-guia.md` (15 min, 3 imágenes listas). Es la prueba más importante pendiente. |
| 4 Lector de página abierta | ✔ ML, Frávega, Marketplace, HardGamers OK; **Instagram sin probar**. |
| 5 Buscador de fuentes | ✔ técnicamente: ML (47), Frávega (15), Megatone (6, con ventana) en ~2,3 s. Primer precio real: PS5 Slim Standard+Astro Bot+GT7 = $2.474.999 (7 precios, orientativo). Ver "Pendientes". |
| 6 Identificador | ✔ `src/identificador/consolas.ts` |
| 7 Filtro y cálculo | ✔ `src/calculo/` |
| 8 Dólar y caché | Parcial: dólar real (dolarapi + bluelytics) y caché listos; falta conectar al panel principal. |
| 9 Consejos | Parcial: Black Friday 27/11/2026 estimado; el resto sin fechas. |
| 10 Usados | ✔ (grados, nuevo/usado/reacondicionado; ML marca `item_condition`). |
| 11 Publicación | Sin hacer: política de privacidad, ficha de tiendas, **consulta con abogado**. |

**Lo que NO está conectado todavía:** el panel principal (el popup) sigue mostrando DATOS DE EJEMPLO. El buscador real y el lector de página funcionan, pero en páginas de prueba aparte ("Prueba de fuentes", "Leer esta página"). Falta unir todo: leer la publicación abierta → buscar → calcular → mostrar en el panel.

## Decisiones tomadas por el dueño
Nombre **Precio Justo**; frase "Pagá un precio justo similar a"; dólar: dolarapi.com (con respaldo bluelytics), valor de venta; fechas de eventos por historial, marcadas "estimada"; flyers a mano; el dueño relajó la "puerta legal" (la revisión del abogado pasó a ser previa a publicar, no previa a programar) y autorizó consultar fuentes con su sesión de Mercado Libre.

## Supuestos míos a confirmar con el dueño (están en `docs/decisiones.md`)
- **"Modelo no indicado" se acepta con supuesto declarado** (baja la confianza un nivel si pasa en más de la mitad). Se aparta de la regla estricta del documento.
- Publicaciones de Instagram/Marketplace sin fecha entran con aviso.
- PS5 "Standard" = con lector de discos; "Std" = Standard.
- Grado "Aceptable" de Marketplace = "buen estado".

## Cómo trabajar (lecciones aprendidas)
- Cada vez que algo falla con una página real, el **diagnóstico** de la propia extensión (botón en "Prueba de fuentes") dice cómo está armada. Está en `src/buscador/diagnostico.ts` y **borra cookies/ids de sesión** antes de copiar (hubo un incidente de privacidad, corregido).
- El resumen que arma la página de pruebas ("Esto es lo que tenés que pasarme") incluye ahora el **detalle** de por qué se descarta cada producto.
- Siempre confirmar la versión de la tarjeta en `chrome://extensions` antes de probar (hubo varias rondas con versión vieja).
- Las pruebas con datos reales de sitios están en `pruebas/*.test.ts` (títulos y HTML copiados de diagnósticos del dueño).

## Pendientes y problemas conocidos
1. **Hito 3** (mostrar a 5 personas). Si a menos de la mitad le cambia la decisión, frenar y replantear.
2. **Abogado** antes de publicar (Meta prohíbe acceso automatizado; `robots.txt` de ML bloquea robots de IA y el de Megatone solo permite `/producto/` y `/listado/`). Marca y dominio.
3. **Filtro**: el último resumen mostró títulos buenos descartados por motivos que no se ven (paquete "no reconocido"). Con el último cambio el resumen ya muestra el motivo exacto: revisar con el siguiente resumen y corregir.
3a. **Comparación por escalones implementada (v0.6.50)**: ver `docs/decisiones.md` ("englobar las consolas"). Falta mostrar el nivel usado en el panel principal y **probarlo con datos reales** (la página de pruebas ya muestra el nivel y los intentos).
3b. **El "precio justo" salió CARO ($2.474.999) frente a lo que muestra Mercado Libre** (tienda oficial $2.099.999; "otra opción de compra" $1.797.999; "15% OFF en 1 cuota"). Causas: (a) mezcla de canales (ML mediana $2.099.999 vs. 2 tiendas $2.643.749); (b) **el lector ignoraba las "otras opciones de compra"** (las ofertas más baratas) → corregido en la versión 0.6.47 **suponiendo** que la segunda oferta usa la misma clave `current_price` en los datos de ML (**sin verificar con la página real**: confirmar con un diagnóstico); (c) muestra chica. Evaluar mostrar el número por canal (ML / tiendas) como principal, o ponderar.
4. **Dispersión alta** del precio (1,6 M a 2,8 M para el mismo paquete): es real, no por datos viejos; las listas no traen fecha. Mostrar siempre el desglose por tipo de vendedor.
5. Unir lector + buscador + cálculo en el panel principal (Hito 8 completo).
6. Megatone abre una ventana chica 1–2 s (su página dibuja los productos con JavaScript). Idea: buscar el servicio interno que usa el sitio.
7. Instagram sin probar; Cetrogar, Musimundo, MejoresCompras, Lowpi sin integrar ni revisar términos.
8. Extensión para Edge: se carga igual (mismo código), sin probar en Edge.

## Prompt sugerido para el chat nuevo
> Sos el desarrollador de "Precio Justo", extensión de Chrome y Edge para Argentina. Soy nuevo en programación: explicame todo simple, en español rioplatense, paso a paso. Leé `docs/traspaso.md`, `docs/decisiones.md`, `docs/plan-mvp.md` y `docs/pruebas/` en la rama `claude/determined-babbage-yf1zpn` de `nalvarezbarone/pagajusto`. Trabajá en esa rama, commit y push al terminar cada paso. Seguí desde "Pendientes y problemas conocidos"; empezá por lo que yo elija.
