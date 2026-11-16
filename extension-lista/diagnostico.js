"use strict";
(() => {
  // src/ocr/precios.ts
  var MARCA_TACHADO = "\u27E6tachado\u27E7";
  var MONTO = String.raw`\d{1,3}(?:[.,]\d{3}){1,3}(?![\d])|\d{1,2}(?:[ \u00a0]\d{3}){2}(?![\d])|\d{1,3}[ \u00a0]\d{3}(?![\d])|\d{2,9}`;
  var SIMBOLO = String.raw`U\$S|USD|US\$|u\$s|us\$|\$`;
  var REGEX_DELANTE = new RegExp(String.raw`(${SIMBOLO})[ \t ]*(${MONTO})(?:[.,]\d{1,2})?`, "gi");
  var REGEX_DETRAS = new RegExp(String.raw`(?<![\d.,])(${MONTO})[ \t ]*(${SIMBOLO})`, "gi");
  function aNumero(monto) {
    return Number(monto.replace(/[.,\s ]/g, ""));
  }
  function leerPrecios(texto) {
    const vistos = /* @__PURE__ */ new Set();
    const precios = [];
    const tipoSegunContexto = (texto2, indice) => {
      if (texto2.slice(Math.max(0, indice - MARCA_TACHADO.length - 3), indice).includes(MARCA_TACHADO)) return "tachado";
      const inicio = texto2.lastIndexOf("\n", indice - 1) + 1;
      const fin = texto2.indexOf("\n", indice);
      const linea = texto2.slice(inicio, fin === -1 ? void 0 : fin);
      const anterior = texto2.slice(texto2.lastIndexOf("\n", Math.max(0, inicio - 2)) + 1, inicio);
      const aqui = linea.toLowerCase();
      const arriba = anterior.toLowerCase();
      if (/cuotas?\b|\bx\s?\d{1,2}\b|\/\s?mes|por mes/.test(aqui)) return "cuota";
      if (/sin impuestos/.test(aqui + " " + arriba)) return "sin-impuestos";
      if (/otra opci[oó]n|opci[oó]n de compra|mejor precio/.test(aqui + " " + arriba)) return "otra-opcion";
      return "base";
    };
    const agregar = (crudo, simbolo, monto, indice) => {
      const valor = aNumero(monto);
      if (!Number.isFinite(valor) || valor <= 0) return;
      const moneda = simbolo === "$" ? "ARS" : "USD";
      const clave = `${moneda}:${valor}`;
      if (vistos.has(clave)) return;
      vistos.add(clave);
      precios.push({
        tipo: tipoSegunContexto(texto, indice),
        texto: crudo.trim(),
        valor,
        moneda,
        // En Argentina un "$" con menos de 10.000 es raro para consolas: probablemente son dólares.
        posibleDolares: moneda === "ARS" && valor < 1e4
      });
    };
    for (const m of texto.matchAll(REGEX_DELANTE)) agregar(m[0], m[1].toUpperCase().replace(/\s/g, ""), m[2], m.index ?? 0);
    for (const m of texto.matchAll(REGEX_DETRAS)) agregar(m[0], m[2].toUpperCase(), m[1], m.index ?? 0);
    const porPrivado = /por\s+privado|al\s+privado|consult(?:a|ar|á)\b|\bMD\b|mensaje\s+directo|escrib(?:í|i|ime)/i.test(texto);
    precios.sort((a, b) => texto.indexOf(a.texto) - texto.indexOf(b.texto));
    const base = precios.find((p) => p.tipo === "base") ?? null;
    return { precios, base, porPrivado };
  }

  // src/identificador/consolas.ts
  var sinAcentos = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  var EXCLUSIONES = [
    [/\b(funda|case|carcasa|skin|vinilo|soporte|base|stand|hub|cooler|ventilador|vertical|dock|organizador|protector|cubierta|tapa|kit|expansor|adaptador|base de carga|estacion de carga|cargador|cable|hdmi|tarjeta de memoria|ssd|hdd|disco rigido|disco externo|disc drive|disk drive|unidad de disco|lectora? de discos?)\b/, "accesorio"],
    [/\b(headset|auricular(?:es)?|camara|vr2?|lentes|volante|teclado|mouse)\b/, "accesorio"],
    [/\b(joystick|joystics|control(?:ador)?(?: inalambrico)?|mando|dualsense|dualshock|gamepad)\b(?!.*\b(?:consola|console)\b)/, "joystick/control suelto"],
    [/\b(solo caja|caja vacia|solo la caja|sin consola|para repuesto|repuestos?|para reparar|no funciona|no enciende|defectuos[ao])\b/, "caja vac\xEDa / repuesto / con fallas"],
    [/\b(juego|juegos|disco de juego|cd)\s+(?:de |para |del )?(?:ps5|ps4|playstation|xbox|switch|nintendo)\b(?!.*\bconsola\b)/, "juego suelto"],
    [/^\s*(?:juego|videojuego)\b/, "juego suelto"],
    [/^\s*(?:lectora?|unidad|disc drive)\b/, "accesorio (lectora / unidad de disco)"]
  ];
  var JUEGOS = [
    [/\bastro(?:\s?bot)?\b(?!\s?a\d)/, "astro-bot"],
    [/gran turismo(?: 7)?|\bgt\s?7\b/, "gran-turismo-7"],
    [/fortnite/, "fortnite"],
    [/spider-?man|spiderman/, "spider-man"],
    [/god of war(?: ragnarok)?|\bgow\b(?: ragnarok)?/, "god-of-war"],
    [/call of duty|\bcod\b/, "call-of-duty"],
    [/ea sports fc|\bfc ?2\d\b|fifa/, "ea-fc"],
    [/mortal kombat/, "mortal-kombat"],
    [/hogwarts/, "hogwarts-legacy"],
    [/mario kart/, "mario-kart"],
    [/zelda/, "zelda"],
    [/pokemon/, "pokemon"],
    [/forza/, "forza"],
    [/minecraft/, "minecraft"],
    [/diablo/, "diablo"]
  ];
  var PISTAS_PAQUETE = /(\+|\bcon\b.*\bjuegos?\b|\bincluye\b|\bcombo\b|\bbundle\b|\bpack\b|\bpaquete\b|\bjuegos?\b)/;
  function identificar(tituloOriginal) {
    const t = sinAcentos(tituloOriginal).replace(/\s+/g, " ").trim();
    const ficha = {
      esConsola: false,
      excluidoPor: null,
      familia: null,
      modelo: null,
      edicion: null,
      capacidad: null,
      paquete: [],
      paqueteNoReconocido: false,
      estado: null,
      gradoUsado: null,
      joysticks: 1,
      detalle: null
    };
    const PATRONES_FAMILIA = [
      [/\bswitch\s?2\b/, "switch2"],
      [/\b(?:nintendo )?switch\b/, "switch"],
      [/\b(?:ps5|ps 5|playstation ?5|play ?station ?5|play ?5)\b/, "ps5"],
      [/\bxbox\b.*\bseries\b|\bxbox series\b|\bseries [xs]\b/, "xbox-series"]
    ];
    let posFamilia = -1;
    for (const [regex, fam] of PATRONES_FAMILIA) {
      const m2 = regex.exec(t);
      if (m2) {
        ficha.familia = fam;
        posFamilia = m2.index;
        break;
      }
    }
    for (const [regex, motivo] of EXCLUSIONES) {
      const m2 = regex.exec(t);
      if (m2) {
        if (motivo === "joystick/control suelto") {
          const marcasDeConsola = /\b(consola|slim|pro|digital|standard|disco|fisic[ao]|lectora|825\s?gb|1\s?tb|2\s?tb|bundle|pack|combo)\b/.test(t);
          if (posFamilia >= 0 && m2.index > posFamilia && marcasDeConsola) continue;
          if (/(\+|\bcon\b|\bincluye\b|\by\b)\s*((\d+|un|uno|dos|tres|cuatro)\s*)?$/.test(t.slice(0, m2.index))) continue;
        }
        ficha.excluidoPor = motivo;
        ficha.detalle = `"${m2[0].trim()}"`;
        return ficha;
      }
    }
    if (!ficha.familia) {
      ficha.excluidoPor = "no se reconoce una consola";
      return ficha;
    }
    if (posFamilia > 0) {
      const permitidas = /^(?:consolas?|console|fisic[ao]|digital|disco|lectora?|slim|pro|standard|edicion|edition|blanc[ao]|negr[ao]|\d+(?:gb|tb)|4k|sony|microsoft|nintendo|playstation|xbox|nueva?s?|nuevo|original|oficial|paquete|pack|combo|bundle|oferta|promo|sellad[ao]|usad[ao]|reacondicionad[ao]|impecable|vendo|cambio|se|vende|excelente|barata?o?|liquido|mega|super|gran|la|el|una?|de|mi|muy|buen|estado|con|caja|y|e|en|ps|[-–|+:,.()!¡¿?•*]+|\d+)$/;
      const sobrantes = t.slice(0, posFamilia).replace(/consolas? de (?:video)?juegos/g, "consola").split(/\s+/).map((w) => w.replace(/[^a-z0-9ñ]/g, "")).filter((w) => w && !permitidas.test(w));
      if (sobrantes.length > 0) {
        ficha.excluidoPor = "videojuego o accesorio (el t\xEDtulo empieza con otro nombre antes de la consola)";
        ficha.detalle = `antes de la consola: "${sobrantes.join(" ")}"`;
        return ficha;
      }
    }
    if (!/\b(?:consola|console)\b/.test(t) && /\b(?:para|compatibles?(?: con)?|for)\s+(?:la\s+|el\s+)?(?:consola\s+)?(?:ps5|playstation|xbox|switch|nintendo)/.test(t)) {
      ficha.excluidoPor = "accesorio o juego para la consola";
      return ficha;
    }
    ficha.esConsola = true;
    if (ficha.familia === "ps5") {
      if (/\bpro\b/.test(t)) ficha.modelo = "pro";
      else if (/\bslim\b/.test(t)) ficha.modelo = "slim";
      else if (/\bstandard\b.*\b(?:fat|original)\b|\boriginal\b/.test(t)) ficha.modelo = "original";
    } else if (ficha.familia === "xbox-series") {
      if (/\bseries x\b|\bx\b/.test(t)) ficha.modelo = "x";
      else if (/\bseries s\b|\bs\b/.test(t)) ficha.modelo = "s";
    } else if (ficha.familia === "switch") {
      if (/\boled\b/.test(t)) ficha.modelo = "oled";
      else if (/\blite\b/.test(t)) ficha.modelo = "lite";
      else ficha.modelo = "standard";
    }
    if (/\b(sin (?:lector|lectora|disco|unidad)|edicion digital|digital edition|solo digital)\b/.test(t)) ficha.edicion = "digital";
    else if (/\b(fisic[ao]|con (?:lector|lectora|disco|unidad)|lectora|lector|disco|disk|disc edition|edicion con disco|standard disc)\b/.test(t)) ficha.edicion = "disco";
    else if (/\bdigital\b/.test(t)) ficha.edicion = "digital";
    else if (/\b(?:standard|std)\b/.test(t) && ficha.familia === "ps5") ficha.edicion = "disco";
    const cap = t.match(/\b(\d{3,4})\s?gb\b|\b(\d)\s?tb\b/);
    if (cap) ficha.capacidad = cap[1] ? `${cap[1]}gb` : `${cap[2]}tb`;
    if (/\b(reacondicionad[ao]|refurbished|reacondicionada)\b/.test(t)) ficha.estado = "reacondicionado";
    else if (/\b(usad[ao]|segunda mano|impecable|como nueva?|poco uso|\d+ meses? de uso)\b/.test(t)) ficha.estado = "usado";
    else if (/\b(nuev[ao]|sellad[ao]|0 ?km|cerrad[ao])\b/.test(t)) ficha.estado = "nuevo";
    if (/\b(detalles?|falla[s]?|rayon(?:es)?|rota|roto|reparad[ao]|piezas cambiadas|sin garantia de funcionamiento|desgaste fuerte|golpe[s]?|fisura)\b/.test(t)) ficha.gradoUsado = "con-detalles";
    else if (/\b(como nuev[ao]|impecable|con caja|caja original|poco uso|\d+ meses? de uso|casi nuev[ao])\b/.test(t)) ficha.gradoUsado = "como-nuevo";
    else if (/\b(buen estado|muy buen estado|funciona perfecto|funciona bien|marcas? de uso|detalles? esteticos? minimos?)\b/.test(t)) ficha.gradoUsado = "buen-estado";
    const NUM = { un: 1, uno: 1, dos: 2, tres: 3, cuatro: 4 };
    const mj = t.match(/\b(\d|un|uno|dos|tres|cuatro)\s*(?:joysticks?|joystics|controles|controllers?|mandos|dualsense|dualshock)\b/);
    if (mj) ficha.joysticks = /^\d$/.test(mj[1]) ? Number(mj[1]) : NUM[mj[1]] ?? 1;
    const encontrados = /* @__PURE__ */ new Set();
    let resto = t;
    for (const [regex, nombre] of JUEGOS) {
      if (regex.test(t)) {
        encontrados.add(nombre);
        resto = resto.replace(regex, " ");
      }
    }
    ficha.paquete = [...encontrados].sort();
    const m = resto.match(/(?:\+|\bincluye\b|\bcon\b|\bcombo\b|\bbundle\b)\s*(.+)$/);
    if (m) {
      const cola = m[1].replace(/\b(?:1|2|3|\d+)\s?(?:tb|gb)\b/g, " ").replace(/\b(?:joystick|control(?:es)?|mando|dualsense|consola|console|digital|disco|lectora?|disk|slim|pro|standard|edition|std|sony|microsoft|bundle|pack|combo|soy|gamers?|edicion|version|blanc[ao]|negr[ao]|nuev[ao]|usad[ao]|sellad[ao]|argentina|ar|local|fisic[ao]|impecable|reacondicionad[ao]|como|estado|buen|muy|detalles?|caja|uso|poco|casi|meses|mes|perfecto|funciona|bien|marcas?|garantia|envio|gratis|oficial|original|en|cuotas?|sin|interes|de|la|el|y|e|o|con|para|un|una|incluye|juegos?|ps5|playstation|5|xbox|series|x|s|nintendo|switch)\b/g, " ").replace(/[^a-z0-9]+/g, " ").replace(/\b\d{1,2}\b/g, " ").trim();
      if (cola.length >= 3) {
        ficha.paqueteNoReconocido = true;
        ficha.detalle = `sobran: "${cola}"`;
      }
    }
    if (!ficha.paqueteNoReconocido && ficha.paquete.length === 0 && PISTAS_PAQUETE.test(t) && /\bjuegos?\b|\bcombo\b|\bbundle\b|\bpack\b/.test(t)) {
      ficha.paqueteNoReconocido = true;
    }
    return ficha;
  }

  // src/lector/lector.ts
  function detectarSitio(url) {
    let host = "", ruta = "";
    try {
      const u = new URL(url);
      host = u.hostname.toLowerCase();
      ruta = u.pathname;
    } catch {
      return "otro";
    }
    if (host.endsWith("instagram.com")) return "instagram";
    if (host.endsWith("facebook.com") && ruta.includes("/marketplace")) return "marketplace";
    if (host.includes("mercadolibre.")) return "mercado-libre";
    if (host.endsWith("fravega.com")) return "fravega";
    if (host.endsWith("megatone.net")) return "megatone";
    return "otro";
  }
  function nodosJsonLd(doc) {
    const salida = [];
    const visitar = (n) => {
      if (!n || typeof n !== "object") return;
      if (Array.isArray(n)) {
        n.forEach(visitar);
        return;
      }
      salida.push(n);
      if (n["@graph"]) visitar(n["@graph"]);
    };
    doc.querySelectorAll('script[type="application/ld+json"]').forEach((s) => {
      try {
        visitar(JSON.parse(s.textContent ?? ""));
      } catch {
      }
    });
    return salida;
  }
  var esTipo = (n, tipo) => [].concat(n?.["@type"] ?? []).some((t) => String(t).toLowerCase() === tipo.toLowerCase());
  function ofertaDe(producto) {
    const o = producto?.offers;
    if (!o) return null;
    const lista = Array.isArray(o) ? o : [o];
    return lista.find((x) => x?.price != null || x?.lowPrice != null) ?? null;
  }
  function aNumero2(v) {
    if (typeof v === "number") return Number.isFinite(v) && v > 0 ? v : null;
    if (typeof v !== "string") return null;
    let t = v.trim().replace(/[^\d.,]/g, "");
    if (/,\d{1,2}$/.test(t)) t = t.replace(/\./g, "").replace(",", ".");
    else if (/\.\d{1,2}$/.test(t) && !/\.\d{3}/.test(t)) {
    } else t = t.replace(/[.,]/g, "");
    const n = Number(t);
    return Number.isFinite(n) && n > 0 ? n : null;
  }
  var MONEDAS = { ARS: "ARS", USD: "USD", U$S: "USD", US$: "USD" };
  function fechaRelativa(texto, ahora) {
    const t = texto.toLowerCase();
    const m = t.match(/hace\s+(\d+|una?|unos?|un par de)\s*(minutos?|horas?|d[ií]as?|semanas?|meses|mes|a[ñn]os?)/);
    if (!m) {
      if (/\bayer\b/.test(t)) return { iso: dia(ahora, -1), aproximada: true };
      return null;
    }
    const n = /^\d+$/.test(m[1]) ? Number(m[1]) : 1;
    const u = m[2];
    const dias = u.startsWith("minuto") || u.startsWith("hora") ? 0 : u.startsWith("d") ? n : u.startsWith("semana") ? 7 * n : u.startsWith("mes") ? 30 * n : 365 * n;
    return { iso: dia(ahora, -dias), aproximada: true };
  }
  function dia(base, delta) {
    const d = new Date(base.getTime() + delta * 864e5);
    return d.toISOString().slice(0, 10);
  }
  var EN_LINEA = /* @__PURE__ */ new Set(["A", "B", "I", "U", "EM", "STRONG", "SPAN", "SMALL", "SUP", "SUB", "MARK", "ABBR", "LABEL", "FONT"]);
  var IGNORAR = /* @__PURE__ */ new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "SVG", "HEAD"]);
  function estaTachado(el, doc) {
    const tag = el.tagName.toUpperCase();
    if (tag === "S" || tag === "DEL" || tag === "STRIKE") return true;
    try {
      const estilo = doc.defaultView?.getComputedStyle(el);
      return !!estilo && (estilo.textDecorationLine ?? estilo.textDecoration ?? "").includes("line-through");
    } catch {
      return false;
    }
  }
  function textoPlano(desde, doc, max, raiz0) {
    const salida = [];
    let largo = 0;
    const raiz = raiz0 ?? doc.body;
    if (!raiz) return "";
    const caminar = (n, activo) => {
      for (const hijo of Array.from(n.childNodes)) {
        if (largo >= max) return activo;
        if (!activo) {
          if (hijo === desde) {
            activo = true;
            continue;
          }
          if (hijo.contains(desde)) {
            activo = caminar(hijo, false);
            continue;
          }
          continue;
        }
        if (hijo.nodeType === 3) {
          const t = (hijo.textContent ?? "").replace(/\s+/g, " ");
          salida.push(t);
          largo += t.length;
          continue;
        }
        if (hijo.nodeType !== 1) continue;
        const el = hijo;
        if (IGNORAR.has(el.tagName.toUpperCase())) continue;
        const bloque = !EN_LINEA.has(el.tagName.toUpperCase());
        if (bloque) salida.push("\n");
        if (estaTachado(el, doc)) salida.push(` ${MARCA_TACHADO} `);
        activo = caminar(el, true) || activo;
        if (bloque) salida.push("\n");
      }
      return activo;
    };
    caminar(raiz, desde === null);
    return salida.join("").replace(/[ \t]*\n[ \t\n]*/g, "\n").trim().slice(0, max);
  }
  function textoVisible(doc, max = 6e3, raiz) {
    return textoPlano(null, doc, max, raiz);
  }
  function textoDespuesDelTitulo(doc, tituloEl, raiz, max = 1500) {
    if (!tituloEl) return null;
    return textoPlano(tituloEl, doc, max, raiz);
  }
  var ENCABEZADOS_GENERICOS = /^(notificaciones|marketplace|inicio|messenger|men[uú]|buscar|facebook|instagram|detalles?|descripci[oó]n|informaci[oó]n del vendedor|publicaciones? similares?|sugerencias?|chats?|clasificados|categor[ií]as?|filtros?|contactos?|explorar|reels?|historias?|comentarios?|publicidad|patrocinado|anuncio|sponsored|ver todo|ver m[aá]s)$/i;
  function raizPrincipal(doc, sitio) {
    if (sitio === "marketplace" || sitio === "instagram") {
      const ventanas = Array.from(doc.querySelectorAll('[role="dialog"]')).filter((d) => (d.textContent ?? "").trim().length > 40);
      if (ventanas.length) return ventanas[ventanas.length - 1];
      const main = doc.querySelector('[role="main"]');
      if (main) return main;
    }
    return doc.body;
  }
  function nodoConPrecio(raiz) {
    const doc = raiz.ownerDocument;
    const w = doc.createTreeWalker(
      raiz,
      4
      /* NodeFilter.SHOW_TEXT */
    );
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const t = n.textContent ?? "";
      if (t.trim().length < 60 && leerPrecios(t).base) return n;
    }
    return null;
  }
  function elementoTitulo(doc, sitio, raiz) {
    if (sitio === "marketplace" || sitio === "instagram") {
      const validos = Array.from(raiz.querySelectorAll('h1, h2, h3, [role="heading"]')).filter((e) => {
        const t = (e.textContent ?? "").trim();
        return t.length >= 2 && !ENCABEZADOS_GENERICOS.test(t);
      });
      const precio = nodoConPrecio(raiz);
      if (precio) {
        const antes = validos.filter(
          (e) => e.compareDocumentPosition(precio) & 4
          /* Node.DOCUMENT_POSITION_FOLLOWING */
        );
        if (antes.length) return antes[antes.length - 1];
      }
      return validos[0] ?? null;
    }
    return doc.querySelector("h1");
  }
  function tituloPorTexto(doc, raiz) {
    const lineas = textoPlano(null, doc, 6e3, raiz).split("\n").map((l) => l.trim());
    const i = lineas.findIndex((l) => l.length < 80 && leerPrecios(l).base);
    for (let j = i - 1; j >= 0 && i > 0; j--) {
      const l = lineas[j];
      if (l.length >= 2 && l.length <= 150 && !ENCABEZADOS_GENERICOS.test(l)) return l;
    }
    return null;
  }
  function limpiarTitulo(t) {
    return t.replace(/\s*[-–|]\s*Precio\s+(?:U\$S|USD|\$)\s*[\d.,]+.*$/i, "").replace(/\s*\|\s*[^|]{2,30}$/i, "").trim();
  }
  var SITIOS_DE_PRODUCTO_NUEVO = /(hardgamers|mejorescompras|lowpi|musimundo|cetrogar|garbarino|compumundo|coppel|tiendamia)/i;
  function leerPagina(doc, url, ahora = /* @__PURE__ */ new Date()) {
    const sitio = detectarSitio(url);
    const avisos = [];
    const raiz = raizPrincipal(doc, sitio);
    const tituloEl = elementoTitulo(doc, sitio, raiz);
    const esAplicacion = sitio === "marketplace" || sitio === "instagram";
    const nodos = nodosJsonLd(doc);
    const producto = nodos.find((n) => esTipo(n, "Product")) ?? null;
    const oferta = ofertaDe(producto);
    const meta = (nombre) => doc.querySelector(`meta[property="${nombre}"], meta[name="${nombre}"], meta[itemprop="${nombre}"]`)?.getAttribute("content") ?? null;
    const noGenerico = (t) => t && !ENCABEZADOS_GENERICOS.test(t.trim()) ? t.trim() : null;
    const tituloCrudo = typeof producto?.name === "string" && producto.name.trim() || (esAplicacion ? noGenerico(tituloEl?.textContent) || tituloPorTexto(doc, raiz) : null) || noGenerico(meta("og:title")) || noGenerico(tituloEl?.textContent) || noGenerico(doc.title) || null;
    const titulo = tituloCrudo ? limpiarTitulo(tituloCrudo) : null;
    let precio = null;
    const monedaDe = (c) => MONEDAS[String(c ?? "ARS").toUpperCase()] ?? "ARS";
    const jp = aNumero2(oferta?.price ?? oferta?.lowPrice);
    if (jp !== null) {
      const moneda = monedaDe(oferta.priceCurrency);
      precio = { valor: jp, moneda, texto: String(oferta.price ?? oferta.lowPrice), origen: "json-ld", posibleDolares: false };
    }
    if (!precio) {
      const mp = aNumero2(meta("product:price:amount") ?? meta("og:price:amount") ?? meta("price"));
      if (mp !== null) {
        const moneda = monedaDe(meta("product:price:currency") ?? meta("og:price:currency") ?? meta("priceCurrency"));
        precio = { valor: mp, moneda, texto: String(mp), origen: "meta", posibleDolares: false };
      }
    }
    if (!precio) {
      const cerca2 = textoDespuesDelTitulo(doc, tituloEl, raiz);
      const l = cerca2 ? leerPrecios(cerca2) : null;
      if (l?.base) precio = { valor: l.base.valor, moneda: l.base.moneda, texto: l.base.texto, origen: "cerca-del-titulo", posibleDolares: l.base.posibleDolares };
    }
    const texto = textoVisible(doc, 6e3, raiz);
    if (!precio) {
      const l = leerPrecios(texto);
      if (l.base) precio = { valor: l.base.valor, moneda: l.base.moneda, texto: l.base.texto, origen: "texto", posibleDolares: l.base.posibleDolares };
    }
    if (precio && precio.origen !== "json-ld" && precio.origen !== "meta") avisos.push("precio sacado del texto de la p\xE1gina (menos confiable)");
    if (precio?.posibleDolares) avisos.push("monto bajo con $: podr\xEDan ser d\xF3lares; confirmar");
    if (!precio && /por\s+privado|consult(?:a|ar|á)\b/i.test(texto)) avisos.push('dice "por privado" / consultar: no hay precio');
    let estado = null;
    const cond = String(oferta?.itemCondition ?? producto?.itemCondition ?? "").toLowerCase();
    if (cond.includes("new")) estado = { valor: "nuevo", origen: "json-ld" };
    else if (cond.includes("refurb")) estado = { valor: "reacondicionado", origen: "json-ld" };
    else if (cond.includes("used")) estado = { valor: "usado", origen: "json-ld" };
    if (!estado) {
      const m = texto.match(/(?:Condici\S{1,3}n|Estado)\s*[:\n]?\s*(Nuevo|Usado|Reacondicionado)/i);
      if (m) estado = { valor: m[1].toLowerCase(), origen: "texto de la p\xE1gina" };
    }
    let grado = null;
    const mg = texto.match(/(?:Condici\S{1,3}n|Estado)\s*[:\n]?\s*Usado\s*[-–:]\s*(Como nuevo|Buen estado|Aceptable|Con detalles)/i);
    if (mg) {
      const g = mg[1].toLowerCase();
      grado = g === "como nuevo" ? "como-nuevo" : g === "con detalles" ? "con-detalles" : "buen-estado";
      if (g === "aceptable") avisos.push('grado "Aceptable" tomado como "buen estado" (supuesto)');
    }
    if (!estado && titulo) {
      const e = identificar(titulo).estado;
      if (e) estado = { valor: e, origen: "t\xEDtulo" };
    }
    if (!estado && (sitio === "fravega" || sitio === "megatone" || SITIOS_DE_PRODUCTO_NUEVO.test(url))) {
      estado = { valor: "nuevo", origen: "supuesto: tienda o comparador de productos nuevos" };
      avisos.push("estado supuesto (tienda/comparador): no figuraba en la p\xE1gina");
    }
    let descripcion = null;
    if (esAplicacion && mg) {
      const resto = texto.slice((mg.index ?? 0) + mg[0].length);
      const corte = resto.search(/Ver m[aá]s|Publicidad|Informaci[oó]n del vendedor|La ubicaci[oó]n es aproximada/i);
      const d = (corte === -1 ? resto.slice(0, 300) : resto.slice(0, corte)).replace(/\s+/g, " ").trim();
      if (d.length >= 3) descripcion = d.slice(0, 300);
    }
    let fecha = null;
    const iso = producto?.datePublished ?? (esAplicacion ? null : meta("article:published_time")) ?? raiz.querySelector("time[datetime]")?.getAttribute("datetime");
    if (iso && !Number.isNaN(Date.parse(iso))) fecha = { iso: iso.slice(0, 10), aproximada: false, origen: "dato de la p\xE1gina" };
    if (!fecha) {
      const r = fechaRelativa(texto, ahora);
      if (r) fecha = { ...r, origen: "texto relativo" };
    }
    if (!fecha && sitio === "instagram") avisos.push("no se pudo leer la fecha (en Instagram se exige menos de 30 d\xEDas)");
    if (!fecha && sitio === "marketplace") avisos.push("Marketplace no muestra la fecha de publicaci\xF3n: no se puede aplicar el l\xEDmite de 30 d\xEDas");
    if (texto.includes(MARCA_TACHADO)) avisos.push("hab\xEDa un precio tachado (precio anterior): se ignor\xF3");
    const disp = String(oferta?.availability ?? "").toLowerCase();
    const cerca = (textoDespuesDelTitulo(doc, tituloEl, raiz, 800) ?? texto.slice(0, 800)).toLowerCase();
    const sinStock = /outofstock|soldout|discontinued/.test(disp) || /\bagotado\b|sin stock|no disponible para tu ubicaci/.test(cerca);
    const vendida = /\bvendid[oa]\b|ya no est[aá] disponible/.test(cerca);
    return { sitio, url, titulo, precio, estado, fecha, grado, descripcion, sinStock, vendida, avisos };
  }

  // src/lector/diagnostico.ts
  function camino(el, niveles = 6) {
    const partes = [];
    for (let e = el; e && partes.length < niveles; e = e.parentElement) {
      const rol = e.getAttribute("role");
      const aria = e.getAttribute("aria-label");
      partes.push(e.tagName.toLowerCase() + (rol ? `[role=${rol}]` : "") + (aria ? `[aria-label="${aria.slice(0, 30)}"]` : ""));
    }
    return partes.join(" < ");
  }
  var corto = (t, n = 70) => (t ?? "").replace(/\s+/g, " ").trim().slice(0, n);
  function diagnosticar(doc, url) {
    const L = [];
    const u = new URL(url);
    L.push(`# DIAGN\xD3STICO ${u.hostname}${u.pathname.slice(0, 50)} (versi\xF3n ${true ? "2026-11-16 22:33 UTC \xB7 bf3ec9f" : "pruebas"})`);
    L.push(`document.title: ${corto(doc.title, 120)}`);
    doc.querySelectorAll('meta[property^="og:"], meta[property^="product:"], meta[name="description"]').forEach((m) => L.push(`meta ${m.getAttribute("property") ?? m.getAttribute("name")}: ${corto(m.getAttribute("content"), 100)}`));
    L.push(`JSON-LD: ${doc.querySelectorAll('script[type="application/ld+json"]').length} bloques`);
    const ventanas = Array.from(doc.querySelectorAll('[role="dialog"]'));
    L.push(`role=dialog: ${ventanas.length} (largos de texto: ${ventanas.map((v) => (v.textContent ?? "").length).join(", ")})`);
    L.push(`role=main: ${doc.querySelectorAll('[role="main"]').length}`);
    L.push(`time[datetime]: ${Array.from(doc.querySelectorAll("time[datetime]")).slice(0, 4).map((t) => t.getAttribute("datetime")).join(", ") || "ninguno"}`);
    L.push("## Encabezados (h1, h2, h3, role=heading)");
    Array.from(doc.querySelectorAll('h1, h2, h3, [role="heading"]')).slice(0, 14).forEach((h) => L.push(`- "${corto(h.textContent)}" \u2190 ${camino(h, 5)}`));
    L.push("## Textos que parecen precio ($ / US$ / USD)");
    const w = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
    let n = 0;
    for (let nodo = w.nextNode(); nodo && n < 10; nodo = w.nextNode()) {
      const t = nodo.textContent ?? "";
      if (/(?:U\$S|US\$|USD|\$)\s*\d|\d\s*\$/.test(t) && t.trim().length < 60) {
        L.push(`- "${corto(t, 50)}" \u2190 ${camino(nodo.parentElement, 6)}`);
        n++;
      }
    }
    L.push("## Fragmentos con la palabra Estado / Condici\xF3n / hace / Publicado");
    n = 0;
    const w2 = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
    for (let nodo = w2.nextNode(); nodo && n < 8; nodo = w2.nextNode()) {
      const t = nodo.textContent ?? "";
      if (/^\s*(Estado|Condici\S{1,3}n|Publicad[oa]|hace\s+\d|Hace\s+\d)/.test(t) && t.trim().length < 70) {
        L.push(`- "${corto(t, 60)}" \u2190 ${camino(nodo.parentElement, 4)}`);
        n++;
      }
    }
    const l = leerPagina(doc, url);
    L.push("## Lo que ley\xF3 el lector hoy");
    L.push(`t\xEDtulo: ${l.titulo ?? "\u2014"} | precio: ${l.precio ? l.precio.valor + " " + l.precio.moneda + " (" + l.precio.origen + ")" : "\u2014"} | estado: ${l.estado?.valor ?? "\u2014"} | fecha: ${l.fecha?.iso ?? "\u2014"}`);
    return L.join("\n");
  }

  // src/lector/inyectado-diagnostico.ts
  window.__pjDiag = diagnosticar(document, location.href);
})();
