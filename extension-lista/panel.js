"use strict";
(() => {
  // src/datos/ejemplos.ts
  var DOLAR_EJEMPLO = 1e3;
  var TITULO_EJEMPLO = "PlayStation 5 Slim Digital + Astro Bot + Gran Turismo 7";
  var consejoEjemplo = "Consejo de ejemplo: si hay un cup\xF3n o una fecha especial cerca, mir\xE1 antes de comprar.";
  var CASOS = [
    {
      id: "verde",
      nombre: "Verde (justo)",
      precioVisto: 1e6,
      preciosComparables: [95e4, 98e4, 1e6, 1e6, 101e4, 102e4, 103e4, 105e4, 106e4],
      consejo: consejoEjemplo
    },
    {
      id: "barato",
      nombre: "Barato",
      precioVisto: 8e5,
      preciosComparables: [1e6, 1e6, 102e4, 105e4, 105e4],
      consejo: consejoEjemplo
    },
    {
      id: "amarillo",
      nombre: "Amarillo",
      precioVisto: 11e5,
      preciosComparables: [1e6, 1e6, 102e4, 105e4, 98e4, 1e6],
      consejo: consejoEjemplo
    },
    {
      id: "rojo",
      nombre: "Rojo (caro)",
      precioVisto: 13e5,
      preciosComparables: [1e6, 1e6, 102e4, 105e4, 98e4, 1e6, 101e4, 99e4],
      consejo: consejoEjemplo
    },
    {
      id: "pocos-datos",
      nombre: "Pocos datos",
      precioVisto: 1e6,
      preciosComparables: [11e5],
      consejo: consejoEjemplo
    }
  ];
  var VENDEDORES = ["tienda-grande", "mercado-libre", "tienda-grande", "mercado-libre"];
  function publicacionesDeEjemplo(caso, precioVisto = { valor: caso.precioVisto, moneda: "ARS" }) {
    const base = {
      estado: "nuevo",
      titulo: TITULO_EJEMPLO,
      moneda: "ARS",
      tipoPrecio: "contado",
      hayStock: true,
      fecha: null
    };
    const lista = [
      { ...base, precio: precioVisto.valor, moneda: precioVisto.moneda, fuente: "marketplace", vendedor: "informal", esLaVista: true, fecha: "2026-11-10" },
      ...caso.preciosComparables.map((p, i) => ({
        ...base,
        precio: p,
        fuente: VENDEDORES[i % 4] === "mercado-libre" ? "mercado-libre" : "tienda",
        vendedor: VENDEDORES[i % 4]
      })),
      // Casos que el filtro tiene que descartar, para ver el motivo en "¿De dónde sale este número?":
      { ...base, precio: 9e5, fuente: "tienda", vendedor: "tienda-grande", hayStock: false },
      { ...base, titulo: "Joystick para PS5", precio: 1e5, fuente: "tienda", vendedor: "tienda-grande" },
      { ...base, precio: 1e6, fuente: "instagram", vendedor: "informal", fecha: "2026-09-01" },
      { ...base, precio: 7e5, tipoPrecio: "efectivo", fuente: "tienda", vendedor: "tienda-grande" }
    ];
    const grados = ["como-nuevo", "buen-estado", null, "con-detalles", "buen-estado", null];
    const usados = caso.preciosComparables.map((p, i) => ({
      ...base,
      estado: "usado",
      precio: Math.round(p * 0.7 / 1e4) * 1e4,
      fuente: "marketplace",
      vendedor: "informal",
      fecha: "2026-11-05",
      gradoUsado: grados[i % grados.length]
    }));
    return [...lista, ...usados];
  }

  // src/calculo/calculo.ts
  function mediana(precios) {
    if (precios.length === 0) return null;
    const orden = [...precios].sort((a, b) => a - b);
    const medio = Math.floor(orden.length / 2);
    return orden.length % 2 === 1 ? orden[medio] : (orden[medio - 1] + orden[medio]) / 2;
  }
  function semaforo(precioVisto, medianaPrecios) {
    const diferencia2 = (precioVisto - medianaPrecios) / medianaPrecios;
    if (diferencia2 < -0.1) return "barato";
    if (diferencia2 <= 0.05) return "justo";
    if (diferencia2 <= 0.15) return "amarillo";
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
  var BARRA = { min: -0.2, max: 0.3 };
  function posicionEnBarra(precioVisto, medianaPrecios) {
    const dif = (precioVisto - medianaPrecios) / medianaPrecios;
    return Math.min(1, Math.max(0, (dif - BARRA.min) / (BARRA.max - BARRA.min)));
  }
  function diferencia(precioVisto, medianaPrecios) {
    return (precioVisto - medianaPrecios) / medianaPrecios;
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

  // src/calculo/filtro.ts
  var UMBRAL_DESACUERDO_CANALES = 0.2;
  var MINIMO_POR_CANAL = 2;
  var MS_DIA = 864e5;
  var DIAS_MAXIMOS_REDES = 30;
  function diasEntre(desde, hasta) {
    return Math.floor((Date.parse(hasta) - Date.parse(desde)) / MS_DIA);
  }
  function calcular(publicaciones, op) {
    const estadoBuscado2 = op.estadoBuscado ?? "nuevo";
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
      const descartar = (motivo, detalle2) => descartadas.push({ publicacion: p, motivo, detalle: detalle2 });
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
        if (estado !== estadoBuscado2) {
          descartar(`es ${estado} (est\xE1s buscando ${estadoBuscado2})`);
          continue;
        }
        if (estadoBuscado2 === "usado") {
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
            const dias2 = diasEntre(p.fecha, op.hoy);
            if (dias2 > DIAS_MAXIMOS_REDES) {
              descartar(`publicaci\xF3n de hace ${dias2} d\xEDas (m\xE1ximo ${DIAS_MAXIMOS_REDES})`);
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
    if (estadoBuscado2 === "usado" && usadas.length > 0) {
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
      estadoBuscado: estadoBuscado2,
      bajoPorFaltaDeGrado,
      bajoPorSupuestos,
      semaforo: hayNumero && !desacuerdoCanales && precioVisto !== null ? semaforo(precioVisto, med) : null,
      precioVisto,
      desacuerdoCanales
    };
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

  // src/dolar/dolar.ts
  var FUENTES = [
    { nombre: "dolarapi.com", url: "https://dolarapi.com/v1/dolares/oficial", extraer: (j) => ({ venta: j?.venta, fecha: j?.fechaActualizacion }) },
    { nombre: "bluelytics.com.ar", url: "https://api.bluelytics.com.ar/v2/latest", extraer: (j) => ({ venta: j?.oficial?.value_sell, fecha: j?.last_update }) }
  ];
  function valido(venta) {
    return typeof venta === "number" && Number.isFinite(venta) && venta >= 10 && venta <= 1e5;
  }
  async function obtenerDolar(deps) {
    const guardada = await deps.cache.leer("dolar", TTL_DOLAR_MS);
    if (guardada && valido(guardada.venta)) return { ...guardada, deCache: true };
    for (const f of FUENTES) {
      try {
        const resp = await deps.fetch(f.url);
        if (!resp.ok) continue;
        const { venta, fecha } = f.extraer(await resp.json());
        if (!valido(venta)) continue;
        const cot = { venta, fuente: f.nombre, fecha: typeof fecha === "string" ? fecha : null };
        await deps.cache.guardar("dolar", cot);
        return { ...cot, deCache: false };
      } catch {
      }
    }
    return null;
  }
  function esViejo(fechaIso, ahora, dias2 = 5) {
    if (!fechaIso) return true;
    return (ahora.getTime() - Date.parse(fechaIso)) / 864e5 > dias2;
  }

  // src/consejos/calendario.ts
  var EVENTOS = [
    { nombre: "el Black Friday", desde: "2026-11-27", hasta: "2026-11-27", fuente: "Historial: viernes posterior al D\xEDa de Acci\xF3n de Gracias de EE.UU. (no es anuncio oficial)", estimada: true }
  ];
  var MS_DIA2 = 864e5;
  var dias = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / MS_DIA2);
  function consejoDeEvento(hoy2, eventos, ventanaDias = 45) {
    const vigente = eventos.find((e) => e.desde <= hoy2 && hoy2 <= e.hasta);
    const est = (e) => e.estimada ? " (fecha estimada)" : "";
    if (vigente) return `Hoy est\xE1 en curso: ${vigente.nombre}${est(vigente)} (hasta el ${vigente.hasta.split("-").reverse().join("/")}). Compar\xE1 con el n\xFAmero de arriba.`;
    const proximos = eventos.filter((e) => e.desde > hoy2).sort((a, b) => a.desde.localeCompare(b.desde));
    const prox = proximos[0];
    if (!prox) return null;
    const d = dias(hoy2, prox.desde);
    if (d > ventanaDias) return null;
    return `Faltan ${d} ${d === 1 ? "d\xEDa" : "d\xEDas"} para ${prox.nombre}${est(prox)}. Es solo un dato: no sabemos si bajar\xE1n los precios.`;
  }
  function consejosDePrecio(r, formato) {
    const lista = [];
    const efectivo = r.descartadas.filter((d) => d.publicacion.tipoPrecio === "efectivo" && d.publicacion.moneda === "ARS");
    if (efectivo.length) {
      const minimo = Math.min(...efectivo.map((d) => d.publicacion.precio));
      lista.push(`Hay precios en efectivo desde ${formato(minimo)}. No cuentan para el n\xFAmero, pero pueden servirte.`);
    }
    return lista;
  }

  // src/panel/panel.ts
  var cache = crearCache(almacenChrome);
  var dolar = null;
  var cotizacionUsada = () => dolar?.venta ?? DOLAR_EJEMPLO;
  var casoActual = CASOS[0];
  var estadoBuscado = "nuevo";
  var manual = null;
  var hoy = "2026-11-16";
  var VEREDICTO = {
    barato: { icono: "\u2193", titulo: "Barato", frase: "Est\xE1 por debajo del precio justo. \xA1Buena oportunidad!" },
    justo: { icono: "\u2713", titulo: "Precio justo", frase: "Est\xE1 dentro de lo que se paga normalmente." },
    amarillo: { icono: "!", titulo: "Algo caro", frase: "Est\xE1 un poco por encima del precio justo." },
    caro: { icono: "\u25B2", titulo: "Caro", frase: "Est\xE1 bastante por encima del precio justo." }
  };
  var ETIQUETA_CONFIANZA = { "muy-confiable": ["Muy confiable", 3], orientativo: ["Orientativo", 2], "pocos-datos": ["Pocos datos", 1] };
  var ETIQUETA_VENDEDOR = {
    "tienda-grande": "Tiendas grandes",
    "mercado-libre": "Mercado Libre",
    importador: "Importadores",
    informal: "Informal (Instagram / Marketplace)"
  };
  function esc(s) {
    const d = document.createElement("div");
    d.textContent = s;
    return d.innerHTML;
  }
  var pct = (d) => `${Math.abs(Math.round(d * 100))}%`;
  function medidor(precioVisto, med) {
    const pos = posicionEnBarra(precioVisto, med) * 100;
    return `
    <div class="medidor" aria-label="D\xF3nde est\xE1 el precio que ves">
      <div class="barra"></div>
      <span class="pildora" style="left:${pos.toFixed(1)}%;transform:translateX(-${pos.toFixed(1)}%)">Vos: ${formatoPesos(precioVisto)}</span>
      <span class="flecha" style="left:${pos.toFixed(1)}%"></span>
      <div class="etiquetas"><span style="left:10%">Barato</span><span style="left:35%">Justo</span><span style="left:60%">Algo caro</span><span style="left:85%">Caro</span></div>
    </div>`;
  }
  function detalle(r) {
    const vendedores = Object.keys(ETIQUETA_VENDEDOR).map((v) => {
      const d = r.medianaPorVendedor[v];
      return `<li>${ETIQUETA_VENDEDOR[v]}: ${d ? `${formatoPesos(d.mediana)} (${d.cantidad} ${d.cantidad === 1 ? "precio" : "precios"})` : "sin datos"}</li>`;
    }).join("");
    const usadas = r.usadas.map((u) => `<li>${formatoPesos(u.precioPesos)} \xB7 ${esc(u.publicacion.fuente)}${u.publicacion.esLaVista ? " \xB7 <b>la que mir\xE1s</b>" : ""}${u.avisos.length ? ` <i>(${esc(u.avisos.join("; "))})</i>` : ""}</li>`).join("");
    const descartadas = r.descartadas.map((d) => `<li>${formatoPesos(d.publicacion.precio)} \xB7 ${esc(d.publicacion.titulo.slice(0, 40))} \u2192 <b>${esc(d.motivo)}</b></li>`).join("");
    return `
    <details class="origen"><summary>\xBFDe d\xF3nde sale este n\xFAmero?</summary>
      <p class="chico">Mediana por tipo de vendedor</p><ul>${vendedores}</ul>
      <p class="chico">Precios usados (${r.usadas.length})</p><ul>${usadas || "<li>ninguno</li>"}</ul>
      <p class="chico">Precios descartados (${r.descartadas.length})</p><ul>${descartadas || "<li>ninguno</li>"}</ul>
    </details>`;
  }
  function dibujar() {
    const caso = casoActual;
    const visto = manual ?? { valor: caso.precioVisto, moneda: "ARS" };
    const r = calcular(publicacionesDeEjemplo(caso, visto), {
      objetivo: identificar(TITULO_EJEMPLO),
      hoy,
      cotizacionDolar: cotizacionUsada(),
      estadoBuscado
    });
    const n = r.cantidad;
    const consejos = [consejoDeEvento(hoy, EVENTOS), ...consejosDePrecio(r, formatoPesos)].filter((c) => !!c);
    const [etiqueta, puntos] = ETIQUETA_CONFIANZA[r.confianza];
    const textoVisto = manual ? `${manual.moneda === "USD" ? "USD " + manual.valor.toLocaleString("es-AR") + " \u2248 " : ""}${formatoPesos(r.precioVisto ?? manual.valor)} (escrito a mano)` : formatoPesos(caso.precioVisto);
    let cuerpo;
    if (r.medianaGeneral === null || r.precioVisto === null) {
      cuerpo = `
      <p class="sin-numero">No hay suficientes precios para darte un n\xFAmero</p>
      <p class="sin-numero-sub">Encontr\xE9 muy pocos precios comparables. Preferimos no inventar un n\xFAmero que te confunda.</p>`;
    } else {
      const dif = diferencia(r.precioVisto, r.medianaGeneral);
      const v = VEREDICTO[r.semaforo ?? "justo"];
      const cuanto = Math.abs(dif) < 5e-3 ? "Es igual al precio justo." : `Est\xE1s ${dif > 0 ? "pagando" : "viendo"} un ${pct(dif)} ${dif > 0 ? "m\xE1s" : "menos"} que el precio justo.`;
      cuerpo = `
      <p class="frase">Pag\xE1 un precio justo similar a</p>
      <p class="numero">${formatoPesos(r.medianaGeneral)}</p>
      ${medidor(r.precioVisto, r.medianaGeneral)}
      <div class="veredicto v-${r.semaforo}"><span>${v.icono}</span><div><b>${v.titulo}</b><br>${v.frase} ${cuanto}</div></div>`;
    }
    document.getElementById("panel").innerHTML = `
    <div class="tarjeta">
      <p class="producto">${esc(TITULO_EJEMPLO)} \xB7 ${estadoBuscado === "usado" ? "Usado" : "Nuevo"} \xB7 precio visto: ${textoVisto}</p>
      ${cuerpo}
      <div class="confianza"><span class="puntos">${[1, 2, 3].map((i) => `<span class="punto ${i <= puntos ? "on" : ""}"></span>`).join("")}</span>${etiqueta} \xB7 basado en ${n} ${n === 1 ? "precio" : "precios"}</div>
      ${r.bajoPorSupuestos ? `<p class="aviso-chico">Baj\xF3 la confianza: m\xE1s de la mitad de los precios no indica el modelo y se supuso igual.</p>` : ""}
      ${r.bajoPorFaltaDeGrado ? `<p class="aviso-chico">Baj\xF3 la confianza: m\xE1s de la mitad de los usados no dice en qu\xE9 estado est\xE1.</p>` : ""}
      ${manual?.moneda === "USD" ? dolar ? `<p class="aviso-chico">Convertido con el d\xF3lar oficial (venta) de $ ${dolar.venta.toLocaleString("es-AR")}.</p>` : `<p class="aviso-chico">No pude obtener el d\xF3lar oficial. Convertido con un d\xF3lar de EJEMPLO ($ ${DOLAR_EJEMPLO.toLocaleString("es-AR")}).</p>` : ""}
    </div>
    <div class="consejo"><b>Consejo</b>${consejos.length ? consejos.map(esc).join("<br>") : "Sin consejos por ahora."}</div>
    ${detalle(r)}`;
  }
  var selector = document.getElementById("caso");
  for (const c of CASOS) {
    const op = document.createElement("option");
    op.value = c.id;
    op.textContent = c.nombre;
    selector.appendChild(op);
  }
  selector.addEventListener("change", () => {
    casoActual = CASOS.find((c) => c.id === selector.value);
    dibujar();
  });
  document.querySelectorAll('input[name="estado"]').forEach((el) => el.addEventListener("change", () => {
    estadoBuscado = el.value;
    dibujar();
  }));
  document.getElementById("manual-usar").addEventListener("click", () => {
    const v = Number(document.getElementById("manual-valor").value);
    if (!(v > 0)) return;
    manual = { valor: v, moneda: document.getElementById("manual-moneda").value };
    dibujar();
  });
  document.getElementById("manual-borrar").addEventListener("click", () => {
    manual = null;
    document.getElementById("manual-valor").value = "";
    dibujar();
  });
  document.getElementById("fecha-prueba").value = hoy;
  document.getElementById("fecha-prueba").addEventListener("change", (e) => {
    hoy = e.target.value || hoy;
    dibujar();
  });
  dibujar();
  function notaDolar() {
    const el = document.getElementById("manual-dolar-nota");
    if (!dolar) {
      el.textContent = "No pude obtener el d\xF3lar oficial (se usa uno de EJEMPLO).";
      return;
    }
    const f = dolar.fecha ? new Date(dolar.fecha) : null;
    el.textContent = `D\xF3lar oficial (venta): $ ${dolar.venta.toLocaleString("es-AR")} \xB7 ${dolar.fuente}` + (f ? ` \xB7 actualizado ${f.toLocaleDateString("es-AR")}` : "") + (dolar.deCache ? " \xB7 desde cach\xE9" : "") + (esViejo(dolar.fecha, /* @__PURE__ */ new Date()) ? " \xB7 \u26A0 dato viejo" : "");
  }
  void obtenerDolar({ fetch: (...a) => fetch(...a), cache }).then((c) => {
    dolar = c;
    notaDolar();
    dibujar();
  });
  document.getElementById("borrar-cache").addEventListener("click", async () => {
    const n = await cache.borrarTodo();
    document.getElementById("cache-msg").textContent = `Se borraron ${n} elemento(s).`;
  });
  document.getElementById("abrir-flyers").addEventListener("click", () => {
    void chrome.tabs.create({ url: chrome.runtime.getURL("flyers.html") });
  });
  document.getElementById("abrir-titulos").addEventListener("click", () => {
    void chrome.tabs.create({ url: chrome.runtime.getURL("titulos.html") });
  });
  var requiereFecha = (sitio) => sitio === "instagram";
  var camposRequeridos = (sitio, l) => requiereFecha(sitio) || sitio === "marketplace" && !!l?.fecha ? ["titulo", "precio", "estado", "fecha"] : ["titulo", "precio", "estado"];
  var CLAVE_REGISTRO = "h4:registro";
  var registro = [];
  async function cargarRegistro() {
    registro = (await chrome.storage.local.get(CLAVE_REGISTRO))[CLAVE_REGISTRO] ?? [];
    dibujarRegistro();
    if (registro.length) dibujarLectura(registro[registro.length - 1]);
  }
  var guardarRegistro = () => chrome.storage.local.set({ [CLAVE_REGISTRO]: registro });
  function textoCampo(l, k) {
    if (k === "titulo") return l.titulo ? { v: l.titulo } : null;
    if (k === "precio") return l.precio ? { v: `${l.precio.moneda === "USD" ? "USD " : "$ "}${l.precio.valor.toLocaleString("es-AR")}`, sub: `origen: ${l.precio.origen}` } : null;
    if (k === "estado") return l.estado ? { v: l.estado.valor, sub: `origen: ${l.estado.origen}` } : null;
    return l.fecha ? { v: l.fecha.iso.split("-").reverse().join("/") + (l.fecha.aproximada ? " (aprox.)" : ""), sub: `origen: ${l.fecha.origen}` } : null;
  }
  function dibujarLectura(fila) {
    const l = fila.lectura;
    const nombres = { titulo: "T\xEDtulo", precio: "Precio", estado: "Estado", fecha: "Fecha" };
    const filas = Object.keys(nombres).map((k) => {
      if (k === "fecha" && !requiereFecha(l.sitio) && !l.fecha) {
        return `<div class="campo"><span class="k">Fecha</span><span class="v">No aplica<small>este sitio no muestra la fecha de publicaci\xF3n</small></span><span></span></div>`;
      }
      const c = textoCampo(l, k);
      const m = fila.marcas[k];
      return `<div class="campo" data-k="${k}"><span class="k">${nombres[k]}</span>
      <span class="v ${c ? "" : "vacio"}">${c ? esc(c.v) + (c.sub ? `<small>${esc(c.sub)}</small>` : "") : "No se ley\xF3"}</span>
      <span class="marcas"><button class="ok ${m === "ok" ? "on" : ""}" data-m="ok" type="button">\u2714</button> <button class="mal ${m === "mal" ? "on" : ""}" data-m="mal" type="button">\u2718</button></span></div>`;
    }).join("");
    const GRADO = { "como-nuevo": "Como nuevo", "buen-estado": "Buen estado", "con-detalles": "Con detalles" };
    const extra = [l.grado ? `Grado del usado: ${GRADO[l.grado]}` : "", l.descripcion ? `Descripci\xF3n: ${l.descripcion}` : "", l.sinStock ? "Detect\xE9: agotado" : "", l.vendida ? "Detect\xE9: vendida" : "", ...l.avisos].filter(Boolean);
    const el = document.getElementById("lectura");
    el.innerHTML = `<p class="ayuda"><b>Le\xED esto</b> (${esc(l.sitio)}) \u2014 marc\xE1 \u2714 si est\xE1 bien o \u2718 si est\xE1 mal:</p>${filas}${extra.length ? `<p class="avisos-l">${extra.map(esc).join("<br>")}</p>` : ""}`;
    el.querySelectorAll(".marcas button").forEach((b) => b.addEventListener("click", () => {
      const k = b.closest(".campo").dataset.k;
      fila.marcas[k] = b.dataset.m;
      void guardarRegistro();
      dibujarLectura(fila);
      dibujarRegistro();
    }));
  }
  function dibujarRegistro() {
    const el = document.getElementById("registro");
    if (!registro.length) {
      el.innerHTML = "";
      return;
    }
    const completa = registro.filter((r) => camposRequeridos(r.sitio, r.lectura).every((k) => r.marcas[k] !== null));
    const bien = completa.filter((r) => camposRequeridos(r.sitio, r.lectura).every((k) => r.marcas[k] === "ok")).length;
    el.innerHTML = `<p class="ayuda"><b>Registro:</b> ${registro.length} p\xE1ginas le\xEDdas \xB7 ${completa.length} marcadas \xB7 <b>${bien} con todos los campos que corresponden bien</b> (criterio: 7 de 10; la fecha cuenta en Instagram y en las publicaciones de Marketplace que la muestran)</p>
    <div class="fila-c"><button id="copiar-registro" type="button">Copiar resultados</button><button id="borrar-registro" type="button">Borrar registro</button></div>`;
    document.getElementById("copiar-registro").addEventListener("click", async () => {
      const t = [
        "N\xB0	Sitio	URL	T\xEDtulo	Precio	Estado	Fecha	Marca t\xEDtulo	Marca precio	Marca estado	Marca fecha	Avisos",
        ...registro.map((r) => [
          r.n,
          r.sitio,
          r.url,
          r.lectura.titulo ?? "",
          textoCampo(r.lectura, "precio")?.v ?? "",
          r.lectura.estado?.valor ?? "",
          r.lectura.fecha?.iso ?? "",
          r.marcas.titulo ?? "",
          r.marcas.precio ?? "",
          r.marcas.estado ?? "",
          r.marcas.fecha ?? "",
          r.lectura.avisos.join(" | ")
        ].join("	"))
      ].join("\n");
      await navigator.clipboard.writeText(t);
      document.getElementById("copiar-registro").textContent = "\xA1Copiado!";
    });
    document.getElementById("borrar-registro").addEventListener("click", async () => {
      registro = [];
      await guardarRegistro();
      dibujarRegistro();
      document.getElementById("lectura").innerHTML = "";
    });
  }
  document.getElementById("leer-pagina").addEventListener("click", async () => {
    const el = document.getElementById("lectura");
    el.innerHTML = `<p class="ayuda">Leyendo\u2026</p>`;
    try {
      const [pestana] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!pestana?.id || !pestana.url || !/^https?:/.test(pestana.url)) throw new Error("Abr\xED primero una publicaci\xF3n en una pesta\xF1a normal (http o https).");
      await chrome.scripting.executeScript({ target: { tabId: pestana.id }, files: ["lector.js"] });
      const [res] = await chrome.scripting.executeScript({ target: { tabId: pestana.id }, func: () => window.__pjLectura });
      const lectura = res?.result;
      if (!lectura) throw new Error("No pude leer la p\xE1gina.");
      let host = "";
      try {
        const u = new URL(lectura.url);
        host = u.hostname + u.pathname.slice(0, 40);
      } catch {
        host = lectura.url.slice(0, 60);
      }
      const fila = { n: registro.length + 1, sitio: lectura.sitio, url: host, lectura, marcas: { titulo: null, precio: null, estado: null, fecha: null } };
      registro.push(fila);
      await guardarRegistro();
      dibujarLectura(fila);
      dibujarRegistro();
    } catch (e) {
      el.innerHTML = `<p class="avisos-l">${esc(String(e.message ?? e))}</p>`;
    }
  });
  void cargarRegistro();
  document.getElementById("diagnostico").addEventListener("click", async () => {
    const msg = document.getElementById("diag-msg");
    try {
      const [pestana] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!pestana?.id || !pestana.url || !/^https?:/.test(pestana.url)) throw new Error("Abr\xED primero una publicaci\xF3n en una pesta\xF1a normal.");
      await chrome.scripting.executeScript({ target: { tabId: pestana.id }, files: ["diagnostico.js"] });
      const [res] = await chrome.scripting.executeScript({ target: { tabId: pestana.id }, func: () => window.__pjDiag });
      await navigator.clipboard.writeText(String(res?.result ?? ""));
      msg.textContent = "Copiado. Pegalo en el chat. Ojo: puede incluir t\xEDtulos y precios de lo que est\xE1s mirando; revisalo antes de compartir.";
    } catch (e) {
      msg.textContent = String(e.message ?? e);
    }
  });
  document.getElementById("abrir-fuentes").addEventListener("click", () => {
    void chrome.tabs.create({ url: chrome.runtime.getURL("fuentes.html") });
  });
  document.getElementById("version").textContent = "2026-11-16 22:20 UTC \xB7 674b264";
})();
