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
  it("no dice la edición", () => expect(mismoProducto(objetivo, identificar("PS5 Slim + Astro Bot + GT7")).motivo).toContain("digital"));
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
