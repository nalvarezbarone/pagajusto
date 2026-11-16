import { describe, expect, it } from "vitest";
import { calcular, calcularEscalonado, type Publicacion } from "../src/calculo/filtro";
import { identificar } from "../src/identificador/consolas";

const objetivo = identificar("PS5 Slim Digital + Astro Bot + Gran Turismo 7");
const TITULO = "PlayStation 5 Slim Digital + Astro Bot + Gran Turismo 7";
const base = (o: Partial<Publicacion> = {}): Publicacion => ({
  titulo: TITULO, precio: 1000, moneda: "ARS", tipoPrecio: "contado", fuente: "tienda",
  vendedor: "tienda-grande", hayStock: true, fecha: null, estado: "nuevo", ...o,
});
const op = { objetivo, hoy: "2026-11-16", cotizacionDolar: 1000 };
const motivos = (r: ReturnType<typeof calcular>) => r.descartadas.map((d) => d.motivo);

describe("descartes", () => {
  it("agotado", () => expect(motivos(calcular([base({ hayStock: false })], op))).toEqual(["agotado"]));
  it("no disponible en tu ubicación", () => expect(motivos(calcular([base({ noDisponibleUbicacion: true })], op))[0]).toContain("ubicación"));
  it("efectivo no cuenta", () => expect(motivos(calcular([base({ tipoPrecio: "efectivo" })], op))[0]).toContain("efectivo"));
  it("sin impuestos se ignora", () => expect(motivos(calcular([base({ tipoPrecio: "sin-impuestos" })], op))[0]).toContain("sin impuestos"));
  it("otra versión (sin paquete)", () => expect(motivos(calcular([base({ titulo: "PS5 Slim Digital" })], op))[0]).toBe("otro paquete de juegos"));
  it("accesorio", () => expect(motivos(calcular([base({ titulo: "Joystick PS5" })], op))[0]).toContain("joystick"));
  it("Instagram de hace 31 días", () => {
    const r = calcular([base({ fuente: "instagram", fecha: "2026-10-16" })], op);
    expect(motivos(r)[0]).toContain("31 días");
  });
  it("Instagram de hace 30 días entra", () => expect(calcular([base({ fuente: "instagram", fecha: "2026-10-17" })], op).cantidad).toBe(1));
  it("Marketplace vendida", () => expect(motivos(calcular([base({ fuente: "marketplace", vendida: true })], op))[0]).toContain("vendida"));
  it("Instagram sin fecha entra pero con aviso", () => {
    const r = calcular([base({ fuente: "instagram" })], op);
    expect(r.cantidad).toBe(1);
    expect(r.usadas[0].avisos.join()).toContain("sin fecha");
  });
});

describe("la publicación que se está mirando", () => {
  it("siempre cuenta, aunque su título sea raro o esté vieja", () => {
    const r = calcular([base({ titulo: "algo raro", esLaVista: true, fuente: "instagram", fecha: "2020-01-01" })], op);
    expect(r.cantidad).toBe(1);
  });
});

describe("dólares", () => {
  it("convierte con la cotización", () => {
    const r = calcular([base({ precio: 2, moneda: "USD" })], op);
    expect(r.usadas[0].precioPesos).toBe(2000);
  });
  it("sin cotización: se descarta y lo dice", () => {
    const r = calcular([base({ moneda: "USD" })], { ...op, cotizacionDolar: null });
    expect(motivos(r)[0]).toContain("cotización");
  });
});

describe("mediana, confianza y semáforo", () => {
  const nueve = [950, 980, 1000, 1000, 1010, 1020, 1030, 1050, 1060].map((p) => base({ precio: p }));
  it("9 precios: muy confiable, mediana 1010", () => {
    const r = calcular(nueve, op);
    expect(r.confianza).toBe("muy-confiable");
    expect(r.medianaGeneral).toBe(1010);
  });
  it("semáforo con el precio visto", () => {
    const r = calcular([...nueve, base({ precio: 1300, esLaVista: true })], op);
    expect(r.semaforo).toBe("caro");
    expect(r.precioVisto).toBe(1300);
  });
  it("menos de 3 precios: no hay número", () => {
    const r = calcular([base(), base({ precio: 1100 })], op);
    expect(r.medianaGeneral).toBeNull();
    expect(r.semaforo).toBeNull();
    expect(r.confianza).toBe("pocos-datos");
  });
  it("mediana por tipo de vendedor; los vacíos no existen (no se inventan)", () => {
    const r = calcular([base({ precio: 1000 }), base({ precio: 1200, vendedor: "mercado-libre" }), base({ precio: 1400, vendedor: "mercado-libre" })], op);
    expect(r.medianaPorVendedor["tienda-grande"]).toEqual({ mediana: 1000, cantidad: 1 });
    expect(r.medianaPorVendedor["mercado-libre"]).toEqual({ mediana: 1300, cantidad: 2 });
    expect(r.medianaPorVendedor.importador).toBeUndefined();
  });
});

describe("nuevo / usado (Hito 10)", () => {
  const usado = (o: Partial<Publicacion> = {}) => base({ estado: "usado", fuente: "marketplace", vendedor: "informal", fecha: "2026-11-10", ...o });
  const opU = { ...op, estadoBuscado: "usado" as const };
  it("buscando nuevo, descarta usados", () => expect(motivos(calcular([usado()], op))[0]).toContain("es usado"));
  it("buscando usado, descarta nuevos", () => expect(motivos(calcular([base()], opU))[0]).toContain("es nuevo"));
  it("reacondicionado va aparte (no entra ni en nuevo ni en usado)", () => {
    expect(motivos(calcular([base({ estado: "reacondicionado" })], op))[0]).toContain("reacondicionado");
    expect(motivos(calcular([base({ estado: "reacondicionado" })], opU))[0]).toContain("reacondicionado");
  });
  it("usado con detalles se excluye", () => expect(motivos(calcular([usado({ gradoUsado: "con-detalles" })], opU))[0]).toContain("con detalles"));
  it("sin estado en título ni dato: se descarta", () => {
    expect(motivos(calcular([base({ estado: null, titulo: TITULO })], op))[0]).toContain("no dice si es nuevo o usado");
  });
  it("estado se saca del título si no viene", () => {
    const r = calcular([base({ estado: undefined, titulo: TITULO + " usada impecable", fuente: "marketplace", vendedor: "informal", fecha: "2026-11-10" })], opU);
    expect(r.cantidad).toBe(1);
  });
  it("más de la mitad sin grado: baja un nivel (8 → orientativo)", () => {
    const r = calcular([1, 2, 3, 4, 5, 6, 7, 8].map((i) => usado({ precio: 1000 + i })), opU);
    expect(r.bajoPorFaltaDeGrado).toBe(true);
    expect(r.confianza).toBe("orientativo");
  });
  it("con grado conocido no baja", () => {
    const r = calcular([1, 2, 3, 4, 5, 6, 7, 8].map((i) => usado({ precio: 1000 + i, gradoUsado: "buen-estado" })), opU);
    expect(r.bajoPorFaltaDeGrado).toBe(false);
    expect(r.confianza).toBe("muy-confiable");
  });
  it("la que mirás cuenta aunque sea de otro estado", () => {
    expect(calcular([base({ esLaVista: true })], opU).cantidad).toBe(1);
  });
});

describe("supuesto 'no dice el modelo' baja la confianza", () => {
  const objetivo2 = identificar("PS5 Slim Digital + Astro Bot + Gran Turismo 7");
  const t = (titulo: string, precio: number): Publicacion => ({ titulo, precio, moneda: "ARS", tipoPrecio: "contado", fuente: "tienda", vendedor: "tienda-grande", hayStock: true, fecha: null, estado: "nuevo" });
  const opc = { objetivo: objetivo2, hoy: "2026-11-16", cotizacionDolar: null };
  it("8 precios con modelo → muy confiable", () => {
    const r = calcular(Array.from({ length: 8 }, (_, i) => t("Consola PS5 Slim Digital + Astro Bot + Gran Turismo 7", 1800000 + i)), opc);
    expect(r.confianza).toBe("muy-confiable");
    expect(r.bajoPorSupuestos).toBe(false);
  });
  it("8 precios SIN modelo (más de la mitad con supuesto) → baja a orientativo y lo dice", () => {
    const r = calcular(Array.from({ length: 8 }, (_, i) => t("Consola Ps5 Digital + Juegos Astro Bot + Gran Turismo 7", 1800000 + i)), opc);
    expect(r.cantidad).toBe(8);
    expect(r.bajoPorSupuestos).toBe(true);
    expect(r.confianza).toBe("orientativo");
    expect(r.usadas[0].avisos.join()).toContain("no dice el modelo");
  });
});

describe("comparación por escalones: 'englobar las consolas' (pedido del dueño, 16/11/2026)", () => {
  const obj = identificar("PS5 Slim Standard + Astro Bot + Gran Turismo 7");
  const pub = (titulo: string, precio: number): Publicacion => ({ titulo, precio, moneda: "ARS", tipoPrecio: "contado", fuente: "mercado-libre", vendedor: "mercado-libre", hayStock: true, fecha: null, estado: "nuevo" });
  const opc = { objetivo: obj, hoy: "2026-11-16", cotizacionDolar: null };

  it("si el exacto alcanza (3 o más), no amplía", () => {
    const r = calcularEscalonado([1, 2, 3].map((i) => pub("Consola Ps5 Slim Standard + Astro Bot + Gran Turismo 7", 2000000 + i)), opc);
    expect(r.nivel.id).toBe(0);
    expect(r.cantidad).toBe(3);
  });

  it("con pocos exactos, amplía al mismo modelo y edición con CUALQUIER paquete, y lo dice", () => {
    const lista = [
      pub("Consola Ps5 Slim Standard + Astro Bot + Gran Turismo 7", 2099999),
      pub("Sony PlayStation 5 Slim 1TB Standard color blanco", 1733000),
      pub("Consola Playstation 5 Slim Disco Edicion Standard 1tb", 1869925),
      pub("Consola Playstation 5 Slim Disco 1tb Fortnite Bundle", 2100000),
      pub("Consola Ps5 Slim Digital + Astro Bot + Gran Turismo 7", 1699999),
    ];
    const r = calcularEscalonado(lista, opc);
    expect(r.intentos.map((i) => [i.nivel.id, i.cantidad])).toEqual([[0, 1], [1, 4]]);
    expect(r.nivel.id).toBe(1);
    expect(r.cantidad).toBe(4);
    expect(r.descartadas.map((d) => d.motivo)).toEqual(["otra edición (digital / disco)"]);
  });

  it("si aun así no alcanza, engloba la consola en sí (cualquier edición)", () => {
    const lista = [
      pub("Consola Ps5 Slim Standard + Astro Bot + Gran Turismo 7", 2099999),
      pub("Consola Ps5 Slim Digital + Astro Bot + Gran Turismo 7", 1699999),
      pub("Consola Ps5 Slim Digital 825gb", 1955477),
    ];
    const r = calcularEscalonado(lista, opc);
    expect(r.nivel.id).toBe(2);
    expect(r.cantidad).toBe(3);
  });

  it("los accesorios y otros modelos NUNCA entran, por más que se amplíe", () => {
    const lista = [
      pub("Consola Ps5 Slim Standard + Astro Bot + Gran Turismo 7", 2099999),
      pub("Joystick Ps5 Dualsense", 90000),
      pub("Base Vertical Consola PS5 Slim", 79999),
      pub("Consola PlayStation 5 Pro Digital 2 TB", 2799999),
      pub("Astro Bot Ps5 Fisico Nuevo", 118800),
    ];
    const r = calcularEscalonado(lista, opc);
    expect(r.nivel.id).toBe(2);
    expect(r.cantidad).toBe(1);
    expect(r.medianaGeneral).toBeNull();
  });

  it("en los escalones ampliados nunca dice 'muy confiable'", () => {
    const lista = Array.from({ length: 9 }, (_, i) => pub(i % 2 ? "Consola Ps5 Slim Digital 825gb" : "Consola Ps5 Slim Standard 1tb", 1800000 + i));
    const r = calcularEscalonado(lista, opc);
    expect(r.nivel.id).toBeGreaterThan(0);
    expect(r.confianza).not.toBe("muy-confiable");
  });

  it("publicación que no dice si es digital o con disco: entra con supuesto", () => {
    const r = calcular([pub("Consola Ps5 Slim + Astro Bot + Gran Turismo 7", 2000000)], opc);
    expect(r.cantidad).toBe(1);
    expect(r.usadas[0].avisos.join()).toContain("no dice la edición");
  });
});

describe("canales que no coinciden (ML vs. tiendas)", () => {
  const sw = identificar("Consola Nintendo Switch 2");
  const opSw = { objetivo: sw, hoy: "2026-11-16", cotizacionDolar: null };
  const pub = (precio: number, vendedor: Publicacion["vendedor"]): Publicacion => ({
    titulo: "Consola Nintendo Switch 2", precio, moneda: "ARS", tipoPrecio: "contado",
    fuente: vendedor === "mercado-libre" ? "mercado-libre" : "tienda", vendedor, hayStock: true, fecha: null, estado: "nuevo",
  });
  // Precios reales de la prueba del 16/11/2026
  const ml = [1247000, 1230000, 1535000, 1289000, 1289990, 1640000].map((p) => pub(p, "mercado-libre"));
  const tiendas = [1739099, 1749999, 1772999].map((p) => pub(p, "tienda-grande"));

  it("con más de 20% de diferencia no hay semáforo, la confianza baja y se informan los dos números", () => {
    const r = calcular([...ml, ...tiendas, { ...pub(1500000, "mercado-libre"), esLaVista: true }], opSw);
    expect(r.desacuerdoCanales).not.toBeNull();
    expect(r.desacuerdoCanales!.diferencia).toBeGreaterThan(0.2);
    expect(r.confianza).toBe("orientativo");
    expect(r.semaforo).toBeNull();
  });
  it("si coinciden, todo sigue igual", () => {
    const r = calcular([...[1000, 1010, 1020, 1030].map((p) => pub(p, "mercado-libre")), ...[1050, 1060, 1070, 1080].map((p) => pub(p, "tienda-grande"))], opSw);
    expect(r.desacuerdoCanales).toBeNull();
    expect(r.confianza).toBe("muy-confiable");
  });
  it("con un solo precio en un canal no se compara (sería ruido)", () => {
    const r = calcular([...ml, pub(1749999, "tienda-grande")], opSw);
    expect(r.desacuerdoCanales).toBeNull();
  });
});

describe("títulos que empiezan con 'Paquete'", () => {
  it("'Paquete Nintendo Switch 2 + Mario Kart World' ya no se descarta como videojuego", () => {
    expect(identificar("Paquete Nintendo Switch 2 + Mario Kart World").excluidoPor).toBeNull();
  });
});
