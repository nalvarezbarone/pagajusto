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

## Precedentes: extensiones que ya funcionan

> **Cambio de regla (16/11/2026, decidido por el dueño):** los hitos 4 en adelante **ya no esperan al abogado**; se programan siguiendo los patrones de estos precedentes. La consulta con un abogado pasa a ser un paso **recomendado antes de publicar en las tiendas (Hito 11)**. **Seguir a los precedentes reduce el riesgo pero NO es una garantía legal**: que otra extensión opere sin problemas no significa que los sitios no puedan reclamarnos a nosotros.

Fuente de todo lo de abajo: resultados de búsqueda web del 16/11/2026, sin abrir el código ni el manifest de cada extensión. Lo que no pude comprobar está como "no verificado". Varias fuentes son notas de terceros, y se indican como tales.

| Extensión | Cómo opera (según lo verificado) | Permisos | Política de privacidad | Afiliados | Tienda | Fuente |
|---|---|---|---|---|---|---|
| **Keepa** (Amazon) | Dibuja gráficos de historial sobre la página de producto de Amazon, con datos de **su propia base** (keepa.com). No consulta otros sitios desde el navegador (por lo verificado) | Listing: acceso a keepa.com y a dominios de Amazon. Versiones viejas citan `webRequest`/`storage`; nuevas, `declarativeNetRequestWithHostAccess` y `cookies` | Link a keepa.com/#!disclaimer. Un investigador (2021) dijo que cubría solo el sitio web, no la extensión; **no verificado si sigue así** | El listing dice que clics a eBay pasan por programa de afiliados | Chrome Web Store | [Listing](https://chromewebstore.google.com/detail/neebplgakaahbhdphmkckjjcegoiijjo), [crítica de Palant, 2021](https://palant.de/2021/08/02/data-exfiltration-in-keepa-price-tracker/) |
| **The Camelizer** (CamelCamelCamel) | Muestra historial de la página de Amazon que se está mirando. **Envía a su servidor la URL de esa página**; no procesa nada en dominios que no sean Amazon ni en páginas sensibles (según su política) | Listing no verificado; terceros indican acceso a dominios de Amazon y `storage` | Sí: dice que no tiene publicidad, analíticas de terceros ni links de afiliado | Dice que **no** tiene links de afiliado | Chrome Web Store (3CG CAMEL LLC); la política nombra a Cosmic Shovel, Inc. | [Política](https://www.camelcamelcamel.com/camelizer/first_run), [Listing](https://chromewebstore.google.com/detail/the-camelizer/ghnomdcacenbmilgjigehppbamfndblo) |
| **Honey** (PayPal) | Prueba cupones en sitios de compra soportados. **Precedente a evitar:** fue cuestionado por reemplazar cookies de afiliados; en marzo de 2025 Google endureció su política de afiliados | Según fallos judiciales y notas de terceros: cookies, `webRequest`, scripting, storage, alarms. **No verificado en el manifest actual** | Sí (joinhoney.com/privacy); críticos dicen que permite recolectar datos sin consentimiento significativo (afirmación de un solo medio) | Sí; polémica, ver arriba | Chrome Web Store (no verifiqué el listing actual) | [9to5Google, 2025](https://9to5google.com/2025/03/11/google-chrome-affiliate-extension-policy-honey/), [Política](https://www.joinhoney.com/data-and-privacy/) |
| **Capital One Shopping** | Monitorea productos que se miran y compran en tiendas para mostrar ahorros y precios que ven otros usuarios | Una nota de terceros de baja calidad dice "leer y cambiar datos en todos los sitios"; **no verificado** | Sí (capitaloneshopping.com/our-terms/privacy-policy); copias contradictorias sobre con quién comparte datos | Sí: el listing dice que comerciantes pagan comisiones y se comparten como Rewards | Chrome Web Store | [Ayuda](https://help.wikibuy.com/hc/en-us/articles/360027943151-Data-collection-privacy-and-permissions), [Listing](https://chromewebstore.google.com/detail/capital-one-shopping-save/nenlahapcbofgnanklpelkaejcehkggg) |
| **MejoresCompras** (AR) | Tiene historial propio de Mercado Libre Argentina y una extensión de Chrome que lo muestra sobre la página de producto (por su propio sitio) | no verificado | no verificado | no verificado | Chrome Web Store (según una nota; no abrí el listing) | [Sitio](https://mejorescompras.com.ar/historial-de-precios) |
| **Historial de Precios** (AR) | Aparece un listing en Chrome Web Store; funcionamiento no verificado | no verificado | no verificado | no verificado | Chrome Web Store | [Listing](https://chrome.google.com/webstore/detail/historial-de-precios/detail/historial-de-precios/fdeopiliemdomncemeibjpmccgmnkfig) |
| **MeliTracker, MercadoInfla** (AR) | Extensiones de historial de precios de Mercado Libre, según una nota de terceros (Priceva); una fuente dice que MeliTrack está enfocado en México | no verificado | no verificado | no verificado | no verificado | [Priceva](https://priceva.com/es/blog/mejores-herramientas-historial-precios-mercado-libre) |
| **Barátometro, Lowpi** | No aparecieron en las búsquedas | no verificado | no verificado | no verificado | no verificado | — |

### Lo que los precedentes **sí** respaldan
- Leer **la página que la persona tiene abierta** (Keepa, Camelizer, Honey, Capital One Shopping).
- Funcionar solo en dominios acotados y publicar política de privacidad.
- Avisar de los afiliados (Camelizer dice que no tiene; Capital One Shopping y Keepa lo declaran).

### Lo que los precedentes **NO** respaldan (diferencia clave para el abogado)
Ninguno de los precedentes verificados **consulta en vivo, desde el navegador de la persona, a varias tiendas y a Mercado Libre** para armar un precio: Keepa y Camelizer usan **su propia base de datos** en su servidor. El corazón de Precio Justo (Hito 5) es distinto. Por eso ese paso sigue siendo el de mayor riesgo y el que más conviene consultar con un abogado.

### Riesgo abierto
- Meta prohíbe por escrito el acceso automatizado (ver arriba): no hay precedente verificado que contradiga eso para Instagram y Marketplace.
- Mercado Libre, Megatone, Cetrogar, Musimundo, MejoresCompras y Lowpi: términos sin leer.
- Revisión de un abogado **antes de publicar en las tiendas (Hito 11)**.

## Hito 5 — Lo que encontré antes de programar las consultas (16/11/2026)

> No son los términos de uso (siguen sin leerse: Mercado Libre dio 403, Frávega dio 403). Son los `robots.txt`, que están pensados para programas que recorren sitios, no para una persona que usa su navegador. Pero son una señal. Las conclusiones legales las da un abogado.

- **Mercado Libre** (`www.mercadolibre.com.ar/robots.txt`): bloquea por completo (`Disallow: /`) a robots de IA, incluidos `ClaudeBot` y `Claude-User`, además de GPTBot, PerplexityBot, Amazonbot. Para el resto (`User-agent: *`) bloquea rutas como `/gz/cart/`, `/perfil/…`, `/recommendations*`, pero **no** menciona los listados de búsqueda. La extensión no es un robot de IA: actúa en el navegador de la persona, con su sesión, cuando toca el botón. Aun así, es un dato a mostrarle al abogado.
- **Mercado Libre, página de búsqueda:** desde mi servidor devolvió una pantalla de **"tráfico sospechoso / verificación de cuenta"** (sistema anti-robots), no resultados. Con la sesión de la persona puede ser distinto: se prueba en el Hito 5.
- **Frávega:** `robots.txt` bloquea `/busca/`, no menciona `/l/`. Mis consultas desde el servidor devuelven 403 (no puedo mirar su estructura).
- **Megatone:** `robots.txt` para `User-agent: *` dice `disallow: /` y **permite solo** `/producto/`, `/listado/`, `/marca/`, `/tienda/`, `/landing/`, `/guias/`, etc. La ruta de búsqueda que declara el sitio (`/search/…`) **no está en la lista de permitidas** y me devolvió 404. Conviene usar las páginas de `/listado/` (categoría) en lugar de la búsqueda.
- **HardGamers:** respondió 200; términos y `robots.txt` sin leer.

**Decisión de diseño (consistente con lo que decidió el dueño):** una sola consulta por fuente, solo al tocar el botón, desde el navegador de la persona; sin recorrer páginas; con caché de 24 h para no repetir.
