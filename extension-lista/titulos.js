"use strict";
(() => {
  // src/identificador/consolas.ts
  var sinAcentos = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  var EXCLUSIONES = [
    [/\b(funda|case|carcasa|skin|vinilo|soporte|base de carga|estacion de carga|cargador|cable|hdmi|tarjeta de memoria|ssd|disco rigido)\b/, "accesorio"],
    [/\b(headset|auricular(?:es)?|camara|vr2?|lentes|volante|teclado|mouse)\b/, "accesorio"],
    [/\b(joystick|joystics|control(?:ador)?(?: inalambrico)?|mando|dualsense|dualshock|gamepad)\b(?!.*\b(?:consola|console)\b)/, "joystick/control suelto"],
    [/\b(solo caja|caja vacia|solo la caja|sin consola|para repuesto|repuestos?|para reparar|no funciona|no enciende|defectuos[ao])\b/, "caja vac\xEDa / repuesto / con fallas"],
    [/\b(juego|juegos|disco de juego|cd)\s+(?:de |para |del )?(?:ps5|ps4|playstation|xbox|switch|nintendo)\b(?!.*\bconsola\b)/, "juego suelto"],
    [/^\s*(?:juego|videojuego)\b/, "juego suelto"]
  ];
  var JUEGOS = [
    [/astro\s?bot/, "astro-bot"],
    [/gran turismo(?: 7)?|\bgt\s?7\b/, "gran-turismo-7"],
    [/fortnite/, "fortnite"],
    [/spider-?man|spiderman/, "spider-man"],
    [/god of war/, "god-of-war"],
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
      gradoUsado: null
    };
    const PATRONES_FAMILIA = [
      [/\bswitch\s?2\b/, "switch2"],
      [/\b(?:nintendo )?switch\b/, "switch"],
      [/\b(?:ps5|ps 5|playstation ?5|play ?station ?5)\b/, "ps5"],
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
        if (motivo === "joystick/control suelto" && /(\+|\bcon\b|\bincluye\b|\by\b)\s*(\d+\s*)?$/.test(t.slice(0, m2.index))) continue;
        ficha.excluidoPor = motivo;
        return ficha;
      }
    }
    if (!ficha.familia) {
      ficha.excluidoPor = "no se reconoce una consola";
      return ficha;
    }
    if (!/\b(?:consola|console)\b/.test(t) && posFamilia > 0) {
      const permitidas = /^(?:sony|microsoft|nintendo|playstation|xbox|nueva?s?|nuevo|original|oficial|pack|combo|bundle|oferta|promo|sellad[ao]|usad[ao]|reacondicionad[ao]|impecable|vendo|cambio|se|vende|excelente|barata?o?|liquido|mega|super|gran|la|el|una?|de|mi|muy|buen|estado|con|caja|y|e|en|ps|[-–|+:,.()!¡¿?•*]+|\d+)$/;
      const sobrantes = t.slice(0, posFamilia).split(/\s+/).map((w) => w.replace(/[^a-z0-9ñ]/g, "")).filter((w) => w && !permitidas.test(w));
      if (sobrantes.length > 0) {
        ficha.excluidoPor = "videojuego o accesorio (el t\xEDtulo empieza con otro nombre antes de la consola)";
        return ficha;
      }
    }
    if (!/\b(?:consola|console)\b/.test(t) && /\b(?:para|compatible con|compatible|for)\s+(?:la\s+|el\s+)?(?:consola\s+)?(?:ps5|playstation|xbox|switch|nintendo)/.test(t)) {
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
    if (/\b(digital|digital edition|sin lector|sin disco)\b/.test(t)) ficha.edicion = "digital";
    else if (/\b(con lector|con disco|disc edition|edicion con disco|lectora|standard disc)\b/.test(t)) ficha.edicion = "disco";
    else if (/\bstandard\b/.test(t) && ficha.familia === "ps5") ficha.edicion = "disco";
    const cap = t.match(/\b(\d{3,4})\s?gb\b|\b(\d)\s?tb\b/);
    if (cap) ficha.capacidad = cap[1] ? `${cap[1]}gb` : `${cap[2]}tb`;
    if (/\b(reacondicionad[ao]|refurbished|reacondicionada)\b/.test(t)) ficha.estado = "reacondicionado";
    else if (/\b(usad[ao]|segunda mano|impecable|como nueva?|poco uso|\d+ meses? de uso)\b/.test(t)) ficha.estado = "usado";
    else if (/\b(nuev[ao]|sellad[ao]|0 ?km|cerrad[ao])\b/.test(t)) ficha.estado = "nuevo";
    if (/\b(detalles?|falla[s]?|rayon(?:es)?|rota|roto|reparad[ao]|piezas cambiadas|sin garantia de funcionamiento|desgaste fuerte|golpe[s]?|fisura)\b/.test(t)) ficha.gradoUsado = "con-detalles";
    else if (/\b(como nuev[ao]|impecable|con caja|caja original|poco uso|\d+ meses? de uso|casi nuev[ao])\b/.test(t)) ficha.gradoUsado = "como-nuevo";
    else if (/\b(buen estado|muy buen estado|funciona perfecto|funciona bien|marcas? de uso|detalles? esteticos? minimos?)\b/.test(t)) ficha.gradoUsado = "buen-estado";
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
      const cola = m[1].replace(/\b(?:1|2|3|\d+)\s?(?:tb|gb)\b/g, " ").replace(/\b(?:joystick|control(?:es)?|mando|dualsense|consola|console|digital|disco|lector|slim|pro|standard|edition|sony|microsoft|bundle|pack|combo|edicion|version|blanc[ao]|negr[ao]|nuev[ao]|usad[ao]|sellad[ao]|argentina|ar|local|fisic[ao]|impecable|reacondicionad[ao]|como|estado|buen|muy|detalles?|caja|uso|poco|casi|meses|mes|perfecto|funciona|bien|marcas?|garantia|envio|gratis|oficial|original|en|cuotas?|sin|interes|de|la|el|y|e|o|con|para|un|una|incluye|juegos?|ps5|playstation|5|xbox|series|x|s|nintendo|switch)\b/g, " ").replace(/[^a-z0-9]+/g, " ").replace(/\b\d{1,2}\b/g, " ").trim();
      if (cola.length >= 3) ficha.paqueteNoReconocido = true;
    }
    if (!ficha.paqueteNoReconocido && ficha.paquete.length === 0 && PISTAS_PAQUETE.test(t) && /\bjuegos?\b|\bcombo\b|\bbundle\b|\bpack\b/.test(t)) {
      ficha.paqueteNoReconocido = true;
    }
    return ficha;
  }
  function mismoProducto(objetivo, otra) {
    if (!otra.esConsola) return { igual: false, motivo: otra.excluidoPor ?? "no es una consola" };
    if (objetivo.familia !== otra.familia) return { igual: false, motivo: "otra familia de consola" };
    if (objetivo.modelo && otra.modelo !== objetivo.modelo) return { igual: false, motivo: "otro modelo" };
    if (objetivo.edicion && otra.edicion && objetivo.edicion !== otra.edicion) return { igual: false, motivo: "otra edici\xF3n (digital / disco)" };
    if (objetivo.edicion && !otra.edicion) return { igual: false, motivo: "no dice si es digital o con disco" };
    if (objetivo.capacidad && otra.capacidad && objetivo.capacidad !== otra.capacidad) return { igual: false, motivo: "otra capacidad" };
    if (otra.paqueteNoReconocido) return { igual: false, motivo: "paquete no reconocido" };
    const a = objetivo.paquete.join("|");
    const b = otra.paquete.join("|");
    if (a !== b) return { igual: false, motivo: "otro paquete de juegos" };
    return { igual: true };
  }

  // src/titulos/titulos.ts
  var entrada = document.getElementById("entrada");
  var referencia = document.getElementById("referencia");
  var salida = document.getElementById("salida");
  function celda(texto, clase = "") {
    const td = document.createElement("td");
    td.textContent = texto;
    if (clase) td.className = clase;
    return td.outerHTML;
  }
  function dibujar() {
    const titulos = entrada.value.split("\n").map((l) => l.trim()).filter(Boolean);
    const ref = referencia.value.trim() ? identificar(referencia.value) : null;
    const filas = titulos.map((t) => {
      const f = identificar(t);
      let comp = "";
      if (ref) {
        const r = mismoProducto(ref, f);
        comp = celda(r.igual ? "\u2714 mismo producto" : "\u2718 " + r.motivo, r.igual ? "si" : "no");
      }
      return `<tr>${celda(t)}${f.esConsola ? celda("Consola", "si") + celda(f.familia ?? "") + celda(f.modelo ?? "\u2014") + celda(f.edicion ?? "\u2014") + celda(f.capacidad ?? "\u2014") + celda(f.paquete.join(" + ") || "\u2014") + celda(f.paqueteNoReconocido ? "\u26A0 paquete no reconocido" : "", "aviso") + celda(f.estado ?? "\u2014") : celda("Excluido: " + f.excluidoPor, "no") + celda("") + celda("") + celda("") + celda("") + celda("") + celda("") + celda("")}${comp}</tr>`;
    });
    salida.innerHTML = titulos.length ? `<table><tr><th>T\xEDtulo</th><th>\xBFQu\xE9 es?</th><th>Familia</th><th>Modelo</th><th>Edici\xF3n</th><th>Capacidad</th><th>Paquete</th><th>Aviso</th><th>Estado</th>${ref ? "<th>Vs. referencia</th>" : ""}</tr>${filas.join("")}</table>` : "";
  }
  entrada.addEventListener("input", dibujar);
  referencia.addEventListener("input", dibujar);
})();
