"use strict";
(() => {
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
  function mismoProducto(objetivo, otra, opciones = {}) {
    const supuestos = [];
    if (!otra.esConsola) return { igual: false, motivo: otra.excluidoPor ?? "no es una consola", detalle: otra.detalle ?? void 0 };
    if (objetivo.familia !== otra.familia) return { igual: false, motivo: "otra familia de consola" };
    if (objetivo.modelo && otra.modelo && otra.modelo !== objetivo.modelo) return { igual: false, motivo: "otro modelo" };
    if (objetivo.modelo && !otra.modelo) supuestos.push("no dice el modelo (se supone " + objetivo.modelo + ")");
    if (!opciones.ignorarEdicion && objetivo.edicion) {
      if (otra.edicion && objetivo.edicion !== otra.edicion) return { igual: false, motivo: "otra edici\xF3n (digital / disco)" };
      if (!otra.edicion) supuestos.push("no dice la edici\xF3n (se supone " + (objetivo.edicion === "digital" ? "digital" : "con disco") + ")");
    }
    if (objetivo.capacidad && otra.capacidad && objetivo.capacidad !== otra.capacidad) return { igual: false, motivo: "otra capacidad" };
    if (!opciones.ignorarPaquete) {
      if (objetivo.joysticks !== otra.joysticks) return { igual: false, motivo: "otra cantidad de joysticks" };
      if (otra.paqueteNoReconocido) return { igual: false, motivo: "paquete no reconocido", detalle: otra.detalle ?? void 0 };
      if (objetivo.paquete.join("|") !== otra.paquete.join("|")) return { igual: false, motivo: "otro paquete de juegos" };
    }
    return supuestos.length ? { igual: true, supuestos } : { igual: true };
  }

  // src/buscador/extractores.ts
  var numero = (v) => {
    if (typeof v === "number") return Number.isFinite(v) && v > 0 ? v : null;
    if (typeof v !== "string") return null;
    const t = v.replace(/[^\d.,]/g, "");
    if (!t) return null;
    const n = /,\d{1,2}$/.test(t) ? Number(t.replace(/\./g, "").replace(",", ".")) : /\.\d{1,2}$/.test(t) && !/\.\d{3}/.test(t) ? Number(t) : Number(t.replace(/[.,]/g, ""));
    return Number.isFinite(n) && n > 0 ? n : null;
  };
  var abs = (href, base) => {
    if (!href) return null;
    if (/^(?:[a-z0-9-]+\.)+[a-z]{2,}\//i.test(href)) href = "https://" + href;
    try {
      return new URL(href, base).toString();
    } catch {
      return null;
    }
  };
  function extraerJsonLd(doc, base) {
    const salida = [];
    const visitar = (n) => {
      if (!n || typeof n !== "object") return;
      if (Array.isArray(n)) return n.forEach(visitar);
      const tipos = [].concat(n["@type"] ?? []).map((t) => String(t).toLowerCase());
      if (tipos.includes("product")) {
        const o = Array.isArray(n.offers) ? n.offers[0] : n.offers;
        const p = numero(o?.price ?? o?.lowPrice);
        if (p && typeof n.name === "string")
          salida.push({
            titulo: n.name,
            precio: p,
            moneda: String(o?.priceCurrency ?? "ARS").toUpperCase() === "USD" ? "USD" : "ARS",
            url: abs(n.url ?? o?.url, base),
            texto: "",
            origen: "json-ld",
            agotado: /outofstock|soldout/i.test(String(o?.availability ?? ""))
          });
      }
      for (const k of ["@graph", "itemListElement", "item", "mainEntity"]) if (n[k]) visitar(n[k]);
    };
    doc.querySelectorAll('script[type="application/ld+json"]').forEach((s) => {
      try {
        visitar(JSON.parse(s.textContent ?? ""));
      } catch {
      }
    });
    return salida;
  }
  function extraerNextData(doc, base) {
    const s = doc.getElementById("__NEXT_DATA__");
    if (!s?.textContent) return [];
    let raiz;
    try {
      raiz = JSON.parse(s.textContent);
    } catch {
      return [];
    }
    const vistos = /* @__PURE__ */ new Set();
    const salida = [];
    const CLAVES_TITULO = ["title", "name", "nombre", "description"];
    const CLAVES_PRECIO = ["salePrice", "price", "precio", "finalPrice", "currentPrice", "listPrice", "amount"];
    const caminar = (n, profundidad) => {
      if (!n || typeof n !== "object" || profundidad > 14) return;
      if (Array.isArray(n)) {
        n.forEach((x) => caminar(x, profundidad + 1));
        return;
      }
      const titulo = CLAVES_TITULO.map((k) => n[k]).find((v) => typeof v === "string" && v.length > 8);
      const precio = CLAVES_PRECIO.map((k) => numero(n[k])).find((v) => v !== null && v !== void 0);
      if (titulo && precio) {
        const clave = `${titulo}|${precio}`;
        if (!vistos.has(clave)) {
          vistos.add(clave);
          salida.push({ titulo, precio, moneda: "ARS", url: abs(n.url ?? n.slug ?? n.link, base), texto: "", origen: "next-data" });
        }
      }
      for (const v of Object.values(n)) caminar(v, profundidad + 1);
    };
    caminar(raiz, 0);
    return salida;
  }
  function extraerTarjetasML(doc, base) {
    const tarjetas = Array.from(doc.querySelectorAll("li.ui-search-layout__item, .poly-card, div.ui-search-result__wrapper"));
    const salida = [];
    for (const t of tarjetas) {
      const a = t.querySelector("a.poly-component__title, a.ui-search-link, h2 a, h3 a, .ui-search-item__title a");
      const titulo = (a?.textContent ?? t.querySelector(".poly-component__title, .ui-search-item__title")?.textContent ?? "").trim();
      const fr = Array.from(t.querySelectorAll(".andes-money-amount")).find((m) => !m.classList.contains("andes-money-amount--previous") && !m.closest(".andes-money-amount--previous, .poly-component__installments, .ui-search-installments"));
      const entero = fr?.querySelector(".andes-money-amount__fraction")?.textContent ?? "";
      const centavos = fr?.querySelector(".andes-money-amount__cents")?.textContent ?? "";
      const precio = numero(entero.replace(/\./g, "") + (centavos ? "." + centavos : ""));
      if (!titulo || !precio) continue;
      const dolar = (fr?.querySelector(".andes-money-amount__currency-symbol")?.textContent ?? "").includes("U");
      salida.push({ titulo, precio, moneda: dolar ? "USD" : "ARS", url: abs(a?.getAttribute("href"), base), texto: (t.textContent ?? "").replace(/\s+/g, " ").slice(0, 300), origen: "tarjetas-ml" });
    }
    return salida;
  }
  function extraerTarjetasMegatone(doc, base) {
    const salida = [];
    const agregarItem = (titulo, precio, href, texto) => {
      if (!titulo || !precio) return;
      salida.push({ titulo, precio, moneda: "ARS", url: abs(href, base), texto: texto.replace(/\s+/g, " ").slice(0, 300), origen: "tarjetas-megatone" });
    };
    doc.querySelectorAll('a[class~="producto"]').forEach((a) => {
      const titulo = (a.querySelector(".nombre h3, h3")?.textContent ?? "").replace(/\s+/g, " ").trim();
      const el = a.querySelector(".precios .promocional") ?? a.querySelector(".precios .lista");
      agregarItem(titulo, numero(el?.textContent ?? ""), a.getAttribute("href"), a.textContent ?? "");
    });
    if (salida.length) return salida;
    doc.querySelectorAll("h3.Nombre").forEach((n) => {
      const precioEl = n.parentElement?.querySelector(".Precio");
      const a = n.closest("a") ?? n.parentElement?.querySelector("a");
      agregarItem((n.textContent ?? "").trim(), numero(precioEl?.textContent ?? ""), a?.getAttribute("href"), n.parentElement?.textContent ?? "");
    });
    return salida;
  }
  function extraerTarjetasFravega(doc, base) {
    const salida = [];
    const todos = elementosDePrecio(doc);
    doc.querySelectorAll('[data-test-id="product-price"]').forEach((bloque) => {
      const a = bloque.closest("a[href]");
      const tarjeta = bloque.closest("article") ?? a ?? bloque.parentElement;
      if (!tarjeta) return;
      const candidatos = todos.filter((e) => bloque.contains(e) && !esSinImpuestos(e));
      const precio = candidatos.map((e) => numero(e.textContent ?? "")).filter((n) => n !== null).sort((x, y) => x - y)[0];
      const titulo = tituloDeTarjeta(tarjeta, a ?? tarjeta);
      if (!precio || titulo.length < 8) return;
      salida.push({ titulo: titulo.slice(0, 200), precio, moneda: "ARS", url: abs(a?.getAttribute("href"), base), texto: (tarjeta.textContent ?? "").replace(/\s+/g, " ").slice(0, 300), origen: "tarjetas-fravega" });
    });
    return salida;
  }
  var RE_PRECIO_EXACTO = /^(?:U\$S|US\$|USD|\$)\s*\d{1,3}(?:[.\s]\d{3})+(?:,\d{1,2})?$|^(?:U\$S|US\$|USD|\$)\s*\d{4,9}$/;
  function elementosDePrecio(doc) {
    const salida = [];
    doc.body.querySelectorAll("*").forEach((el) => {
      if (["SCRIPT", "STYLE", "NOSCRIPT"].includes(el.tagName)) return;
      const t = (el.textContent ?? "").replace(/\s+/g, " ").trim();
      if (t.length > 22 || !RE_PRECIO_EXACTO.test(t)) return;
      if (Array.from(el.children).some((h) => RE_PRECIO_EXACTO.test((h.textContent ?? "").replace(/\s+/g, " ").trim()))) return;
      salida.push(el);
    });
    return salida;
  }
  var CLASE_ANTERIOR = /(?:^|[\s_-])(?:old|previous|before|antes|strike|strikethrough|tachad[oa]|list-?price)(?:$|[\s_-])/i;
  function esAnterior(el) {
    let e = el;
    for (let i = 0; e && i < 4; i++, e = e.parentElement) {
      if (["S", "DEL", "STRIKE"].includes(e.tagName)) return true;
      if (CLASE_ANTERIOR.test(typeof e.className === "string" ? e.className : "")) return true;
    }
    return false;
  }
  function tituloDeTarjeta(tarjeta, ancla) {
    const limpio = (t) => (t ?? "").replace(/\s+/g, " ").trim();
    const h = limpio(tarjeta.querySelector("h1,h2,h3,h4")?.textContent);
    if (h.length >= 8) return h;
    const hojas = Array.from(tarjeta.querySelectorAll("*")).filter((e) => e.children.length === 0);
    const hoja = hojas.map((e) => limpio(e.textContent)).find((t) => t.length >= 12 && t.length <= 180 && !/[$]\s?\d/.test(t) && !/^(vendido por|env[ií]o|llega|retir|\d+% ?off|precio s|cuotas?)/i.test(t));
    return hoja ?? limpio(ancla.textContent).slice(0, 120);
  }
  function extraerGenerico(doc, base) {
    const porTarjeta = /* @__PURE__ */ new Map();
    for (const p of elementosDePrecio(doc)) {
      if (esAnterior(p)) continue;
      let tarjeta = p.parentElement;
      let ancla = null;
      for (let n = 0; tarjeta && n < 9; n++, tarjeta = tarjeta.parentElement) {
        ancla = Array.from(tarjeta.querySelectorAll("a[href]")).find((a) => (a.textContent ?? "").trim().length >= 12) ?? null;
        if (ancla) break;
      }
      if (!tarjeta || !ancla) continue;
      const actuales = elementosDePrecioEn(tarjeta).filter((e) => !esAnterior(e));
      if (actuales.length > 3) continue;
      if (!porTarjeta.has(tarjeta)) {
        const candidatos = actuales.filter((e) => !esCuotaTexto(e) && !esSinImpuestos(e));
        const elegido = candidatos.sort((a, b) => (numero(a.textContent ?? "") ?? Infinity) - (numero(b.textContent ?? "") ?? Infinity))[0];
        if (elegido) porTarjeta.set(tarjeta, { precio: elegido });
      }
    }
    const vistos = /* @__PURE__ */ new Set();
    const salida = [];
    for (const [tarjeta, { precio }] of porTarjeta) {
      const ancla = Array.from(tarjeta.querySelectorAll("a[href]")).find((a) => (a.textContent ?? "").trim().length >= 12);
      const titulo = tituloDeTarjeta(tarjeta, ancla);
      const txt = (precio.textContent ?? "").replace(/\s+/g, " ").trim();
      const n = numero(txt);
      if (!n || titulo.length < 8) continue;
      const clave = `${titulo}|${n}`;
      if (vistos.has(clave)) continue;
      vistos.add(clave);
      salida.push({
        titulo: titulo.slice(0, 200),
        precio: n,
        moneda: /^(U\$S|US\$|USD)/i.test(txt) ? "USD" : "ARS",
        url: abs(ancla.getAttribute("href"), base),
        texto: (tarjeta.textContent ?? "").replace(/\s+/g, " ").slice(0, 300),
        origen: "tarjetas-genericas"
      });
    }
    return salida;
  }
  function elementosDePrecioEn(raiz) {
    return elementosDePrecio(raiz.ownerDocument).filter((e) => raiz.contains(e));
  }
  var esSinImpuestos = (el) => /s\/\s?imp|sin impuestos/i.test((el.parentElement?.textContent ?? "").slice(0, 80));
  function esCuotaTexto(el) {
    const cont2 = el.parentElement?.textContent ?? "";
    const mio = el.textContent ?? "";
    const i = cont2.indexOf(mio);
    if (i < 0) return false;
    const antes = cont2.slice(Math.max(0, i - 45), i);
    const despues = cont2.slice(i + mio.length, i + mio.length + 18);
    return /cuotas?\s*(?:sin inter[eé]s\s*)?(?:de|x)?\s*$/i.test(antes) || /\bx\s?\d{1,2}\s*$/i.test(antes) || /^\s*(?:por mes|\/\s?mes|c\/u)/i.test(despues);
  }
  function objetosJson(texto, maxObjetos = 12) {
    const salida = [];
    let i = 0;
    const tope = Math.min(texto.length, 4e6);
    while (i < tope && salida.length < maxObjetos) {
      const ini = texto.indexOf("{", i);
      if (ini === -1) break;
      let prof = 0, enCad = false, esc2 = false, fin = -1;
      for (let j = ini; j < tope; j++) {
        const c = texto[j];
        if (enCad) {
          if (esc2) esc2 = false;
          else if (c === "\\") esc2 = true;
          else if (c === '"') enCad = false;
          continue;
        }
        if (c === '"') enCad = true;
        else if (c === "{") prof++;
        else if (c === "}" && --prof === 0) {
          fin = j;
          break;
        }
      }
      if (fin === -1) break;
      if (fin - ini > 2e3) {
        try {
          salida.push(JSON.parse(texto.slice(ini, fin + 1)));
        } catch {
        }
      }
      i = fin + 1;
    }
    return salida;
  }
  function literalesGrandes(texto, minimo = 3e3) {
    const salida = [];
    const tope = Math.min(texto.length, 4e6);
    let i = 0;
    while (i < tope) {
      const ini = texto.indexOf('"', i);
      if (ini === -1) break;
      let j = ini + 1, esc2 = false;
      for (; j < tope; j++) {
        const c = texto[j];
        if (esc2) {
          esc2 = false;
          continue;
        }
        if (c === "\\") esc2 = true;
        else if (c === '"') break;
      }
      if (j >= tope) break;
      if (j - ini > minimo) {
        try {
          salida.push(JSON.parse(texto.slice(ini, j + 1)));
        } catch {
        }
      }
      i = j + 1;
    }
    return salida;
  }
  function preciosDeLaTarjeta(ventana) {
    const vistos = /* @__PURE__ */ new Set();
    const salida = [];
    for (const m of ventana.matchAll(/"current_price":\{"value":(\d+(?:\.\d+)?),"currency":"([A-Za-z]+)"/g)) {
      const valor = Number(m[1]);
      if (!valor || vistos.has(valor)) continue;
      vistos.add(valor);
      salida.push({ valor, moneda: /^u/i.test(m[2]) ? "USD" : "ARS" });
    }
    return salida;
  }
  function extraerPolycardsPorTexto(texto, base) {
    const salida = [];
    const vistos = /* @__PURE__ */ new Set();
    const marcas = Array.from(texto.matchAll(/"type":"title","id":"title","title":\{"text":"((?:[^"\\]|\\.)*)"/g));
    marcas.forEach((m, k) => {
      const i = m.index ?? 0;
      const hasta = Math.min(marcas[k + 1]?.index ?? texto.length, i + 9e3);
      const ventana = texto.slice(i, hasta);
      const mp = ventana.match(/"current_price":\{"value":(\d+(?:\.\d+)?),"currency":"([A-Za-z]+)"/);
      if (!mp) return;
      let titulo = m[1];
      try {
        titulo = JSON.parse(`"${m[1]}"`);
      } catch {
      }
      const antes = texto.slice(Math.max(0, i - 7e3), i);
      const posMeta = antes.lastIndexOf('"metadata":{');
      const mu = posMeta >= 0 ? antes.slice(posMeta, posMeta + 2500).match(/"url":"((?:[^"\\]|\\.)*)"/) : null;
      let url = null;
      if (mu) {
        try {
          url = JSON.parse(`"${mu[1]}"`);
        } catch {
          url = mu[1];
        }
      }
      const todos = preciosDeLaTarjeta(ventana);
      const mc = ventana.match(/"item_condition":\{"text":"((?:[^"\\]|\\.)*)"/);
      const condicion = (mc?.[1] ?? "").toLowerCase();
      todos.forEach((pr, idx) => {
        const clave = `${titulo}|${pr.valor}`;
        if (titulo.length < 8 || vistos.has(clave)) return;
        vistos.add(clave);
        salida.push({
          titulo: String(titulo).slice(0, 200),
          precio: pr.valor,
          moneda: pr.moneda,
          url: abs(url, base),
          texto: `${ventana.slice(0, 1500).toLowerCase()} condicion:${condicion || "nuevo"} ${idx > 0 ? "otra-opcion " : ""}${String(url ?? "").toLowerCase()}`,
          origen: "json-embebido"
        });
      });
    });
    return salida;
  }
  function extraerJsonEmbebido(doc, base) {
    const salida = [];
    const vistos = /* @__PURE__ */ new Set();
    const agregar = (titulo, precio, moneda, url, texto) => {
      if (!precio || titulo.length < 8) return;
      const clave = `${titulo}|${precio}`;
      if (vistos.has(clave)) return;
      vistos.add(clave);
      salida.push({ titulo: titulo.slice(0, 200), precio, moneda, url: abs(url, base), texto: texto.slice(0, 300), origen: "json-embebido" });
    };
    const monto = (o) => {
      const v = numero(o?.value ?? o?.amount ?? o);
      return { v, m: String(o?.currency ?? o?.currency_id ?? "ARS").toUpperCase().startsWith("U") ? "USD" : "ARS" };
    };
    const caminar = (n, prof) => {
      if (!n || typeof n !== "object" || prof > 40) return;
      if (Array.isArray(n)) {
        n.forEach((x) => caminar(x, prof + 1));
        return;
      }
      if (Array.isArray(n.components)) {
        const tit = n.components.find((c) => c?.type === "title");
        const pre = n.components.find((c) => c?.type === "price");
        const titulo = tit?.title?.text ?? tit?.text ?? "";
        const cur = pre?.price?.current_price ?? pre?.current_price ?? pre?.price;
        const { v, m } = monto(cur);
        if (titulo && v) {
          const crudo = JSON.stringify(n.components);
          const cond = crudo.match(/"item_condition":\{"text":"([^"]*)"/)?.[1]?.toLowerCase() ?? "nuevo";
          const url = n.metadata?.url ?? n.url ?? null;
          agregar(String(titulo), v, m, url, `${crudo.toLowerCase().slice(0, 1500)} condicion:${cond}`);
          for (const pr of preciosDeLaTarjeta(crudo)) agregar(String(titulo), pr.valor, pr.moneda, url, `${crudo.toLowerCase().slice(0, 1500)} condicion:${cond} otra-opcion`);
        }
      } else {
        const titulo = [n.title, n.name].find((x) => typeof x === "string" && x.length >= 8) ?? (typeof n.title?.text === "string" ? n.title.text : "");
        const p = n.current_price ?? n.sale_price ?? n.price;
        if (titulo && p !== void 0 && p !== null && typeof p !== "string") {
          const { v, m } = monto(p);
          if (v) agregar(String(titulo), v, m, n.permalink ?? n.url ?? n.link ?? null, JSON.stringify(n).slice(0, 300).toLowerCase());
        }
      }
      for (const v of Object.values(n)) caminar(v, prof + 1);
    };
    doc.querySelectorAll("script:not([src])").forEach((s) => {
      const t = s.textContent ?? "";
      if (t.length < 5e3 || /application\/ld\+json/.test(s.getAttribute("type") ?? "")) return;
      const fuentes = [t, ...literalesGrandes(t)];
      for (const fuente of fuentes) objetosJson(fuente).forEach((o) => caminar(o, 0));
      if (salida.length < 3) for (const fuente of fuentes) for (const i of extraerPolycardsPorTexto(fuente, base)) agregar(i.titulo, i.precio, i.moneda, i.url, i.texto);
    });
    return salida;
  }
  function extraerTodo(doc, base) {
    const capas = {
      "json-ld": extraerJsonLd(doc, base),
      "next-data": extraerNextData(doc, base),
      "tarjetas-ml": extraerTarjetasML(doc, base),
      "tarjetas-megatone": extraerTarjetasMegatone(doc, base),
      "tarjetas-fravega": extraerTarjetasFravega(doc, base),
      "tarjetas-genericas": extraerGenerico(doc, base),
      "json-embebido": extraerJsonEmbebido(doc, base)
    };
    const probadas = Object.fromEntries(Object.entries(capas).map(([k, v]) => [k, v.length]));
    const orden = ["json-embebido", "tarjetas-fravega", "tarjetas-megatone", "tarjetas-ml", "json-ld", "tarjetas-genericas", "next-data"];
    const elegida = orden.find((k) => capas[k].length >= 3) ?? orden.sort((a, b) => capas[b].length - capas[a].length)[0];
    return { items: capas[elegida] ?? [], capa: capas[elegida]?.length ? elegida : null, probadas };
  }
  function detectarBloqueo(html, status) {
    if (status === 403 || status === 429) return `la fuente respondi\xF3 ${status} (acceso bloqueado)`;
    if (/suspicious-traffic|account-verification|gz-account-verification/i.test(html)) return "Mercado Libre mostr\xF3 una pantalla de verificaci\xF3n (tr\xE1fico sospechoso)";
    if (/captcha|are you a robot|verificaci[oó]n de seguridad/i.test(html.slice(0, 2e4)) && html.length < 6e4) return "la fuente pidi\xF3 un captcha o verificaci\xF3n";
    if (/\/login|iniciar sesi[oó]n/i.test(html.slice(0, 3e3)) && html.length < 3e4) return "la fuente pidi\xF3 iniciar sesi\xF3n";
    return null;
  }
  function trazaGenerico(doc) {
    const L = [];
    const precios = elementosDePrecio(doc);
    L.push(`precios "solo precio" encontrados: ${precios.length}`);
    precios.slice(0, 4).forEach((p, n) => {
      const partes = [`#${n + 1} "${(p.textContent ?? "").trim()}"`, `anterior=${esAnterior(p)}`];
      let t = p.parentElement;
      let nivel = 0;
      let ancla = null;
      for (; t && nivel < 9; nivel++, t = t.parentElement) {
        ancla = Array.from(t.querySelectorAll("a[href]")).find((a) => (a.textContent ?? "").trim().length >= 12) ?? null;
        if (ancla) break;
      }
      partes.push(ancla ? `ancla a ${nivel} niveles ("${(ancla.textContent ?? "").trim().slice(0, 30)}")` : "SIN ancla con texto en 9 niveles");
      if (t) partes.push(`precios en esa tarjeta=${elementosDePrecio(doc).filter((e) => t.contains(e)).length}`);
      L.push(partes.join(" | "));
    });
    return L;
  }

  // src/buscador/buscador.ts
  var guiones = (q) => q.trim().toLowerCase().replace(/\s+/g, "-");
  var mas = (q) => encodeURIComponent(q.trim());
  var FUENTES = [
    {
      id: "ml",
      nombre: "Mercado Libre",
      origenes: ["https://listado.mercadolibre.com.ar/*", "https://www.mercadolibre.com.ar/*"],
      url: (q) => `https://listado.mercadolibre.com.ar/${guiones(q)}`,
      vendedor: "mercado-libre",
      fuente: "mercado-libre",
      estadoPorDefecto: "nuevo",
      vendeUsados: true,
      busquedaAmplia: true
    },
    {
      id: "fravega",
      nombre: "Fr\xE1vega",
      origenes: ["https://www.fravega.com/*"],
      url: (q) => `https://www.fravega.com/l/?keyword=${mas(q)}`,
      vendedor: "tienda-grande",
      fuente: "tienda",
      estadoPorDefecto: "nuevo",
      vendeUsados: false,
      busquedaAmplia: true
    },
    {
      id: "megatone",
      nombre: "Megatone",
      origenes: ["https://www.megatone.net/*"],
      url: (q) => `https://www.megatone.net/resultados-busqueda/?q=${mas(q)}`,
      vendedor: "tienda-grande",
      fuente: "tienda",
      estadoPorDefecto: "nuevo",
      vendeUsados: false
    },
    {
      id: "hardgamers",
      nombre: "HardGamers (secundaria)",
      origenes: ["https://www.hardgamers.com.ar/*"],
      url: (q) => `https://www.hardgamers.com.ar/search?q=${mas(q)}`,
      vendedor: "tienda-grande",
      fuente: "otra",
      estadoPorDefecto: "nuevo",
      secundaria: true,
      vendeUsados: false
    }
  ];
  var JUEGO_EN_BUSCADOR = { "astro-bot": "astro bot", "gran-turismo-7": "gran turismo", fortnite: "fortnite", "spider-man": "spiderman", "god-of-war": "god of war", "call-of-duty": "call of duty", "ea-fc": "fc", forza: "forza", minecraft: "minecraft" };
  function consultaAmplia(f) {
    const base = consultaDeFicha(f);
    const edicion = f.edicion === "digital" ? "digital" : "";
    const juegos = f.paquete.map((j) => JUEGO_EN_BUSCADOR[j]).filter(Boolean);
    return [base, edicion, ...juegos].filter(Boolean).join(" ");
  }
  function fuentesParaEstado(fuentes, estado) {
    if (estado === "nuevo") return { consultar: fuentes, omitidas: [] };
    return { consultar: fuentes.filter((f) => f.vendeUsados), omitidas: fuentes.filter((f) => !f.vendeUsados) };
  }
  function consultaDeFicha(f) {
    const base = f.familia === "ps5" ? "ps5" : f.familia === "xbox-series" ? "xbox series" : f.familia === "switch2" ? "nintendo switch 2" : f.familia === "switch" ? "nintendo switch" : "";
    const modelo = f.modelo && !["standard", "original"].includes(f.modelo) ? f.modelo : "";
    return [base, modelo].filter(Boolean).join(" ");
  }
  async function htmlPorFetch(url) {
    const r = await fetch(url, { credentials: "include", redirect: "follow" });
    return { html: await r.text(), status: r.status, urlFinal: r.url };
  }
  var esperar = (ms) => new Promise((r) => setTimeout(r, ms));
  async function htmlPorPestana(url) {
    const origen = await chrome.windows.getCurrent().catch(() => void 0);
    const ventana = await chrome.windows.create({ url, type: "popup", focused: true, width: 1100, height: 800 });
    const tabId = ventana.tabs?.[0]?.id;
    if (tabId === void 0 || ventana.id === void 0) throw new Error("no pude abrir la ventana de consulta");
    try {
      let ultimoError = "";
      for (let t = 0; t < 18e3; t += 700) {
        await esperar(700);
        try {
          const [c] = await chrome.scripting.executeScript({ target: { tabId }, func: () => ({ estado: document.readyState, precios: (document.body?.innerText.match(/\$\s?\d/g) ?? []).length }) });
          const r = c?.result;
          if (r && r.estado !== "loading" && r.precios >= 6) break;
        } catch (e) {
          ultimoError = String(e.message ?? e);
        }
      }
      try {
        const [res] = await chrome.scripting.executeScript({ target: { tabId }, func: () => ({ html: document.documentElement.outerHTML, url: location.href }) });
        const r = res?.result;
        return { html: String(r?.html ?? ""), status: 200, urlFinal: r?.url };
      } catch (e) {
        throw new Error(`no pude leer la ventana (${String(e.message ?? e)}${ultimoError ? "; antes: " + ultimoError : ""})`);
      }
    } finally {
      void chrome.windows.remove(ventana.id).catch(() => void 0);
      if (origen?.id !== void 0) void chrome.windows.update(origen.id, { focused: true }).catch(() => void 0);
    }
  }
  async function consultarFuente(f, consulta, modo) {
    const primero = await consultarUnaVez(f, consulta, modo);
    if (primero.ok || modo !== "fetch" || typeof chrome === "undefined" || !chrome.windows?.create) return primero;
    const reintento = await consultarUnaVez(f, consulta, "pestana");
    return {
      ...reintento,
      ms: primero.ms + reintento.ms,
      motivo: reintento.ok ? void 0 : `${reintento.motivo ?? "sin productos"} (directo: ${primero.motivo ?? "sin productos"})`,
      reintentoEnPestana: true
    };
  }
  async function consultarUnaVez(f, consulta, modo) {
    const url = f.url(consulta);
    const t0 = performance.now();
    try {
      const { html, status, urlFinal } = modo === "fetch" ? await htmlPorFetch(url) : await htmlPorPestana(url);
      const ms = performance.now() - t0;
      const bloqueo = detectarBloqueo(html, status);
      if (bloqueo) return { fuente: f, ok: false, motivo: bloqueo, ms, status, bytes: html.length, url, urlFinal, html, items: [] };
      const doc = new DOMParser().parseFromString(html, "text/html");
      const extraccion = extraerTodo(doc, url);
      return { fuente: f, ok: extraccion.items.length > 0, motivo: extraccion.items.length ? void 0 : status >= 400 ? `respondi\xF3 ${status}` : "la p\xE1gina no trajo productos que pueda leer", ms, status, bytes: html.length, url, urlFinal, html, extraccion, items: extraccion.items };
    } catch (e) {
      return { fuente: f, ok: false, motivo: String(e.message ?? e), ms: performance.now() - t0, url, items: [] };
    }
  }
  async function consultarTodas(fuentes, consulta, modo, amplia) {
    return Promise.all(fuentes.map((f) => consultarFuente(f, f.busquedaAmplia && amplia ? amplia : consulta, modo)));
  }
  function aPublicaciones(m) {
    return m.items.map((i) => {
      const t = identificar(i.titulo);
      const texto = i.texto.toLowerCase();
      const cond = texto.match(/condicion:(\S+)/)?.[1];
      const deTarjeta = cond === "usado" ? "usado" : cond?.startsWith("reacondicionad") ? "reacondicionado" : cond === "nuevo" ? "nuevo" : null;
      const estado = deTarjeta ?? t.estado ?? (/\busado\b/.test(texto) ? "usado" : /reacondicionad/.test(texto) ? "reacondicionado" : m.fuente.estadoPorDefecto);
      return {
        titulo: i.titulo,
        precio: i.precio,
        moneda: i.moneda,
        tipoPrecio: "contado",
        fuente: m.fuente.fuente,
        vendedor: m.fuente.vendedor,
        hayStock: !i.agotado && !/agotado|sin stock/.test(texto),
        fecha: null,
        estado,
        .../\botra-opcion\b/.test(texto) ? { otraOpcion: true } : {}
      };
    });
  }

  // src/calculo/calculo.ts
  function mediana(precios) {
    if (precios.length === 0) return null;
    const orden = [...precios].sort((a, b) => a - b);
    const medio = Math.floor(orden.length / 2);
    return orden.length % 2 === 1 ? orden[medio] : (orden[medio - 1] + orden[medio]) / 2;
  }
  function semaforo(precioVisto, medianaPrecios) {
    const diferencia = (precioVisto - medianaPrecios) / medianaPrecios;
    if (diferencia < -0.1) return "barato";
    if (diferencia <= 0.05) return "justo";
    if (diferencia <= 0.15) return "amarillo";
    return "caro";
  }
  function confianza(cantidadPrecios) {
    if (cantidadPrecios >= 8) return "muy-confiable";
    if (cantidadPrecios >= 3) return "orientativo";
    return "pocos-datos";
  }
  function formatoPesos(valor) {
    return "$ " + Math.round(valor).toLocaleString("es-AR");
  }

  // src/calculo/filtro.ts
  var UMBRAL_DESACUERDO_CANALES = 0.2;
  var MINIMO_POR_CANAL = 2;
  var MS_DIA = 864e5;
  var DIAS_MAXIMOS_REDES = 30;
  function diasEntre(desde, hasta) {
    return Math.floor((Date.parse(hasta) - Date.parse(desde)) / MS_DIA);
  }
  function calcular(publicaciones, op) {
    const estadoBuscado = op.estadoBuscado ?? "nuevo";
    const usadas = [];
    const descartadas = [];
    let precioVisto = null;
    for (const p of publicaciones) {
      const avisos = [];
      let precioPesos = p.precio;
      let sinCotizacion = false;
      if (p.moneda === "USD") {
        if (op.cotizacionDolar === null) sinCotizacion = true;
        else precioPesos = p.precio * op.cotizacionDolar;
      }
      if (p.esLaVista && !sinCotizacion) precioVisto = precioPesos;
      const descartar = (motivo, detalle) => descartadas.push({ publicacion: p, motivo, detalle });
      if (!p.esLaVista) {
        const mismo = mismoProducto(op.objetivo, identificar(p.titulo), op.opcionesComparacion);
        if (!mismo.igual) {
          descartar(mismo.motivo ?? "otro producto", mismo.detalle);
          continue;
        }
        avisos.push(...mismo.supuestos ?? []);
        const estado = p.estado ?? identificar(p.titulo).estado;
        if (!estado) {
          descartar("no dice si es nuevo o usado");
          continue;
        }
        if (estado === "reacondicionado") {
          descartar("reacondicionado (se compara por separado)");
          continue;
        }
        if (estado !== estadoBuscado) {
          descartar(`es ${estado} (est\xE1s buscando ${estadoBuscado})`);
          continue;
        }
        if (estadoBuscado === "usado") {
          const grado = p.gradoUsado ?? identificar(p.titulo).gradoUsado;
          if (grado === "con-detalles") {
            descartar("usado con detalles o fallas (se excluye)");
            continue;
          }
          if (!grado) avisos.push("usado sin dato del grado de estado");
          else avisos.push(`usado: ${grado === "como-nuevo" ? "como nuevo" : "buen estado"}`);
        }
        if (!p.hayStock) {
          descartar("agotado");
          continue;
        }
        if (p.noDisponibleUbicacion) {
          descartar("no disponible para tu ubicaci\xF3n");
          continue;
        }
        if (p.vendida) {
          descartar("marcada como vendida");
          continue;
        }
        if (p.tipoPrecio === "efectivo") {
          descartar("precio solo en efectivo (no cuenta)");
          continue;
        }
        if (p.tipoPrecio === "sin-impuestos") {
          descartar("precio sin impuestos nacionales (se ignora)");
          continue;
        }
        if (p.tipoPrecio === "cuotas") {
          descartar("es el valor de una cuota, no el precio total");
          continue;
        }
        if (p.fuente === "instagram" || p.fuente === "marketplace") {
          if (p.fecha) {
            const dias = diasEntre(p.fecha, op.hoy);
            if (dias > DIAS_MAXIMOS_REDES) {
              descartar(`publicaci\xF3n de hace ${dias} d\xEDas (m\xE1ximo ${DIAS_MAXIMOS_REDES})`);
              continue;
            }
          } else {
            avisos.push("sin fecha: no se pudo comprobar que tenga menos de 30 d\xEDas");
          }
        }
      }
      if (sinCotizacion) {
        descartar("est\xE1 en d\xF3lares y no hay cotizaci\xF3n del d\xF3lar");
        continue;
      }
      if (p.tipoPrecio === "lista") avisos.push("precio de lista (no hab\xEDa precio por transferencia)");
      if (p.tipoPrecio === "transferencia") avisos.push("precio por transferencia");
      usadas.push({ publicacion: p, precioPesos, avisos });
    }
    const todos = usadas.map((u) => u.precioPesos);
    const porVendedor = {};
    for (const v of ["tienda-grande", "mercado-libre", "importador", "informal"]) {
      const lista = usadas.filter((u) => u.publicacion.vendedor === v).map((u) => u.precioPesos);
      const m = mediana(lista);
      if (m !== null) porVendedor[v] = { mediana: m, cantidad: lista.length };
    }
    let nivel = confianza(todos.length);
    let bajoPorFaltaDeGrado = false;
    if (estadoBuscado === "usado" && usadas.length > 0) {
      const sinGrado = usadas.filter((u) => u.avisos.some((a) => a.includes("sin dato del grado"))).length;
      if (sinGrado > usadas.length / 2) {
        bajoPorFaltaDeGrado = true;
        nivel = nivel === "muy-confiable" ? "orientativo" : "pocos-datos";
      }
    }
    const med = mediana(todos);
    let bajoPorSupuestos = false;
    if (usadas.length > 0 && usadas.filter((u) => u.avisos.some((a) => a.startsWith("no dice"))).length > usadas.length / 2) {
      bajoPorSupuestos = true;
      nivel = nivel === "muy-confiable" ? "orientativo" : "pocos-datos";
    }
    let desacuerdoCanales = null;
    const ml = porVendedor["mercado-libre"], tg = porVendedor["tienda-grande"];
    if (ml && tg && ml.cantidad >= MINIMO_POR_CANAL && tg.cantidad >= MINIMO_POR_CANAL) {
      const dif = Math.max(ml.mediana, tg.mediana) / Math.min(ml.mediana, tg.mediana) - 1;
      if (dif > UMBRAL_DESACUERDO_CANALES) {
        desacuerdoCanales = { mercadoLibre: ml, tiendas: tg, diferencia: dif };
        if (nivel === "muy-confiable") nivel = "orientativo";
      }
    }
    const hayNumero = nivel !== "pocos-datos" && med !== null;
    return {
      usadas,
      descartadas,
      medianaGeneral: hayNumero ? med : null,
      medianaPorVendedor: porVendedor,
      cantidad: todos.length,
      confianza: nivel,
      estadoBuscado,
      bajoPorFaltaDeGrado,
      bajoPorSupuestos,
      semaforo: hayNumero && !desacuerdoCanales && precioVisto !== null ? semaforo(precioVisto, med) : null,
      precioVisto,
      desacuerdoCanales
    };
  }
  var NIVELES = [
    { id: 0, nombre: "exacto", descripcion: "mismo modelo, edici\xF3n y paquete de juegos", opciones: {} },
    { id: 1, nombre: "misma consola y edici\xF3n", descripcion: "misma consola y edici\xF3n, CUALQUIER paquete de juegos", opciones: { ignorarPaquete: true } },
    { id: 2, nombre: "la consola en s\xED", descripcion: "misma consola, cualquier edici\xF3n y paquete de juegos", opciones: { ignorarPaquete: true, ignorarEdicion: true } }
  ];
  var MINIMO_PRECIOS = 3;
  function calcularEscalonado(publicaciones, op) {
    const intentos = [];
    let ultimo = null;
    for (const n2 of NIVELES) {
      const r2 = calcular(publicaciones, { ...op, opcionesComparacion: n2.opciones });
      intentos.push({ nivel: n2, cantidad: r2.cantidad });
      ultimo = { r: r2, n: n2 };
      if (r2.cantidad >= MINIMO_PRECIOS) break;
    }
    const { r, n } = ultimo;
    const confianzaFinal = n.id > 0 && r.confianza === "muy-confiable" ? "orientativo" : r.confianza;
    return { ...r, confianza: confianzaFinal, nivel: n, intentos };
  }

  // src/buscador/diagnostico.ts
  function limpiar(t) {
    return t.replace(/"(?:cookies|headers)"\s*:\s*\{[^}]*\}/gi, '"$1":"[borrado]"').replace(/"(?:orguseridp|user_?id|userid|_d2id|_fbp|_ga[^"]*|cp|x-[a-z0-9-]+|ip|email|nickname|cookie[^"]*)"\s*:\s*"[^"]*"/gi, '"[borrado]":"[borrado]"').replace(/\b(?:orguseridp|_d2id|_fbp)=[^;\s"]+/gi, "[borrado]");
  }
  var corto = (t, n = 80) => (t ?? "").replace(/\s+/g, " ").trim().slice(0, n);
  var firma = (el) => el ? el.tagName.toLowerCase() + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).slice(0, 3).join(".") : "") : "?";
  function cadena(el, n = 7) {
    const p = [];
    for (let e = el; e && p.length < n; e = e.parentElement) p.push(firma(e));
    return p.join(" < ");
  }
  function diagnosticarResultados(html, consulta, urlPedida, urlFinal) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const L = [];
    L.push(`# DIAGN\xD3STICO DE FUENTE (versi\xF3n ${true ? "2026-11-16 22:33 UTC \xB7 bf3ec9f" : "pruebas"})`);
    L.push(`pedida: ${urlPedida}`);
    if (urlFinal && urlFinal !== urlPedida) L.push(`final (tras redirecciones): ${urlFinal}`);
    L.push(`tama\xF1o: ${(html.length / 1024).toFixed(0)} KB | title: ${corto(doc.title, 100)}`);
    const ext = extraerTodo(doc, urlPedida);
    L.push(`productos por capa: ${JSON.stringify(ext.probadas)} | capa elegida: ${ext.capa ?? "ninguna"}`);
    const marcas = ["__NEXT_DATA__", "__PRELOADED_STATE__", "__NUXT__", "__INITIAL_STATE__", "polycard", "poly-card", "ui-search", "application/ld+json", "dataLayer"];
    L.push(`marcas en el HTML: ${marcas.filter((m) => html.includes(m)).join(", ") || "ninguna"}`);
    L.push("## Scripts m\xE1s grandes");
    Array.from(doc.querySelectorAll("script")).map((s) => ({ s, n: (s.textContent ?? "").length })).sort((a, b) => b.n - a.n).slice(0, 6).forEach(({ s, n: n2 }) => L.push(`- ${n2} caracteres | id=${s.id || "-"} | type=${s.type || "-"} | src=${corto(s.getAttribute("src"), 60) || "-"}`));
    const palabras = consulta.toLowerCase().split(/\s+/).filter((x) => x.length >= 3).concat(["playstation"]);
    L.push(`## Textos de la p\xE1gina que contienen: ${palabras.join(" / ")}`);
    const w = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
    let n = 0;
    for (let nodo = w.nextNode(); nodo && n < 3; nodo = w.nextNode()) {
      const t = nodo.textContent ?? "";
      const el = nodo.parentElement;
      if (!el || ["SCRIPT", "STYLE", "NOSCRIPT"].includes(el.tagName)) continue;
      if (t.trim().length < 10 || !palabras.some((p) => t.toLowerCase().includes(p))) continue;
      n++;
      L.push(`### Coincidencia ${n}: "${corto(t, 70)}"`);
      L.push(`camino: ${cadena(el)}`);
      let card = el;
      for (let i = 0; card && i < 8 && !/\$\s?\d/.test(card.textContent ?? ""); i++) card = card.parentElement;
      L.push(`HTML de la tarjeta (recortado): ${corto(card?.outerHTML.replace(/\s+style="[^"]*"/g, "").replace(/<svg[\s\S]*?<\/svg>/g, "<svg/>").replace(/\s(?:srcset|src|data-[a-z-]+)="[^"]{40,}"/g, ""), 1400)}`);
    }
    if (n === 0) L.push("(ning\xFAn texto visible coincide: los productos pueden venir dentro de un script)");
    L.push("## Datos de la lista dentro de scripts (sin datos de sesi\xF3n)");
    let k = 0;
    for (const sc of Array.from(doc.querySelectorAll("script"))) {
      const t = sc.textContent ?? "";
      if (t.length < 5e4 || k >= 1) continue;
      k++;
      L.push(`- script de ${t.length} caracteres | empieza con: ${corto(limpiar(t.slice(0, 160)), 160)}`);
      const lit = literalesGrandes(t);
      const dec = lit.length ? lit.join("\n") : t;
      L.push(`- textos largos desenvueltos: ${lit.length} (${lit.map((x) => x.length).slice(0, 5).join(", ")} caracteres)`);
      L.push(`- empieza con (desenvuelto): ${corto(limpiar(dec.slice(0, 200)), 200)}`);
      L.push(`- apariciones: "polycard"=${(dec.match(/"polycard"/g) ?? []).length}, "components"=${(dec.match(/"components"/g) ?? []).length}, "current_price"=${(dec.match(/"current_price"/g) ?? []).length}, "title"=${(dec.match(/"title"/g) ?? []).length}`);
      const m2 = dec.search(/"current_price"/);
      if (m2 >= 0) L.push(`- fragmento alrededor del primer precio: \u2026${corto(limpiar(dec.slice(Math.max(0, m2 - 900), m2 + 500)), 1500)}\u2026`);
      const otras = Array.from(dec.matchAll(/otra[s]? opci[oó]n(?:es)? de compra|m[aá]s opciones de compra|mejor precio/gi)).length;
      L.push(`- apariciones de "otra opci\xF3n de compra" / "m\xE1s opciones de compra" / "mejor precio": ${otras}`);
      const mo = dec.search(/otra[s]? opci[oó]n(?:es)? de compra|m[aá]s opciones de compra/i);
      if (mo >= 0) L.push(`- fragmento alrededor de la primera: \u2026${corto(limpiar(dec.slice(Math.max(0, mo - 700), mo + 700)), 1400)}\u2026`);
      const usados = Array.from(dec.matchAll(/usado|reacondicionad/gi)).length;
      L.push(`- apariciones de "usado"/"reacondicionado": ${usados}`);
      const mu = dec.search(/usado|reacondicionad/i);
      if (mu >= 0) L.push(`- fragmento alrededor de la primera: \u2026${corto(limpiar(dec.slice(Math.max(0, mu - 400), mu + 250)), 650)}\u2026`);
      const m3 = dec.search(/"polycard"/);
      if (m3 >= 0) L.push(`- fragmento alrededor del primer "polycard": \u2026${corto(limpiar(dec.slice(Math.max(0, m3 - 100), m3 + 700)), 800)}\u2026`);
    }
    if (k === 0) L.push("(no hay scripts grandes con datos)");
    const enPagina = (doc.body.textContent ?? "").match(/otra[s]? opci[oó]n(?:es)? de compra|m[aá]s opciones de compra/gi)?.length ?? 0;
    L.push(`## "Otra opci\xF3n de compra" escrita en la p\xE1gina visible: ${enPagina} veces`);
    L.push("## Traza del lector gen\xE9rico");
    trazaGenerico(doc).forEach((x) => L.push("- " + x));
    const precios = Array.from(doc.body.querySelectorAll("*")).filter((e) => e.children.length === 0 && /^\$\s?[\d.]{5,}/.test((e.textContent ?? "").trim()));
    L.push(`## Elementos que son solo un precio: ${precios.length}`);
    const conteo = /* @__PURE__ */ new Map();
    precios.forEach((e) => conteo.set(cadena(e, 3), (conteo.get(cadena(e, 3)) ?? 0) + 1));
    [...conteo].sort((a, b) => b[1] - a[1]).slice(0, 4).forEach(([c, v]) => L.push(`- ${v} veces: ${c}`));
    return L.join("\n");
  }

  // src/cache/cache.ts
  var PREFIJO = "pj:";
  function crearCache(almacen, ahora = Date.now) {
    return {
      /** Devuelve el valor si existe y no venció (ttlMs). */
      async leer(clave, ttlMs) {
        const e = await almacen.get(PREFIJO + clave);
        if (!e || typeof e.guardadoEn !== "number") return null;
        if (ahora() - e.guardadoEn > ttlMs) return null;
        return e.valor;
      },
      async guardar(clave, valor) {
        await almacen.set(PREFIJO + clave, { valor, guardadoEn: ahora() });
      },
      /** Botón "borrar caché": borra solo lo nuestro. */
      async borrarTodo() {
        const mias = (await almacen.claves()).filter((k) => k.startsWith(PREFIJO));
        await almacen.remove(mias);
        return mias.length;
      }
    };
  }
  var almacenChrome = {
    async get(clave) {
      return (await chrome.storage.local.get(clave))[clave];
    },
    async set(clave, valor) {
      await chrome.storage.local.set({ [clave]: valor });
    },
    async remove(claves) {
      await chrome.storage.local.remove(claves);
    },
    async claves() {
      return Object.keys(await chrome.storage.local.get(null));
    }
  };
  var TTL_DOLAR_MS = 60 * 60 * 1e3;
  var TTL_RESULTADOS_MS = 24 * 60 * 60 * 1e3;

  // src/buscador/fuentes.ts
  var $ = (id) => document.getElementById(id);
  var esc = (s) => {
    const d = document.createElement("div");
    d.textContent = s;
    return d.innerHTML;
  };
  var cache = crearCache(almacenChrome);
  $("version").textContent = "2026-11-16 22:33 UTC \xB7 bf3ec9f";
  var cont = $("fuentes");
  for (const f of FUENTES) {
    const l = document.createElement("label");
    l.innerHTML = `<input type="checkbox" value="${f.id}" ${f.secundaria ? "" : "checked"}> ${esc(f.nombre)}`;
    cont.appendChild(l);
  }
  $("buscar").addEventListener("click", async () => {
    const estado = $("estado").value;
    const modo = $("modo").value;
    const marcadas = FUENTES.filter((f) => cont.querySelector(`input[value="${f.id}"]`).checked);
    const { consultar: elegidas, omitidas } = fuentesParaEstado(marcadas, estado);
    const ficha = identificar($("producto").value);
    const consulta = consultaDeFicha(ficha);
    const amplia = consultaAmplia(ficha);
    if (!ficha.esConsola || !consulta) {
      $("estado-busqueda").textContent = "No reconoc\xED una consola en ese t\xEDtulo.";
      return;
    }
    if (!elegidas.length) {
      $("estado-busqueda").textContent = "Ninguna de las fuentes elegidas vende usados.";
      return;
    }
    const origenes = [...new Set(elegidas.flatMap((f) => f.origenes))];
    $("estado-busqueda").textContent = "Pidiendo permiso\u2026";
    const concedido = await chrome.permissions.request({ origins: origenes });
    if (!concedido) {
      $("estado-busqueda").textContent = "No diste el permiso: no se consult\xF3 nada.";
      return;
    }
    $("estado-busqueda").textContent = `Buscando "${amplia}" (en Megatone: "${consulta}")\u2026`;
    const t0 = performance.now();
    const clave = `busqueda3:${modo}:${consulta}|${amplia}:${elegidas.map((f) => f.id).join(",")}`;
    const ignorarCache = $("ignorar-cache").checked;
    const guardada = ignorarCache ? null : await cache.leer(clave, TTL_RESULTADOS_MS);
    const mediciones = guardada?.mediciones ?? await consultarTodas(elegidas, consulta, modo, amplia);
    if (!guardada && mediciones.every((m) => m.ok)) await cache.guardar(clave, { mediciones: mediciones.map((m) => ({ ...m, html: void 0, fuente: { ...m.fuente, url: void 0 } })) });
    const total = (performance.now() - t0) / 1e3;
    $("estado-busqueda").textContent = (guardada ? "Resultado desde cach\xE9 (24 h)." : "Listo.") + (omitidas.length ? ` No se consult\xF3 ${omitidas.map((f) => f.nombre).join(", ")}: no vende(n) usados.` : "");
    const resumen = $("resumen");
    resumen.hidden = false;
    resumen.innerHTML = `<b>Tiempo total: <span class="${total <= 10 ? "ok" : "mal"}">${total.toFixed(1)} s</span></b> (criterio: 10 s o menos)${guardada ? " \xB7 desde cach\xE9" : ""}<br>
    ${mediciones.map((m) => `${esc(m.fuente.nombre)}: <span class="${m.ok ? "ok" : "mal"}">${m.ok ? m.items.length + " productos" : "fall\xF3"}</span> en ${(m.ms / 1e3).toFixed(1)} s`).join(" \xB7 ")}`;
    $("fuentes-detalle").innerHTML = mediciones.map((m) => `
    <div class="fuente"><b>${esc(m.fuente.nombre)}</b> \u2014 <span class="${m.ok ? "ok" : "mal"}">${m.ok ? "ley\xF3 " + m.items.length + " productos" : "no se pudo leer"}</span>
      <div class="chico">${esc(m.url)}<br>${m.status !== void 0 ? "HTTP " + m.status + " \xB7 " : ""}${m.bytes !== void 0 ? (m.bytes / 1024).toFixed(0) + " KB \xB7 " : ""}${(m.ms / 1e3).toFixed(1)} s${m.extraccion?.capa ? " \xB7 capa usada: " + esc(m.extraccion.capa) : ""}${m.reintentoEnPestana ? "<br><b>Se reintent\xF3 en una ventana chica</b> (la consulta directa no trajo productos)" : ""}${m.urlFinal && m.urlFinal !== m.url ? "<br>URL final: " + esc(m.urlFinal) : ""}${m.motivo ? `<br><span class="mal">Motivo: ${esc(m.motivo)}</span>` : ""}
      ${m.extraccion ? "<br>Productos por capa: " + esc(JSON.stringify(m.extraccion.probadas)) : ""}</div>
      ${m.html ? `<details class="tecnico"><summary class="chico">Diagn\xF3stico t\xE9cnico (solo si algo falla)</summary><button type="button" class="diag" data-f="${m.fuente.id}">Copiar diagn\xF3stico de esta fuente</button> <span class="chico" id="dm-${m.fuente.id}"></span></details>` : ""}
      ${m.items.length ? `<details><summary>Ver los primeros productos</summary><table>${m.items.slice(0, 8).map((i) => `<tr><td>${esc(i.titulo.slice(0, 80))}</td><td>${i.moneda === "USD" ? "USD " + i.precio : formatoPesos(i.precio)}</td></tr>`).join("")}</table></details>` : ""}
    </div>`).join("");
    document.querySelectorAll("button.diag").forEach((b) => b.addEventListener("click", async () => {
      const m = mediciones.find((x) => x.fuente.id === b.dataset.f);
      await navigator.clipboard.writeText(diagnosticarResultados(m.html ?? "", consulta, m.url, m.urlFinal));
      document.getElementById("dm-" + m.fuente.id).textContent = "Copiado. Pegalo en el chat.";
    }));
    const publicaciones = mediciones.flatMap(aPublicaciones);
    const r = calcularEscalonado(publicaciones, { objetivo: ficha, hoy: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10), cotizacionDolar: null, estadoBuscado: estado });
    ultimoResumen = armarResumen($("producto").value, estado, total, !!guardada, mediciones, r);
    $("copiar-caja").hidden = false;
    const area = $("resumen-texto");
    area.value = ultimoResumen;
    $("resumen-msg").textContent = "";
    const caja = $("calculo");
    caja.hidden = false;
    const motivos = /* @__PURE__ */ new Map();
    r.descartadas.forEach((d) => motivos.set(d.motivo, (motivos.get(d.motivo) ?? 0) + 1));
    caja.innerHTML = `<b>Resultado del c\xE1lculo (${estado})</b><br>
    <p class="chico">Comparaci\xF3n: <b>${esc(r.nivel.nombre)}</b> (${esc(r.nivel.descripcion)}). Intentos: ${r.intentos.map((i) => `${esc(i.nivel.nombre)}: ${i.cantidad}`).join(" \xB7 ")}</p>
    ${r.desacuerdoCanales ? `<p class="amarillo"><b>Los canales no coinciden (${Math.round(r.desacuerdoCanales.diferencia * 100)}% de diferencia): no hay un \xFAnico n\xFAmero.</b><br>Mercado Libre: <b>${formatoPesos(r.desacuerdoCanales.mercadoLibre.mediana)}</b> (${r.desacuerdoCanales.mercadoLibre.cantidad} precios) \xB7 Tiendas: <b>${formatoPesos(r.desacuerdoCanales.tiendas.mediana)}</b> (${r.desacuerdoCanales.tiendas.cantidad} precios)</p>` : ""}
    ${r.medianaGeneral ? `Precio justo${r.desacuerdoCanales ? " (mezcla, solo de referencia)" : ""}: <b>${formatoPesos(r.medianaGeneral)}</b>` : `<span class="amarillo">Sin n\xFAmero: hay ${r.cantidad} precios comparables (hacen falta 3 o m\xE1s)</span>`}
    \xB7 basado en ${r.cantidad} precios \xB7 confianza: ${r.confianza}
    <details open><summary>Precios usados (${r.usadas.length})</summary><table>${r.usadas.map((u) => `<tr><td>${esc(u.publicacion.titulo.slice(0, 70))}</td><td>${esc(u.publicacion.fuente)}</td><td>${formatoPesos(u.precioPesos)}</td></tr>`).join("")}</table></details>
    <details><summary>Descartados por motivo</summary><table>${[...motivos].sort((a, b) => b[1] - a[1]).map(([mo, n]) => `<tr><td>${n}</td><td>${esc(mo)}</td></tr>`).join("")}</table></details>
    <p class="chico">Dispersi\xF3n (m\xEDnimo\u2013m\xE1ximo de los usados): ${r.usadas.length ? formatoPesos(Math.min(...r.usadas.map((u) => u.precioPesos))) + " \u2013 " + formatoPesos(Math.max(...r.usadas.map((u) => u.precioPesos))) : "\u2014"}</p>`;
  });
  var ultimoResumen = "";
  function armarResumen(titulo, estado, total, desdeCache, mediciones, r) {
    const L = [];
    L.push(`# RESUMEN DE LA PRUEBA (versi\xF3n ${"2026-11-16 22:33 UTC \xB7 bf3ec9f"})`);
    L.push(`producto: ${titulo} | estado: ${estado} | tiempo total: ${total.toFixed(1)} s${desdeCache ? " (desde cach\xE9)" : ""} (criterio 10 s)`);
    mediciones.forEach((m) => L.push(`- ${m.fuente.nombre}: ${m.ok ? m.items.length + " productos" + (m.fuente.id === "ml" ? ` (${m.items.filter((i) => /\botra-opcion\b/.test(i.texto)).length} son "otra opci\xF3n de compra")` : "") : "FALL\xD3 (" + (m.motivo ?? "?") + ")"} en ${(m.ms / 1e3).toFixed(1)} s${m.reintentoEnPestana ? " [con ventana]" : ""}`));
    L.push(`COMPARACI\xD3N: nivel ${r.nivel.id} (${r.nivel.nombre}): ${r.nivel.descripcion}. Intentos: ${r.intentos.map((i) => `nivel ${i.nivel.id}=${i.cantidad} precios`).join(", ")}`);
    L.push(r.medianaGeneral ? `PRECIO JUSTO: ${formatoPesos(r.medianaGeneral)} | basado en ${r.cantidad} precios | confianza ${r.confianza}` : `SIN N\xDAMERO: ${r.cantidad} precios comparables (hacen falta 3)`);
    if (r.desacuerdoCanales) L.push(`CANALES NO COINCIDEN (${Math.round(r.desacuerdoCanales.diferencia * 100)}%): Mercado Libre ${formatoPesos(r.desacuerdoCanales.mercadoLibre.mediana)} (${r.desacuerdoCanales.mercadoLibre.cantidad}) vs. tiendas ${formatoPesos(r.desacuerdoCanales.tiendas.mediana)} (${r.desacuerdoCanales.tiendas.cantidad}) \u2192 no hay un \xFAnico n\xFAmero; confianza m\xE1xima: orientativo`);
    const prec = r.usadas.map((u) => u.precioPesos);
    if (prec.length) L.push(`rango usado: ${formatoPesos(Math.min(...prec))} a ${formatoPesos(Math.max(...prec))}`);
    Object.entries(r.medianaPorVendedor).forEach(([v, d]) => L.push(`mediana ${v}: ${formatoPesos(d.mediana)} (${d.cantidad})`));
    L.push(`## PRECIOS USADOS (${r.usadas.length})`);
    r.usadas.forEach((u) => L.push(`- ${formatoPesos(u.precioPesos)} | ${u.publicacion.fuente}${u.publicacion.otraOpcion ? " (otra opci\xF3n de compra)" : ""} | ${u.publicacion.titulo.slice(0, 80)}`));
    const porMotivo = /* @__PURE__ */ new Map();
    r.descartadas.forEach((d) => porMotivo.set(d.motivo, [...porMotivo.get(d.motivo) ?? [], `${formatoPesos(d.publicacion.precio)} ${d.publicacion.titulo.slice(0, 110)}${d.detalle ? " [" + d.detalle + "]" : ""}`]));
    L.push(`## DESCARTADOS (${r.descartadas.length})`);
    [...porMotivo].sort((a, b) => b[1].length - a[1].length).forEach(([mo, ej]) => L.push(`- ${ej.length}\xD7 ${mo}. Ej: ${ej.slice(0, 4).join(" || ")}`));
    return L.join("\n");
  }
  $("copiar-resumen").addEventListener("click", async () => {
    await navigator.clipboard.writeText(ultimoResumen);
    $("resumen-msg").textContent = "Copiado. Pegalo en el chat.";
  });
})();
