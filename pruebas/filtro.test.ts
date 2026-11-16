import { describe, expect, it } from "vitest";
import { calcular, type Publicacion } from "../src/calculo/filtro";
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
