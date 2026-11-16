// Identificador de consolas: convierte un título de publicación en una "ficha" del producto.
// Regla del documento: si no se puede asegurar que es el mismo producto, no se adivina.

export type Familia = "ps5" | "xbox-series" | "switch" | "switch2";
export type ModeloConsola = "slim" | "pro" | "original" | "x" | "s" | "oled" | "lite" | "standard";
export type Edicion = "digital" | "disco";
export type EstadoTitulo = "nuevo" | "usado" | "reacondicionado";
/** Grado de un usado (simple): como nuevo, buen estado, con detalles (se excluye) o sin dato (null). */
export type GradoUsado = "como-nuevo" | "buen-estado" | "con-detalles";

export interface Ficha {
  /** true si es una consola (no accesorio, ni juego suelto). */
  esConsola: boolean;
  /** Motivo si NO es una consola o si se excluye. */
  excluidoPor: string | null;
  familia: Familia | null;
  modelo: ModeloConsola | null;
  edicion: Edicion | null;
  capacidad: string | null; // "825gb", "1tb", "2tb"…
  /** Juegos de paquete reconocidos (nombres normalizados), ordenados. */
  paquete: string[];
  /** El título parece traer un paquete, pero hay cosas que no reconocemos. */
  paqueteNoReconocido: boolean;
  estado: EstadoTitulo | null;
  gradoUsado: GradoUsado | null;
}

const sinAcentos = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Cosas que NO son la consola. Se revisan primero.
const EXCLUSIONES: Array<[RegExp, string]> = [
  [/\b(funda|case|carcasa|skin|vinilo|soporte|base de carga|estacion de carga|cargador|cable|hdmi|tarjeta de memoria|ssd|disco rigido)\b/, "accesorio"],
  [/\b(headset|auricular(?:es)?|camara|vr2?|lentes|volante|teclado|mouse)\b/, "accesorio"],
  [/\b(joystick|joystics|control(?:ador)?(?: inalambrico)?|mando|dualsense|dualshock|gamepad)\b(?!.*\b(?:consola|console)\b)/, "joystick/control suelto"],
  [/\b(solo caja|caja vacia|solo la caja|sin consola|para repuesto|repuestos?|para reparar|no funciona|no enciende|defectuos[ao])\b/, "caja vacía / repuesto / con fallas"],
  [/\b(juego|juegos|disco de juego|cd)\s+(?:de |para |del )?(?:ps5|ps4|playstation|xbox|switch|nintendo)\b(?!.*\bconsola\b)/, "juego suelto"],
  [/^\s*(?:juego|videojuego)\b/, "juego suelto"],
];

// Juegos de paquetes conocidos. Se pueden ir sumando; lo que no esté acá baja la confianza.
const JUEGOS: Array<[RegExp, string]> = [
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
  [/diablo/, "diablo"],
];

const PISTAS_PAQUETE = /(\+|\bcon\b.*\bjuegos?\b|\bincluye\b|\bcombo\b|\bbundle\b|\bpack\b|\bpaquete\b|\bjuegos?\b)/;

export function identificar(tituloOriginal: string): Ficha {
  const t = sinAcentos(tituloOriginal).replace(/\s+/g, " ").trim();
  const ficha: Ficha = {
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
  };

  // 1) Familia (se anota DÓNDE aparece en el título: un nombre de consola al final suele ser un juego o accesorio "para" esa consola)
  const PATRONES_FAMILIA: Array<[RegExp, Familia]> = [
    [/\bswitch\s?2\b/, "switch2"],
    [/\b(?:nintendo )?switch\b/, "switch"],
    [/\b(?:ps5|ps 5|playstation ?5|play ?station ?5)\b/, "ps5"],
    [/\bxbox\b.*\bseries\b|\bxbox series\b|\bseries [xs]\b/, "xbox-series"],
  ];
  let posFamilia = -1;
  for (const [regex, fam] of PATRONES_FAMILIA) {
    const m = regex.exec(t);
    if (m) { ficha.familia = fam; posFamilia = m.index; break; }
  }

  // 2) Exclusiones (accesorios, juegos sueltos, repuestos...)
  for (const [regex, motivo] of EXCLUSIONES) {
    const m = regex.exec(t);
    if (m) {
      // "Consola PS5 + 2 joystick" / "con joystick" / "incluye control": el joystick viene en el pack, no es el producto.
      if (motivo === "joystick/control suelto" && /(\+|\bcon\b|\bincluye\b|\by\b)\s*(\d+\s*)?$/.test(t.slice(0, m.index))) continue;
      ficha.excluidoPor = motivo;
      return ficha;
    }
  }
  if (!ficha.familia) {
    ficha.excluidoPor = "no se reconoce una consola";
    return ficha;
  }
  // Si antes del nombre de la consola hay OTRAS palabras (que no sean "consola", la marca, "nueva", "vendo"…), el título empieza con otro nombre:
  // es un videojuego o un accesorio ("Forza Horizon 5 - Xbox Series X", "Cable para PS5"), no la consola.
  if (!/\b(?:consola|console)\b/.test(t) && posFamilia > 0) {
    const permitidas = /^(?:sony|microsoft|nintendo|playstation|xbox|nueva?s?|nuevo|original|oficial|pack|combo|bundle|oferta|promo|sellad[ao]|usad[ao]|reacondicionad[ao]|impecable|vendo|cambio|se|vende|excelente|barata?o?|liquido|mega|super|gran|la|el|una?|de|mi|muy|buen|estado|con|caja|y|e|en|ps|[-–|+:,.()!¡¿?•*]+|\d+)$/;
    const sobrantes = t.slice(0, posFamilia).split(/\s+/).map((w) => w.replace(/[^a-z0-9ñ]/g, "")).filter((w) => w && !permitidas.test(w));
    if (sobrantes.length > 0) {
      ficha.excluidoPor = "videojuego o accesorio (el título empieza con otro nombre antes de la consola)";
      return ficha;
    }
  }
  // "… para Xbox Series X|S", "compatible con PS5": es algo PARA la consola.
  if (!/\b(?:consola|console)\b/.test(t) && /\b(?:para|compatible con|compatible|for)\s+(?:la\s+|el\s+)?(?:consola\s+)?(?:ps5|playstation|xbox|switch|nintendo)/.test(t)) {
    ficha.excluidoPor = "accesorio o juego para la consola";
    return ficha;
  }
  ficha.esConsola = true;

  // 3) Modelo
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

  // 4) Edición (PS5 y Xbox Series X; la Series S y Switch no tienen esa distinción)
  if (/\b(digital|digital edition|sin lector|sin disco)\b/.test(t)) ficha.edicion = "digital";
  else if (/\b(con lector|con disco|disc edition|edicion con disco|lectora|standard disc)\b/.test(t)) ficha.edicion = "disco";
  else if (/\bstandard\b/.test(t) && ficha.familia === "ps5") ficha.edicion = "disco"; // "Standard" de PS5 = con lector (suposición de Sony; ver docs)

  // 5) Capacidad
  const cap = t.match(/\b(\d{3,4})\s?gb\b|\b(\d)\s?tb\b/);
  if (cap) ficha.capacidad = cap[1] ? `${cap[1]}gb` : `${cap[2]}tb`;

  // 6) Estado según el título
  if (/\b(reacondicionad[ao]|refurbished|reacondicionada)\b/.test(t)) ficha.estado = "reacondicionado";
  else if (/\b(usad[ao]|segunda mano|impecable|como nueva?|poco uso|\d+ meses? de uso)\b/.test(t)) ficha.estado = "usado";
  else if (/\b(nuev[ao]|sellad[ao]|0 ?km|cerrad[ao])\b/.test(t)) ficha.estado = "nuevo";

  // 6b) Grado del usado. "Con detalles" gana si aparece cualquier señal de falla o reparación.
  if (/\b(detalles?|falla[s]?|rayon(?:es)?|rota|roto|reparad[ao]|piezas cambiadas|sin garantia de funcionamiento|desgaste fuerte|golpe[s]?|fisura)\b/.test(t)) ficha.gradoUsado = "con-detalles";
  else if (/\b(como nuev[ao]|impecable|con caja|caja original|poco uso|\d+ meses? de uso|casi nuev[ao])\b/.test(t)) ficha.gradoUsado = "como-nuevo";
  else if (/\b(buen estado|muy buen estado|funciona perfecto|funciona bien|marcas? de uso|detalles? esteticos? minimos?)\b/.test(t)) ficha.gradoUsado = "buen-estado";

  // 7) Paquete de juegos
  const encontrados = new Set<string>();
  let resto = t;
  for (const [regex, nombre] of JUEGOS) {
    if (regex.test(t)) {
      encontrados.add(nombre);
      resto = resto.replace(regex, " ");
    }
  }
  ficha.paquete = [...encontrados].sort();
  // ¿Hay indicios de paquete con algo que no reconocemos? Miramos lo que queda después de "+" / "incluye" / "con".
  const m = resto.match(/(?:\+|\bincluye\b|\bcon\b|\bcombo\b|\bbundle\b)\s*(.+)$/);
  if (m) {
    const cola = m[1]
      .replace(/\b(?:1|2|3|\d+)\s?(?:tb|gb)\b/g, " ")
      .replace(/\b(?:joystick|control(?:es)?|mando|dualsense|consola|console|digital|disco|lector|slim|pro|standard|edition|sony|microsoft|bundle|pack|combo|edicion|version|blanc[ao]|negr[ao]|nuev[ao]|usad[ao]|sellad[ao]|argentina|ar|local|fisic[ao]|impecable|reacondicionad[ao]|como|estado|buen|muy|detalles?|caja|uso|poco|casi|meses|mes|perfecto|funciona|bien|marcas?|garantia|envio|gratis|oficial|original|en|cuotas?|sin|interes|de|la|el|y|e|o|con|para|un|una|incluye|juegos?|ps5|playstation|5|xbox|series|x|s|nintendo|switch)\b/g, " ")
      .replace(/[^a-z0-9]+/g, " ")
      .replace(/\b\d{1,2}\b/g, " ") // números sueltos ("bundle 2")
      .trim();
    if (cola.length >= 3) ficha.paqueteNoReconocido = true;
  }
  if (!ficha.paqueteNoReconocido && ficha.paquete.length === 0 && PISTAS_PAQUETE.test(t) && /\bjuegos?\b|\bcombo\b|\bbundle\b|\bpack\b/.test(t)) {
    ficha.paqueteNoReconocido = true;
  }

  return ficha;
}

/** ¿Son "el mismo producto"? Solo compara lo que está bien definido en ambas fichas. */
export function mismoProducto(objetivo: Ficha, otra: Ficha): { igual: boolean; motivo?: string } {
  if (!otra.esConsola) return { igual: false, motivo: otra.excluidoPor ?? "no es una consola" };
  if (objetivo.familia !== otra.familia) return { igual: false, motivo: "otra familia de consola" };
  if (objetivo.modelo && otra.modelo !== objetivo.modelo) return { igual: false, motivo: "otro modelo" };
  if (objetivo.edicion && otra.edicion && objetivo.edicion !== otra.edicion) return { igual: false, motivo: "otra edición (digital / disco)" };
  if (objetivo.edicion && !otra.edicion) return { igual: false, motivo: "no dice si es digital o con disco" };
  if (objetivo.capacidad && otra.capacidad && objetivo.capacidad !== otra.capacidad) return { igual: false, motivo: "otra capacidad" };
  if (otra.paqueteNoReconocido) return { igual: false, motivo: "paquete no reconocido" };
  const a = objetivo.paquete.join("|");
  const b = otra.paquete.join("|");
  if (a !== b) return { igual: false, motivo: "otro paquete de juegos" };
  return { igual: true };
}
