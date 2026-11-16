# Registro de decisiones

Base: `docs/documento-base.pdf` y `docs/plan-mvp.md` (plan aprobado el 16/11/2026).

## Tomadas por el dueño del proyecto

- Nombre: **"Precio Justo"** (decidido por el dueño el 16/11/2026, reemplaza al provisorio "Pagá Justo"). Resultado en el panel: **"Pagá un precio justo similar a: $X"** (frase decidida por el dueño el 16/11/2026).
- Dólar: se convierte con la cotización del dólar oficial del momento de uso.
- Precio de contado: la transferencia puede contar; el efectivo no. Se ignora el precio sin impuestos nacionales.
- Semáforo (a calibrar): verde hasta +5% sobre la mediana; "barato" si está más de 10% por debajo; amarillo entre +5% y +15%; rojo por encima de +15%.
- Usados: opción "nuevo" / "usado"; el número usa solo precios de ese estado.
- Flyers de Instagram: entran al MVP solo si la prueba con flyers reales sale bien y no es compleja.
- **Hito 2 CERRADO (16/11/2026, el dueño decidió):** los flyers **no se leen automáticamente** (la prueba no llegó a 7 de 10; falló sobre todo con letras decoradas). Cuando el precio está en una imagen, el panel pide **escribirlo a mano, eligiendo Pesos o Dólares**. Se puede reintentar la lectura automática más adelante. Registro de la prueba en `docs/pruebas/hito2-flyers.md`.
- Todo corre en el navegador si es factible.
- Términos de uso: pocas consultas por clic, solo a pedido.
- **Cambio de regla (16/11/2026, el dueño lo decidió):** la revisión del abogado **ya no frena** la programación de los hitos 4 en adelante. Se avanza siguiendo los patrones de extensiones existentes (abajo). La consulta con un abogado es un paso **recomendado antes de publicar en las tiendas (Hito 11)**. Esto reduce el riesgo pero **no es una garantía legal**. Queda como riesgo abierto: Instagram y Marketplace (los términos de Meta prohíben acceso automatizado) y la consulta en vivo a varias tiendas y Mercado Libre, que ningún precedente verificado hace.
- Fuera del MVP: cuentas, pagos, alertas, app de celular, aportes de usuarios.

## Abiertas (supuesto vigente mientras no se decidan)

| Decisión | Supuesto vigente |
|---|---|
| Categoría inicial | Consolas |
| Fuente del dólar oficial | Minorista vendedor Banco Nación, desde una fuente pública con respaldo (a verificar en Hito 8) |
| Precio de lista vs. transferencia | Transferencia si está disponible para cualquiera; si no, lista. Se registra cuál se usó |
| Umbrales de confianza | 8+ muy confiable, 3 a 7 orientativo, menos de 3 pocos datos; usados bajan un nivel si más de la mitad no tiene grado |
| Marca y dominio | Nombre "Precio Justo"; búsqueda en NIC Argentina e INPI en Hito 0, resuelto antes de publicar |
| Abogado | Ya no frena el desarrollo; recomendado antes de publicar (Hito 11) |

## Patrones de lectura adoptados (y de qué precedente vienen)

Detalle y fuentes en `docs/terminos-de-uso.md`, sección "Precedentes".

| Patrón | Precedente |
|---|---|
| Leer la página que la persona tiene abierta, solo cuando aprieta el botón (no corre solo en todas las páginas) | Keepa, The Camelizer |
| Permisos mínimos: `activeTab` y acceso solo a los dominios que se necesitan, nada "por las dudas" | Política de Chrome Web Store ("narrowest permissions"); Keepa lo declara en su listing |
| Pocas consultas por clic y solo a pedido de la persona | Regla propia del dueño (ningún precedente verificado consulta otros sitios en vivo) |
| Política de privacidad publicada, que cubra la extensión y diga qué datos salen del navegador | Camelizer (la publica y dice qué envía); Keepa como contraejemplo (crítica 2021) |
| Aviso claro de afiliados, descripción en la ficha de la tienda, y nunca reemplazar cookies de afiliado sin acción de la persona; el cálculo del precio queda separado de las comisiones | Capital One Shopping y Keepa (lo declaran); Honey como **ejemplo a evitar** |
| No mandar nada a servidores propios en el MVP: todo en el navegador | Decisión del dueño; Camelizer envía la URL a su servidor, nosotros no |

## Supuestos que tomó Claude mientras el dueño dormía (16/11/2026) — a revisar

- **Orden de hitos:** se adelantaron el Hito 6 (identificador) y el Hito 7 (filtro y cálculo) porque son lógica pura, no leen ningún sitio y se prueban de forma automática. El Hito 3 (prueba con personas) y la parte de decisión del Hito 2 dependen del dueño. Los Hitos 4 y 5 requieren probar con páginas reales y quedan para cuando el dueño esté.
- **Publicaciones de Instagram y Marketplace sin fecha legible:** entran al cálculo con un aviso ("sin fecha"), en vez de descartarse. Motivo: la fecha casi nunca se puede leer; si se descartaran, el grupo "informal" quedaría vacío. A revisar tras el Hito 4.
- **PS5 "Standard" = con lector de discos** (suposición; el documento no lo define). Si un título no dice si es digital o con disco y se busca una edición concreta, se descarta con el motivo "no dice si es digital o con disco".
- **Precio base en flyers (Hito 2):** el lector distingue "cuota", "otra opción de compra" y "sin impuestos" y no los usa como precio base. Un "$" con monto menor a $10.000 se marca como "¿dólares?" (en los flyers de ejemplo del dueño, como 559$, el monto es en dólares).
- **Un precio del mismo valor repetido en el mismo flyer** se cuenta una sola vez.
- **Riesgo confirmado del Hito 2:** el OCR puede leer mal letras decoradas (en una prueba sintética leyó 655$ como 6055$). Los flyers con tipografía decorada son el punto débil.

## Hito 10 (usados) — supuestos de Claude, a revisar

- El panel tiene el selector **Nuevo / Usado**; el número usa solo precios de ese estado. **Reacondicionado** queda siempre aparte (no entra ni en nuevo ni en usado).
- Grados de un usado: **como nuevo**, **buen estado**, **con detalles** (se excluye del cálculo: fallas, reparaciones, rayones, golpes) y **sin dato**. El grado se saca del título con palabras clave; es una primera versión y hay que ajustarla con títulos reales.
- Si la publicación **no dice si es nuevo o usado** (ni en el dato ni en el título), se **descarta** con ese motivo. Motivo: en Instagram y Marketplace casi nunca está explícito y mezclarlo distorsiona el número. Las tiendas grandes se marcarán como "nuevo" por defecto cuando se programe la lectura (Hito 4).
- **Confianza de usados:** si más de la mitad de los precios usados no tiene grado, la confianza baja un nivel (muy confiable → orientativo; orientativo → pocos datos, y en ese caso no se muestra número).
- Todavía **no se probó con publicaciones reales**: los datos del panel son de ejemplo.
- Carga manual del precio: cuando es en dólares se convierte con un dólar de EJEMPLO ($1.000) hasta que se conecte el dólar oficial real (Hito 8).

## Hitos 8 y 9 (parciales) — hecho por Claude, a revisar

**Dólar (Hito 8):**
- Fuente principal: `dolarapi.com` (dólar "oficial", valor de **venta**). Respaldo: `api.bluelytics.com.ar`. Gratuitas y sin clave. El 16/11/2026 daban $1.570 y $1.572.
- **No confirmado:** ninguna de las dos dice de qué banco sale el "oficial", así que **no se puede afirmar que sea el del Banco Nación** (el supuesto vigente). Tampoco leí sus "Aviso Legal / Uso de los datos". **Decisión pendiente del dueño**: aceptar esta fuente, o elegir otra (por ejemplo la del BCRA).
- Si las dos fallan, **no se inventa** una cotización: el panel lo avisa. Se ignoran valores absurdos (<10 o >100.000).
- Caché del dólar: 1 hora (supuesto). Botón "Borrar caché" en el panel.
- Permisos nuevos de la extensión: `storage` (caché) y acceso a `dolarapi.com` y `api.bluelytics.com.ar`. Nada más.
- **Falta** (necesita el Hito 5): la caché de resultados de búsqueda (24 h) ya está lista como mecanismo, pero todavía no hay búsquedas que guardar.

**Consejos (Hito 9):**
- Regla aplicada: el consejo es **solo informativo** ("Faltan X días para…"), **nunca dice "esperá"**. Los precios en efectivo se mencionan como consejo y no tocan el número.
- El calendario real está **vacío a propósito**: no se cargan fechas sin fuente oficial. Lo que encontré el 16/11/2026: CyberMonday 2026 reportado del 2 al 4 de noviembre (ya pasó; notas de prensa, no verifiqué cybermonday.com.ar); Black Friday 27/11 solo en un blog (no oficial); Hot Sale: no encontré fecha. **Pendiente del dueño:** confirmar fechas oficiales para cargarlas.
- El panel muestra un evento **de EJEMPLO inventado** (marcado) y una "Fecha de prueba" para ver cómo cambia el consejo.

## Decisiones del dueño (16/11/2026, desde la PC del trabajo)

- **Fuente del dólar: aceptada** (dolarapi.com, con respaldo en bluelytics.com.ar; valor de venta).
- **Fechas de eventos:** se aceptan **por historial de Argentina**, marcadas "fecha estimada". Cargado: Black Friday 27/11/2026 (viernes posterior al Día de Acción de Gracias de EE.UU.). Pendiente: Hot Sale y Cyber Monday 2027 (no hay fecha para cargar).
- **Diseño del panel:** moderno e intuitivo; el semáforo pasa a ser **una barra de color con una flechita** que marca dónde está el precio que ves (barato · justo · algo caro · caro).
- **Hito 3:** simplificado a una guía de 15 minutos (`docs/hito3-guia.md`) con 3 imágenes listas.
- **Hito 4:** se hace con el dueño.
- **Hito 5:** el dueño espera que funcione con la sesión de Mercado Libre que la persona ya tiene iniciada en su navegador. Es el diseño previsto; hay que probarlo (plan B: pestaña en segundo plano).
- **Hito 11:** el paquete y la política de privacidad se basan en cómo operan extensiones y apps similares de Argentina y Latinoamérica.

## Hito 4 (lector de página) — cómo quedó y qué no se pudo verificar

- El lector se inyecta **solo cuando la persona toca "Leer esta página"** (permisos `activeTab` y `scripting`; no corre solo en ninguna página). Patrón tomado de Keepa / The Camelizer (ver `docs/terminos-de-uso.md`).
- Lee por capas: **datos estructurados (JSON-LD)** → **metadatos** (og / product:price) → **precio más cercano al título** → texto de la página. Cada campo muestra de qué capa salió.
- Reconoce "hace 3 semanas" y similares como fecha **aproximada**; `<time datetime>` o JSON-LD como fecha exacta.
- **Lo que verifiqué:** pruebas automáticas con páginas de ejemplo (137) y una prueba en Chromium real con una página armada por mí. Megatone: una sola consulta a un producto mostró que **no trae JSON-LD de producto**, por eso existe la capa "cercano al título". Frávega me devolvió 403 (no pude mirar su estructura).
- **Lo que NO pude verificar:** cómo es el HTML real de Instagram, Marketplace, Mercado Libre y Frávega. Los resultados reales los trae la prueba del dueño con 10 publicaciones; lo que falle se corrige regla por regla.
- Conviene guardar páginas reales como ejemplos para las pruebas automáticas (en el navegador: Ctrl+S → "Página web, completa") en `pruebas/paginas-guardadas/`.

## Decisión del dueño (16/11/2026): "englobar las consolas"

El dueño observó que el filtro estaba "muy condicionado": ocultaba las publicaciones que no aclaran si son digitales o con lectora (8 en el último resumen) y casi 30 por detalles de paquete, y el número salía caro y con pocos datos. Cambios:
1. **Edición no indicada = supuesto declarado** (igual que "modelo no indicado"): la publicación entra, queda anotada ("no dice la edición, se supone…") y, si más de la mitad de los precios usados descansa en un supuesto, la confianza baja un nivel.
2. **Comparación por escalones** (`calcularEscalonado`): se prueba de lo más exacto a lo más amplio y se usa el primer escalón con 3 o más precios; la pantalla dice cuál se usó:
   - Nivel 0 *exacto*: mismo modelo, edición y paquete de juegos.
   - Nivel 1 *misma consola y edición*: cualquier paquete de juegos.
   - Nivel 2 *la consola en sí*: misma familia y modelo, cualquier edición y paquete.
   En los niveles ampliados **nunca** se dice "muy confiable". Accesorios, juegos sueltos y otros modelos no entran en ningún nivel.
- **Riesgo conocido:** los paquetes con juegos cuestan más que la consola sola; en los niveles 1 y 2 el número queda sesgado hacia arriba. Por eso se muestra el nivel y se baja la confianza. Evaluar ajustar o mostrar el rango.

## Canales que no coinciden (16/11/2026) — propuesta de Claude, el dueño dijo "sigamos con eso"

- Si Mercado Libre y las tiendas grandes tienen cada uno **2 o más precios** y sus medianas difieren **más de 20%**, no se da un único número: se muestran **los dos** (ML y tiendas), la confianza **baja a "orientativo"** y **no hay semáforo**. El 20% es un supuesto a calibrar.
- Motivo: en la prueba de la Switch 2 (ML $1.289.495 vs. tiendas $1.749.999) y en la PS5, el número del medio no representaba a ningún comprador.
- Corrección: los títulos que empiezan con "Paquete" ya no se descartan como "videojuego o accesorio".
- Falta: mostrar esto en el panel principal (cuando se una todo, pendiente 3).

### Cómo mostrar los dos números (16/11/2026, el dueño eligió)
- **Se destaca el canal de la publicación que la persona está mirando** (si está en ML, se resalta el número de ML; si está en una tienda, el de tiendas). El otro número se muestra al lado, más chico.

### Cuotas y precio de contado (16/11/2026, preocupación del dueño; propuesta de Claude, pendiente de OK)
- Preocupación: quien mira una publicación puede estar viendo un precio **en cuotas** (más alto que el de contado). Si se compara ese contra el contado, el semáforo marcaría "caro" de forma injusta.
- Lo que ya hace el código: los precios de **cuotas** ("12 cuotas de…") no se usan como precio base; en Mercado Libre se lee `current_price` (precio de contado).
- Propuesta: la comparación es **siempre contra contado/transferencia**; si la publicación vista solo muestra un precio financiado o atado a una tarjeta o banco específico, el panel lo avisa en vez de pintar el semáforo. Falta verificarlo con páginas reales.
