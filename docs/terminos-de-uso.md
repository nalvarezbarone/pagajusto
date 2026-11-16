# Hito 0 — Borrador de revisión de términos de uso, marca y dominio

> **IMPORTANTE:** este es un **borrador de trabajo**, no un dictamen legal. Las conclusiones legales las da **un abogado**, no Claude. Las citas se obtuvieron con una herramienta automática de lectura de páginas (que resume el contenido), así que **todas las citas deben ser verificadas por el abogado contra el texto oficial**. Fecha de la consulta: 16/11/2026.

La columna "Semáforo" es solo una **sugerencia preliminar de riesgo** para ordenar la consulta con el abogado. Hasta que el abogado responda, **ningún sitio está habilitado** para los Hitos 4 en adelante.

## Pregunta clave para el abogado

¿Es distinto (legal y contractualmente) **leer la página que la persona ya tiene abierta, solo cuando aprieta el botón**, que **consultar otros sitios en su nombre** (búsquedas en tiendas y Mercado Libre desde la extensión)? ¿Cambia algo que la consulta salga del navegador de la persona, con su propia sesión?

## Resumen por sitio

| Sitio | Qué se pudo verificar | Semáforo preliminar | Estado |
|---|---|---|---|
| Instagram | Los términos propios de Instagram **no se pudieron leer** (la página de ayuda no cargó). Aplican, al menos, los Términos de Meta (ver Facebook) | 🔴 Probable prohibición | Pendiente de verificar |
| Facebook Marketplace | Términos de Meta: prohíben acceder o recolectar datos por medios automatizados sin permiso | 🔴 Probable prohibición | Citado, a verificar |
| Mercado Libre | **No se pudieron leer** los Términos y Condiciones del marketplace (error 403). La declaración de privacidad se menciona como que implementan medidas contra el *scraping* (según una búsqueda, no verificado) | 🟡 Dudoso / sin verificar | Pendiente de verificar |
| Frávega | Cláusula 3.3 sobre uso de contenidos; no menciona bots ni precios | 🟡 Dudoso | Citado parcialmente |
| Megatone | No se encontró el link a los términos (la página llegó cortada) | ⚪ Sin datos | Pendiente |
| Cetrogar | No se encontró el link a los términos | ⚪ Sin datos | Pendiente |
| Musimundo | Sitio en mantenimiento al momento de la consulta | ⚪ Sin datos | Pendiente |
| MejoresCompras | El sitio respondió 503 (no disponible) | ⚪ Sin datos | Pendiente |
| Lowpi | Fuera de la red permitida de esta sesión (no se pudo consultar) | ⚪ Sin datos | Pendiente |

## Detalle por sitio

### Instagram
- Link a revisar: https://help.instagram.com/581066165581870 (Términos de Uso de Instagram). **No se pudo leer el contenido.**
- Afiliados: sin datos.
- Riesgo a preguntar: el documento base ya advierte que Instagram suele traer el precio en una foto o "por privado".

### Facebook Marketplace (Meta)
- Documento: **Términos del Servicio de Meta** (vigentes desde 1/1/2025). Link: https://www.facebook.com/terms.php
- Sección 3.2, "What you can share and do on Meta Products" (citas en inglés, tal como las devolvió la herramienta):
  - "You may not access or collect data from our Products using automated means (without our prior permission)"
  - "You may not do, or attempt to do, anything to circumvent, bypass, or override any technological measures"
  - "you may not sell, license, or purchase any data obtained from us or our services"
- Extensiones de navegador: la herramienta no encontró mención en el texto.
- Pregunta: ¿leer lo que la persona ya ve en pantalla, a pedido, cuenta como "acceder por medios automatizados"?

### Mercado Libre
- Links a revisar: Términos y Condiciones de uso del marketplace (https://www.mercadolibre.com.ar/ayuda/terminos-y-condiciones-de-uso_991, devolvió 403 a la consulta automática); Términos del Programa de Desarrolladores (https://developers.mercadolibre.com.ar/es-ar-terminos-y-condiciones, también 403); declaración de privacidad (https://www.mercadolibre.com.ar/privacidad/declaracion-privacidad/31256, 403).
- Una búsqueda web indicó, **sin poder confirmarlo**, que su declaración de privacidad dice que toman medidas para prevenir el *scraping*.
- Afiliados: el documento base dice "creo que Mercado Libre tiene uno": **sin confirmar**.
- Nota del documento base: la API de búsqueda devuelve error 403 sin token; por eso el plan depende de lo que se lea en el navegador con la sesión de la persona.

### Frávega
- Documento: "Términos y condiciones de uso" (versión 260203), dentro de "Información legal". Link: https://www.fravega.com/e/legales/ (y https://www.fravega.com/e/terminos-condiciones/).
- Cláusula 3.3, "Contenidos del Sitio" (la herramienta la citó así): "Queda prohibida su utilización y/o reproducción sin expresa autorización de Frávega."
- No se encontró mención a bots, automatización ni precios (el texto llegó truncado).
- Pregunta: ¿mostrar un precio calculado a partir de precios públicos es "reproducción de contenidos"?

### Megatone, Cetrogar, Musimundo, MejoresCompras, Lowpi
- Sin términos leídos (ver tabla). Hay que ubicar el link del pie de página de cada sitio y completar esta sección. Lowpi requiere que el dueño habilite ese dominio en la red de la sesión, o que alguien lo revise a mano.

## Políticas de las tiendas de extensiones

**Chrome Web Store** (https://developer.chrome.com/docs/webstore/program-policies/policies). Citas devueltas por la herramienta:
- "If your Product handles any user data, then you must post an accurate and up to date privacy policy."
- "Extensions may only collect, use, or transmit user data that is necessary for the extension's disclosed single purpose"
- "Any affiliate program must be described prominently in the product's Chrome Web Store page"
- "Affiliate links, codes, or cookies must only be included when the extension provides a direct and transparent user benefit"
- "Related user action is required before the inclusion of each affiliate code, link, or cookie."
- "Request access to the narrowest permissions necessary to implement your Product's features or services."

**Microsoft Edge Add-ons:** la página de políticas no se pudo leer (error 503). Pendiente.

## Marca y dominio "Precio Justo"

**No se pudo hacer la búsqueda desde esta sesión** (el sitio de NIC Argentina dio 503 y no hay acceso al buscador de marcas del INPI). Pasos para hacerla a mano:

1. **Dominio:** entrá a https://nic.ar y buscá `preciojusto.com.ar` (y `preciojusto.ar`). Anotá si está libre o quién lo tiene.
2. **Marca:** en el buscador de marcas del INPI (https://portaltramites.inpi.gob.ar), buscá "Precio Justo" (y también "Pagá Justo" y "Paga Justo", por si hay confusión). Anotá clases y titulares.
3. **Tiendas de extensiones:** buscá "Precio Justo" (y "Pagá Justo") en Chrome Web Store y en Edge Add-ons.
4. **Confusión posible:** "Precios Justos" fue un programa oficial de 2023; un abogado debería opinar si el nombre se presta a confusión.
5. **Nombre definitivo:** el dueño decidió que se llama **Precio Justo** (antes "Pagá Justo", provisorio). Ya coincide con el título del documento base.

Resultado a completar por el dueño: _____________________

## Qué falta para cerrar el Hito 0

- [ ] Abogado revisa cada cita contra el texto oficial.
- [ ] Completar Megatone, Cetrogar, Musimundo, MejoresCompras, Lowpi, Mercado Libre, Instagram, Edge Add-ons.
- [ ] Respuesta a la pregunta clave.
- [ ] Lista final de sitios habilitados (verde / dudoso / prohibido).
- [ ] Búsqueda de marca y dominio.
