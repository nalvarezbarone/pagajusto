# Plan de trabajo del MVP de "Pagá Justo"

## Contexto

Este plan se basa en el documento base "Precio Justo: documento base del proyecto" (16/11/2026). El repositorio `nalvarezbarone/pagajusto` hoy tiene solo un `README.md` vacío, así que se arranca desde cero.

El objetivo del MVP es comprobar dos cosas con una sola categoría: **si la gente lo usa** y **si el número es confiable**. No es el producto final. Este plan no incluye código: cada hito dice qué se construye, qué podés probar vos en tu navegador y qué puede salir mal.

**Cómo leer el plan:** cada hito termina con "Lo probás así", que es algo que hacés vos, con tu navegador, sin saber programar. Si un hito no pasa su prueba, se corrige la regla o se frena **antes** de seguir. Así lo pide el documento.

---

## 1. Categoría inicial: recomiendo **consolas**

| Criterio | Consolas | Celulares nuevos |
|---|---|---|
| Cantidad de variantes | Pocas (modelo, edición digital o con disco, capacidad, paquete) | Muchas (modelo, RAM, capacidad, 4G/5G, código regional) |
| Qué mostró la evidencia del documento | PS5 Slim Digital + Astro Bot + GT7: con edición y paquete iguales, los precios coincidieron (2% de diferencia) | Galaxy A17 128 GB: de 22 publicaciones, unas 7 ni siquiera traían la RAM; el rango iba de $255.000 a $708.000 sin separar versión |
| Dificultad principal | Reconocer el **paquete** de juegos | Reconocer la **versión exacta** cuando el título no la trae |
| Prueba pendiente que ya apunta acá | La prueba 2 (repetir la PS5 con fechas) | Ninguna |

**Por qué consolas:** el identificador de producto (la parte más difícil) es mucho más simple, y si el título no trae un dato clave en celulares, no hay forma de adivinarlo. Con consolas el MVP puede dar un número confiable antes.

**Lo que se pierde:** celulares tienen más búsquedas y más mercado de usados. Quedan como **segunda categoría**, cuando el MVP funcione.

**Supuesto a confirmar:** que en Instagram y Marketplace también se venden consolas en cantidad suficiente para la prueba 1. No lo verifiqué; se ve en el Hito 2.

**Alcance dentro de consolas (propuesta):** PlayStation 5 (Slim, Pro, digital y con disco), Xbox Series X y S, Nintendo Switch (y Switch 2). Solo la consola, con o sin juegos incluidos. Se excluyen joysticks sueltos, juegos sueltos, accesorios.

---

## 2. Arquitectura: confirmo la sugerida, con 5 correcciones

La propuesta del documento está bien encaminada: extensión Manifest V3 (el formato actual de extensiones de Chrome, que Edge también acepta), en TypeScript, todo dentro del navegador, sin servidor propio. Explicado simple:

```
 Vos apretás "Pagá Justo"
          │
          ▼
 [1. Lector de página]  ── lee la publicación que estás mirando
          │                (título, precio, estado, fecha, texto de la imagen)
          ▼
 [2. Identificador]     ── "esto es PS5 Slim Digital + Astro Bot, nuevo"
          │
          ▼
 [3. Buscador]          ── busca ese mismo producto en tiendas y Mercado Libre
          │                (pocas consultas, solo porque vos apretaste)
          ▼
 [4. Filtro y cálculo]  ── descarta agotados, viejos, otras versiones;
          │                calcula mediana por tipo de vendedor, semáforo y confianza
          ▼
 [5. Panel]             ── "Pagá justo un precio similar a: $X"
                           + color + "basado en X precios" + consejo
 [6. Caché local]       ── guarda resultados y el dólar un rato, en tu computadora
```

**Correcciones y precisiones:**

1. **El lector de página no corre en todas las páginas todo el tiempo.** Se activa solo cuando apretás el botón (permiso `activeTab` + inyección a pedido). Ventajas: pide menos permisos al instalar, respeta la privacidad y cumple la regla "solo a pedido de la persona".
2. **El service worker no puede "leer" HTML como una página.** El service worker (la parte de la extensión que trabaja en segundo plano) puede descargar páginas de tiendas, pero no tiene las herramientas para desarmar su HTML. Solución: usar los datos estructurados que muchas tiendas incluyen (JSON-LD, un bloque con nombre, precio y stock pensado para buscadores) o un "documento oculto" de la extensión (`offscreen document`) para leerlo. Se decide en el Hito 5.
3. **Mercado Libre pide sesión iniciada.** No está confirmado que una consulta hecha en segundo plano por la extensión use tu sesión. Hay que probarlo (Hito 5). Plan B: abrir la búsqueda en una pestaña en segundo plano y leerla, que es más lento.
4. **Los flyers se leen con OCR dentro del navegador** (OCR = reconocer texto en una imagen). Existe una librería, Tesseract.js, que corre en la computadora de la persona. MV3 obliga a que ese código venga dentro de la extensión (no se puede bajar de internet al usarla). Si la calidad no alcanza, la alternativa sería un servicio externo, que **necesita un servidor propio** (para no exponer claves). Por eso entra solo si funciona local.
5. **Agrego un módulo "Cotización del dólar"** que no estaba en la lista: consulta una fuente pública y guarda el valor en caché un rato corto.

**Qué partes NO pueden correr solo en el navegador (todas fuera del MVP o condicionales):**
- Leer flyers con un servicio externo de reconocimiento de imágenes → necesita servidor.
- Compartir la caché entre usuarios → necesita servidor.
- Aportes de usuarios, alertas, cuentas, pagos → necesitan servidor (y ya están fuera del MVP).
- Todo lo demás del MVP sí puede correr en el navegador.

**Herramientas propuestas (no hace falta que las conozcas):** TypeScript; WXT o Vite para armar la extensión para Chrome y Edge desde el mismo código; Vitest para pruebas automáticas con páginas guardadas (como pide el documento: "guardar páginas de ejemplo").

**Estructura de carpetas propuesta:**
```
pagajusto/
  src/
    lector/          un archivo por sitio (instagram, marketplace, fravega, megatone, mercadolibre…)
    identificador/   diccionario de consolas y reglas
    buscador/        un archivo por fuente de precios
    calculo/         mediana, semáforo, confianza
    dolar/           cotización
    panel/           lo que ve la persona
    consejos/        calendario de eventos
  pruebas/
    paginas-guardadas/   páginas reales guardadas para probar
  docs/
    terminos-de-uso.md   resultado de la revisión legal
    decisiones.md        registro de decisiones tomadas
```

---

## 3. Hitos

Orden: primero lo que **no toca sitios ajenos** y lo legal; recién con el visto bueno legal se lee y se busca en páginas. Esto resuelve una tensión del pedido: las pruebas de lectura y de velocidad **son** lectura de páginas, y la regla dice que la revisión legal va antes. Por eso la prueba de flyers se divide en una parte sin leer sitios (Hito 2) y otra que sí lee (Hito 4).

### Hito 0 — Revisión de términos de uso, marca y dominio (sin código; empieza ya)
- **Qué se hace:** una tabla, sitio por sitio (Instagram, Facebook Marketplace, Mercado Libre, Frávega, Megatone, Cetrogar, Musimundo, MejoresCompras, Lowpi), con: qué dicen sus términos sobre lectura automática, sobre extensiones, y si tienen programa de afiliados. Además las políticas de la Chrome Web Store y de Edge Add-ons (exigen política de privacidad y avisar si hay links de afiliado). Yo preparo el borrador con los textos citados y las preguntas; **las conclusiones las da un abogado**, no yo.
- **Marca y dominio:** buscar "Pagá Justo" / "Paga Justo" en NIC Argentina (dominio .com.ar), INPI (marcas registradas) y en las tiendas de extensiones.
- **Pregunta clave para el abogado:** ¿es distinto leer la página que la persona ya tiene abierta, a pedido, que buscar en otros sitios en su nombre?
- **Lo probás así:** abrís `docs/terminos-de-uso.md` y ves por cada sitio un semáforo legal (permitido / dudoso / prohibido) con la cita y el link.
- **Resultado esperado:** lista de sitios "habilitados" para los hitos 4 y 5. Un sitio en rojo se saca del MVP.
- **Riesgos:** que Meta (Instagram y Facebook) prohíba incluso la lectura asistida (Meta es conocida por ser estricta con esto); que Mercado Libre prohíba consultas automatizadas, lo que dejaría al MVP sin su fuente más grande; demora del abogado (por eso arranca ya, en paralelo); que el nombre se confunda con el programa oficial "Precios Justos" de 2023 (a revisar); nota menor: el documento se titula "Precio Justo" pero el nombre elegido es "Pagá Justo", conviene unificar.

### Hito 1 — Esqueleto de la extensión con datos de ejemplo
- **Qué se hace:** la extensión instalable con el botón "Pagá Justo" y el panel final, pero con **datos inventados marcados como ejemplo** (se ve el cartel "DATOS DE EJEMPLO"). No lee ninguna página.
- **Lo probás así:** te explico paso a paso cómo cargarla en Chrome y en Edge en "modo desarrollador". Apretás el botón y ves: el número grande con "Pagá justo un precio similar a: $X", el color, "basado en X precios", la etiqueta de confianza y un consejo. Probás los tres colores y el caso "pocos datos".
- **Riesgos:** bajos. Que el diseño del panel no se entienda (se corrige en el Hito 3).

### Hito 2 — Prueba de flyers sin tocar sitios (parte 1 de la prueba 1)
- **Qué se hace:** juntás vos 10 publicaciones reales de consolas en Instagram y Marketplace (capturas de pantalla, incluidos flyers con precio en la imagen, y "precio por privado"). Una página de prueba dentro de la extensión donde arrastrás cada captura y ves qué texto y qué precio detecta el OCR, y cuánto tarda.
- **Lo probás así:** arrastrás las 10 imágenes y anotás en una tabla cuántas leyó bien. **Sigue si:** 7 de 10 bien (umbral del documento).
- **Decide:** si los flyers entran al MVP. Si da menos de 7, o hace falta mucho trabajo, los flyers quedan afuera y el MVP muestra "No pude leer el precio de la imagen, ingresalo a mano".
- **Riesgos:** tipografías decoradas, precios con tachado, varios precios en la misma imagen ("antes / ahora", "contado / cuotas"); el OCR puede tardar varios segundos y pesar en la extensión; las publicaciones "por privado" no tienen precio y no hay nada que leer.

### Hito 3 — Prueba con personas (prueba 3 del documento, en paralelo)
- **Qué se hace:** con el panel del Hito 1, armás a mano 10 casos (con números que calcules vos de precios reales que veas, no inventados) y los mostrás a 5 a 10 personas. Se puede sumar un botón "Premium" falso para medir interés.
- **Lo probás así:** anotás si a la mitad o más le cambia la decisión. **Si falla, se frena y se replantea la propuesta antes de programar más** (regla del documento).
- **Riesgos:** pocas personas, amigos que responden por compromiso; armar los números a mano lleva tiempo.

> **Puerta legal:** los hitos 4 en adelante leen o consultan sitios. Solo arrancan con los sitios que el Hito 0 dejó habilitados.

### Hito 4 — Leer la publicación que estás mirando (parte 2 de la prueba 1)
- **Qué se hace:** el lector de página para Marketplace, Instagram y 2 tiendas (Frávega y Megatone, porque el documento ya las usó). Saca título, precio, estado, fecha y, si el Hito 2 salió bien, el texto del flyer. Un lector por sitio, empezando por los datos estructurados cuando existan.
- **Lo probás así:** abrís 10 publicaciones reales, apretás el botón y el panel muestra "Leí esto: título, precio, estado, fecha" con un ✔/✘ por campo. **Sigue si:** 7 de 10 bien.
- **Riesgos:** Instagram y Marketplace cambian su estructura seguido y usan nombres de clases sin sentido, así que el lector se rompe; la fecha puede no aparecer ("hace 3 semanas" en vez de una fecha); precios en dólares escritos de mil formas ("U$S", "USD", "dólares"); el estado (nuevo/usado) en Instagram casi nunca está explícito.

### Hito 5 — Prueba de velocidad y de fuentes (prueba 4 y prueba 2)
- **Qué se hace:** un buscador mínimo que, para un producto fijo (PS5 Slim Standard + Astro Bot + GT7, el caso de la prueba 2), consulta Mercado Libre y las tiendas habilitadas, y muestra cada precio encontrado con su fecha, stock y fuente, y el tiempo que tardó. Acá se prueban las correcciones 2 y 3 de la arquitectura.
- **Lo probás así:** apretás un botón de prueba y ves la lista de precios con los segundos que tardó. **Sigue si:** 10 segundos o menos (supuesto del documento) y si la dispersión de la PS5 baja al controlar fechas (prueba 2).
- **Riesgos (los más altos del plan):** Mercado Libre no responde sin sesión o bloquea consultas seguidas; las tiendas no exponen la fecha del precio; la búsqueda de una tienda falla (al documento ya le pasó con Cetrogar) o el sitio está en mantenimiento (Musimundo); tardar más de 10 segundos. Si pasa, se reduce a menos fuentes o se muestra el resultado de a poco a medida que llega.

### Hito 6 — Identificador de consolas
- **Qué se hace:** un diccionario de consolas (familia, edición, digital o con disco, capacidad) y una lista de juegos de paquetes conocidos. Convierte un título en una "ficha" del producto. Si encuentra palabras que no reconoce del paquete, marca "paquete no reconocido" y baja la confianza en vez de adivinar. Excluye accesorios, juegos sueltos y joysticks.
- **Lo probás así:** una página de prueba donde pegás títulos reales y ves la ficha que arma. Además pruebas automáticas con páginas guardadas, incluidos casos difíciles (paquetes, agotados, "solo caja", "joystick para PS5").
- **Riesgos:** confundir "PS5" con "juego para PS5" o "joystick PS5"; paquetes con nombres creativos; títulos que no dicen si es digital o con disco.

### Hito 7 — Filtro y cálculo
- **Qué se hace:** aplica las reglas del documento: descarta agotados, "no disponible para tu ubicación", publicaciones de Instagram y Marketplace de más de 30 días o vendidas, otras versiones y accesorios; usa precio de contado con impuestos en pesos (transferencia sí, efectivo no, se ignora el precio sin impuestos nacionales); convierte dólares; calcula **mediana** por tipo de vendedor (tiendas grandes, Mercado Libre, importadores, informal) y una general; semáforo y confianza.
- **Lo probás así:** en el panel aparece un desplegable "¿De dónde sale este número?" con cada precio usado, cada precio descartado y el motivo. Así podés controlar que no se invente nada.
- **Riesgos:** con pocos datos, la mediana por tipo de vendedor puede quedar con 1 o 2 precios. **Aviso honesto:** el documento no encontró ningún importador con página propia, así que en el MVP el grupo "importadores" va a estar casi siempre vacío, y el grupo "informal" va a tener solo la publicación que estás mirando. El panel debe decir "sin datos" para esos grupos, no inventar.

### Hito 8 — Dólar, caché y panel real
- **Qué se hace:** cotización del dólar oficial (con la fuente que decidas), caché de resultados (24 horas, supuesto) y del dólar (1 hora, supuesto), y el panel conectado a datos reales. Si no hay suficientes precios, dice "Pocos datos" y no muestra un número engañoso.
- **Lo probás así:** apretás el botón en una publicación de consola real y ves el resultado completo; volvés a apretar y sale al instante (caché). Hay un botón para borrar la caché.
- **Riesgos:** la fuente del dólar se cae o cambia (por eso conviene una de respaldo); confusión sobre qué dólar es el "oficial" (ver decisiones).

### Hito 9 — Consejos por calendario
- **Qué se hace:** un calendario fijo, cargado a mano, con las fechas oficiales de Hot Sale, Black Friday y Cyber Monday (no las invento: se cargan cuando se anuncian). **Ojo, contradicción del documento:** dice "solo se aconseja esperar cuando hay historial que lo respalde", pero el historial propio está fuera del MVP. Propuesta: en el MVP el consejo es **informativo** ("Faltan X días para el Cyber Monday") y nunca dice "esperá"; las cuotas, cupones y descuento en efectivo se muestran como consejo, sin tocar el número.
- **Lo probás así:** cambiás la fecha de tu computadora (o una fecha de prueba en la extensión) y ves cómo cambia el consejo.
- **Riesgos:** fechas que cambian año a año; consejo que suene a promesa.

### Hito 10 — Usados
- **Qué se hace:** selector "Nuevo / Usado" en el panel. Reacondicionado va siempre aparte. Grados de estado propuestos (simples):
  - **Como nuevo:** con caja, poco uso.
  - **Buen estado:** marcas de uso normales, funciona bien.
  - **Con detalles:** fallas, piezas cambiadas o "para repuesto" → **se excluye del cálculo**.
  - **Sin dato:** cuando la publicación no lo dice.
  
  El número de usados usa "Como nuevo" + "Buen estado" + "Sin dato". La confianza se baja un nivel si más de la mitad son "Sin dato" (supuesto a calibrar).
- **Lo probás así:** abrís una consola usada en Marketplace, elegís "Usado" y ves el número con su etiqueta de confianza.
- **Riesgos:** muy pocos usados comparables por consulta; el grado casi nunca está escrito claro.

### Hito 11 — Prueba de uso real y paquete para publicar
- **Qué se hace:** versión de prueba para 5 a 10 personas (instalada en modo desarrollador o como extensión "no listada" en la tienda), con un contador local de usos que la persona puede ver y compartir voluntariamente. Política de privacidad. Ficha para Chrome Web Store y Edge Add-ons.
- **Lo probás así:** la instalás desde el paquete en Chrome y en Edge, y la usan otras personas una semana.
- **Riesgos:** revisión de las tiendas de extensiones (pueden pedir justificar permisos); nadie la usa después de la primera vez (el riesgo "nadie lo usa" del documento).

---

## 4. Decisiones abiertas: qué necesito de vos y qué supongo si no decidís

| Decisión | Por qué importa | Mi supuesto si no decidís |
|---|---|---|
| **Categoría inicial** | Define el diccionario y las pruebas | **Consolas** (ver sección 1) |
| **Fuente del dólar oficial** | Cambia el número de todo lo cotizado en dólares | Dólar oficial **minorista vendedor del Banco Nación** (el que suele tomar el público), tomado de una fuente pública de cotizaciones, con una fuente de respaldo. Antes de usarla verifico en el Hito 8 que sea gratuita, pública y que sus términos lo permitan. Alternativa: el mayorista del BCRA (más "oficial" pero no es lo que paga una persona). |
| **Precio de lista vs. transferencia** | Mezclar uno y otro entre tiendas distorsiona la mediana | Se toma el **precio por transferencia** cuando está disponible para cualquiera (no atado a un banco o tarjeta); si no, el de lista. Se guarda siempre cuál se usó y se ve en "¿De dónde sale este número?". |
| **Umbrales de confianza** | Define cuándo decimos "muy confiable" | Los del documento (supuestos): **8 o más** muy confiable, **3 a 7** orientativo, **menos de 3** pocos datos. Para usados, se baja un nivel si más de la mitad no tiene grado de estado. |
| **Marca y dominio "Pagá Justo"** | Cambiar el nombre después cuesta | Se avanza con el nombre como provisorio; el Hito 0 hace la búsqueda en NIC Argentina e INPI, y antes de publicar en la tienda (Hito 11) tiene que estar resuelto. |
| **Abogado** (no figura como abierta, pero la necesito) | Sin respuesta no se arranca el Hito 4 | Hitos 1 a 3 avanzan igual; del 4 en adelante esperan. |

---

## 5. Supuestos del documento que conviene tener presentes

- Meta de tiempo "unos segundos" / "10 segundos o menos": supuesto a medir (Hito 5).
- Semáforo 5% / 10% / 15%: propuesta a calibrar con datos reales.
- Confianza 8 y 3 precios: supuesto.
- Caché de 24 horas: supuesto.
- Publicaciones de Instagram y Marketplace de hasta 30 días: regla, pero depende de que la fecha se pueda leer.
- Umbral "7 de 10" y "la mitad o más": orientativos.
- Los precios de la sección "Evidencia" son aproximados (el propio documento dice que no se verificó la fecha de cada precio). No se usan como datos del producto.

## 6. Verificación general

- Después de cada hito te muestro cómo probarlo y no sigo al siguiente hasta que me digas que pasó.
- Pruebas automáticas con páginas guardadas (consolas, paquetes, agotados, usados) que se corren antes de cada cambio.
- El panel siempre muestra "¿De dónde sale este número?" para poder auditar que no se inventa nada.
- Cada decisión que tomes queda escrita en `docs/decisiones.md`.
