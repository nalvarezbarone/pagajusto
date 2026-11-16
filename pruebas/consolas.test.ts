import { describe, expect, it } from "vitest";
import { identificar, mismoProducto } from "../src/identificador/consolas";

describe("identificar: consolas", () => {
  it("PS5 Slim Digital + Astro Bot + GT7 (caso del documento base)", () => {
    const f = identificar("Consola PlayStation 5 Slim Digital + Astro Bot + Gran Turismo 7");
    expect(f).toMatchObject({ esConsola: true, familia: "ps5", modelo: "slim", edicion: "digital", paquete: ["astro-bot", "gran-turismo-7"], paqueteNoReconocido: false });
  });
  it("Sony Playstation 5 consola Slim Standard + Astro Bot Y Gt7", () => {
    const f = identificar("Sony Playstation 5 consola Slim Standard + Juego Astro Bot Y Gt7");
    expect(f).toMatchObject({ familia: "ps5", modelo: "slim", edicion: "disco", paquete: ["astro-bot", "gran-turismo-7"] });
  });
  it("PS5 Pro 2TB", () => {
    expect(identificar("PS5 Pro 2TB con lector")).toMatchObject({ modelo: "pro", capacidad: "2tb", edicion: "disco" });
  });
  it("Xbox Series X y S", () => {
    expect(identificar("Xbox Series X 1TB negra")).toMatchObject({ familia: "xbox-series", modelo: "x", capacidad: "1tb" });
    expect(identificar("Consola Xbox Series S 512gb")).toMatchObject({ familia: "xbox-series", modelo: "s", capacidad: "512gb" });
  });
  it("Switch, OLED y Switch 2", () => {
    expect(identificar("Nintendo Switch OLED blanca")).toMatchObject({ familia: "switch", modelo: "oled" });
    expect(identificar("Nintendo Switch 2")).toMatchObject({ familia: "switch2" });
  });
  it("estado en el título", () => {
    expect(identificar("PS5 Slim usada impecable").estado).toBe("usado");
    expect(identificar("PS5 Slim nueva sellada").estado).toBe("nuevo");
    expect(identificar("PS5 reacondicionada").estado).toBe("reacondicionado");
  });
});

describe("identificar: exclusiones (casos difíciles)", () => {
  it.each([
    ["Joystick para PS5 DualSense", "joystick"],
    ["Control inalámbrico PS5 blanco", "joystick"],
    ["Funda de silicona para PS5 Slim", "accesorio"],
    ["Base de carga para joystick PS5", "accesorio"],
    ["Solo caja PS5 Slim", "caja"],
    ["PS5 para repuesto no enciende", "caja"],
    ["Juego para PS5 Spider-Man 2", "juego"],
    ["Headset gamer PS5", "accesorio"],
  ])("%s → excluido", (titulo, parte) => {
    const f = identificar(titulo);
    expect(f.esConsola).toBe(false);
    expect(f.excluidoPor).toContain(parte);
  });
  it("algo que no es consola", () => {
    expect(identificar("Heladera Samsung 308 L").esConsola).toBe(false);
  });
  it("un joystick que viene CON la consola sigue siendo consola", () => {
    expect(identificar("Consola PS5 Slim + 2 joystick DualSense").esConsola).toBe(true);
  });
});

describe("paquete no reconocido", () => {
  it("juego que no conocemos", () => {
    expect(identificar("PS5 Slim Digital + Juego Raro Que No Esta").paqueteNoReconocido).toBe(true);
  });
  it("sin paquete → no marca nada", () => {
    expect(identificar("PS5 Slim Digital 1TB").paqueteNoReconocido).toBe(false);
  });
  it("'combo' sin decir qué incluye", () => {
    expect(identificar("PS5 Slim combo juegos").paqueteNoReconocido).toBe(true);
  });
});

describe("mismoProducto", () => {
  const objetivo = identificar("PS5 Slim Digital + Astro Bot + Gran Turismo 7");
  it("mismo", () => expect(mismoProducto(objetivo, identificar("Playstation 5 Slim Digital Edition Astro Bot GT7")).igual).toBe(true));
  it("otro paquete", () => expect(mismoProducto(objetivo, identificar("PS5 Slim Digital + Fortnite")).motivo).toBe("otro paquete de juegos"));
  it("sin paquete ≠ con paquete", () => expect(mismoProducto(objetivo, identificar("PS5 Slim Digital")).igual).toBe(false));
  it("otra edición", () => expect(mismoProducto(objetivo, identificar("PS5 Slim con lector + Astro Bot + GT7")).motivo).toBe("otra edición (digital / disco)"));
  it("no dice la edición: se acepta como supuesto declarado", () => {
    const r = mismoProducto(objetivo, identificar("PS5 Slim + Astro Bot + GT7"));
    expect(r.igual).toBe(true);
    expect(r.supuestos?.join()).toContain("no dice la edición");
  });
  it("accesorio", () => expect(mismoProducto(objetivo, identificar("Joystick PS5")).igual).toBe(false));
  it("paquete no reconocido", () => expect(mismoProducto(objetivo, identificar("PS5 Slim Digital + Astro Bot + GT7 + Cosa Rara")).motivo).toBe("paquete no reconocido"));
});

describe("grado del usado", () => {
  it.each([
    ["PS5 Slim usada como nueva con caja", "como-nuevo"],
    ["PS5 Slim usada, buen estado, marcas de uso", "buen-estado"],
    ["PS5 Slim usada con detalles en el lector", "con-detalles"],
    ["PS5 Slim usada, reparada", "con-detalles"],
    ["PS5 Slim usada", null],
  ])("%s → %s", (t, g) => expect(identificar(t).gradoUsado).toBe(g));
});

it("palabras de estado después de los juegos no son un juego desconocido", () => {
  expect(identificar("PS5 Slim Digital + Astro Bot + Gran Turismo 7 usada impecable").paqueteNoReconocido).toBe(false);
  expect(identificar("PS5 Slim Digital + Astro Bot usada, buen estado, con caja").paqueteNoReconocido).toBe(false);
});

describe("marcas y palabras de marketing al final del título no son juegos desconocidos", () => {
  it.each([
    "Consola PS5 Slim Digital + Astro Bot + Gran Turismo 7 Sony",
    "PS5 PlayStation 5 con Astro Bot y Gran Turismo 7 Digital Bundle 2",
    "PS5 Playstation 5 Slim Digital Juegos Astro Bot Gt7",
    "Sony Playstation 5 consola Slim Standard + Juego Astro Bot Y Gt7",
  ])("%s", (t) => expect(identificar(t).paqueteNoReconocido).toBe(false));
  it("sigue marcando un juego que no conocemos", () => {
    expect(identificar("PS5 Slim Digital + Astro Bot + Juego Raro Sony").paqueteNoReconocido).toBe(true);
  });
});

describe("tiendas que devuelven de todo con la palabra 'xbox' (caso real, Megatone 16/11/2026)", () => {
  it.each([
    "Auriculares inalámbricos Xbox Bluetooth para Xbox Series X|S, XBX1",
    "Forza Horizon 5 - Xbox Series X",
    "Mortal Kombat 1 Xbox Series X",
    "Super Mario Odyssey Nintendo Switch",
    "Cable HDMI para Xbox Series X",
    "Estuche de viaje para Nintendo Switch OLED",
    "God Of War Ragnarok PS5",
    "Disco SSD 1TB compatible con PS5",
  ])("%s → NO es una consola", (titulo) => expect(identificar(titulo).esConsola).toBe(false));

  it.each([
    "Microsoft Xbox Series X 1tb - Soy Gamer -",
    "Consola Xbox Series S 512gb",
    "Xbox Series X Negra 1TB Microsoft",
    "Vendo Xbox series x",
    "Nueva PlayStation 5 Slim Digital + Astro Bot",
    "Oferta! PS5 Slim 1TB",
    "Sony PlayStation 5 consola Slim Standard + Juego Astro Bot Y Gt7",
    "PlayStation PS5 Slim digital 825GB",
    "Nintendo Switch OLED blanca",
    "Ps5 cambio por flores 💐",
    "Consola de juegos Sony PS5 Pro 2TB",
  ])("%s → SÍ es una consola", (titulo) => expect(identificar(titulo).esConsola).toBe(true));
});

describe("TÍTULOS REALES de la prueba del dueño (16/11/2026)", () => {
  it.each([
    "Base Vertical Consola PS5 Slim",
    "Stand Dehuka Compatible Con Ps5 Slim Y Ps5 Pro Con Ranuras Para 11 Discos",
    "Hub Usb Compatibles Con Ps5 Slim 5 Puertos Expansor Dehuka",
    "Kit 3 En 1 Ps5 Slim Dobe Cooler + Base + Soporte Tp5-3538",
    "Soporte Horizontal Dobe Para Ps5 Slim Tp5-3582 Acrilico - NEGRO TRANSPARENTE",
    "control inalámbrico rgb compatible con ps5 slim dehuka",
    "stand compatible con ps5 slim y ps5 pro dehuka",
    "ps5 digital disc drive playstation",
    "lectora disco consola sony 5 ps5 playstation",
  ])("%s → NO es la consola", (t) => expect(identificar(t).esConsola).toBe(false));

  it.each([
    "playstation ps5 slim digital 825gb sony",
    "PlayStation PS5 Slim digital 825GB",
    "Ps5 Playstation 5 Slim Edicion Digital 1Tb Blanco",
    "Consola Ps5 Slim, Con Lectora De 1tb + Fc 26 Dig, Marca Sony, Color Blanco.",
    "Consola de juegos Sony PS5 Pro 2TB",
    "Consola Sony Playstation 5 Slim Blanco 4k 825 Gb Digital",
  ])("%s → SÍ es la consola", (t) => expect(identificar(t).esConsola).toBe(true));

  it("'con lectora de 1tb' es la edición con disco, no el accesorio", () => {
    expect(identificar("Consola Ps5 Slim, Con Lectora De 1tb").edicion).toBe("disco");
  });
  it("'Astro' solo, en un pack de PS5, es Astro Bot", () => {
    expect(identificar("ps5 standard gran turismo 7 + astro playstation").paquete).toEqual(["astro-bot", "gran-turismo-7"]);
  });
  it("el pack con 2 dualsense no se compara con el de 1 joystick", () => {
    const objetivo = identificar("PS5 Slim Standard + Astro Bot + Gran Turismo 7");
    const dos = identificar("Sony Playstation 5 Slim Fisica 1tb Con 2 Dualsense Blanco");
    expect(dos.esConsola).toBe(true);
    expect(dos.joysticks).toBe(2);
    expect(identificar("Consola PS5 Slim + dos joystick").joysticks).toBe(2);
    expect(identificar("Consola PS5 Slim").joysticks).toBe(1);
    expect(mismoProducto(identificar("PS5 Slim Fisica 1tb"), dos).motivo).toBe("otra cantidad de joysticks");
    expect(objetivo.joysticks).toBe(1);
  });
  it("el paquete que buscamos, tal como lo escribe Megatone, es el mismo producto", () => {
    const objetivo = identificar("PS5 Slim Standard + Astro Bot + Gran Turismo 7");
    expect(mismoProducto(objetivo, identificar("ps5 standard gran turismo 7 + astro playstation")).igual).toBe(true);
  });
});

describe("RESUMEN REAL del dueño (16/11/2026): errores del filtro corregidos", () => {
  it.each([
    ["Sony Playstation 5 Slim Fisica 1tb Con 2 Dualsense Blanco", "disco"],
    ["Consola Playstation Ps5 Slim Disco 1tb Fortnite Bundle Blanco", "disco"],
    ["Consola Física Playstation 5 Slim, 2 Controles Ps5 National", "disco"],
    ["Consola Ps5 5 Slim Con Lectora + Gow Ragnarok Ps5 Soy Gamer", "disco"],
    ["Consola Ps5 Slim Digital + Juego Digital A Eleccion Sg", "digital"],
    ["Consola Playstation 5 Slim Sin Lector 825gb", "digital"],
    ["PS5 Slim Standard + Astro Bot + Gran Turismo 7", "disco"],
  ])("edición de %s → %s", (t, e) => expect(identificar(t).edicion).toBe(e));

  it("'1 Control' dentro del pack NO la convierte en joystick suelto (antes se descartaba por error)", () => {
    const f = identificar("Consola Playstation 5 Slim Disco Spiderman - Ps5 1 Control C/ Juego");
    expect(f.esConsola).toBe(true);
    expect(f.paquete).toEqual(["spider-man"]);
  });
  it("'+ dos joystick' dentro del pack", () => expect(identificar("Consola PS5 Slim + dos joystick").esConsola).toBe(true));
  it("un joystick suelto sigue excluido", () => {
    expect(identificar("Joystick Inalámbrico Bluetooth Compatible Con Ps5 Slim Pro").esConsola).toBe(false);
    expect(identificar("Control PS5 DualSense Blanco").esConsola).toBe(false);
  });
});

describe("modelo no indicado: se acepta con un supuesto declarado", () => {
  const objetivo = identificar("PS5 Slim Digital + Astro Bot + Gran Turismo 7");
  it("'Consola Ps5 Digital + Juegos Astro Bot + Gran Turismo 7' (sin 'Slim')", () => {
    const r = mismoProducto(objetivo, identificar("Consola Ps5 Digital + Juegos Astro Bot + Gran Turismo 7"));
    expect(r.igual).toBe(true);
    expect(r.supuestos?.[0]).toContain("no dice el modelo");
  });
  it("si dice OTRO modelo, se descarta igual", () => {
    expect(mismoProducto(objetivo, identificar("Consola PS5 Pro Digital + Astro Bot + Gran Turismo 7")).motivo).toBe("otro modelo");
  });
});

describe("RESUMEN REAL, 2ª vuelta (16/11/2026)", () => {
  const objetivo = identificar("PS5 Slim Standard + Astro Bot + Gran Turismo 7");
  it("'Std' = Standard: el combo exacto de Megatone ES el producto buscado (se descartaba por error)", () => {
    const f = identificar("Combo Playstation: Consola Ps5 Slim Std Astro Bot Y Gt7 Blanca");
    expect(f.edicion).toBe("disco");
    expect(f.paquete).toEqual(["astro-bot", "gran-turismo-7"]);
    expect(mismoProducto(objetivo, f).igual).toBe(true);
  });
  it("'Disk Edition' (con k) es edición con disco", () => expect(identificar("Consola Sony Playstation 5 Slim Disk Edition de 1 TB blanca").edicion).toBe("disco"));
  it("GOW = God of War: es un juego conocido, no 'paquete no reconocido'", () => {
    expect(identificar("Consola Ps5 5 Slim Con Lectora + Gow Ragnarok Ps5 Soy Gamer").paqueteNoReconocido).toBe(false);
  });
  it("sigue descartando lo que corresponde", () => {
    expect(identificar("Unidad De Disco Para Ps5 Digital Edition Slim Blanco").esConsola).toBe(false);
    expect(identificar("Ventilador Enfriador Para Ps5 Slim 2 Velocidades Led Negro").esConsola).toBe(false);
    expect(mismoProducto(objetivo, identificar("Consola PlayStation 5 Pro Digital de 2 TB Blanca (CFI-7020)")).motivo).toBe("otro modelo");
  });
});

describe("detalle: dice POR QUÉ se descartó (para depurar)", () => {
  it("accesorio: la palabra que lo delató", () => expect(identificar("Ventilador Enfriador Para Ps5 Slim").detalle).toContain("ventilador"));
  it("paquete no reconocido: las palabras que sobraron", () => {
    const f = identificar("Consola Ps5 Slim + Astro Bot + Cosa Rara");
    expect(f.paqueteNoReconocido).toBe(true);
    expect(f.detalle).toContain("cosa rara");
  });
  it("'Play 5' es una PS5", () => {
    const f = identificar("Play 5 Sony Slim Digital 825 Gb Con 2 Juegos De Regalo");
    expect(f.esConsola).toBe(true);
    expect(f.familia).toBe("ps5");
  });
});
