import { describe, expect, it } from "vitest";
import { consejoDeEvento, consejosDePrecio, EVENTOS, type Evento } from "../src/consejos/calendario";
import { calcular } from "../src/calculo/filtro";
import { identificar } from "../src/identificador/consolas";

// Eventos INVENTADOS, solo para probar la lógica.
const evs: Evento[] = [
  { nombre: "Evento A de prueba", desde: "2026-12-10", hasta: "2026-12-12", fuente: "prueba" },
  { nombre: "Evento B de prueba", desde: "2027-03-01", hasta: "2027-03-03", fuente: "prueba" },
];

describe("consejoDeEvento", () => {
  it("faltan X días, sin decir 'esperá'", () => {
    const c = consejoDeEvento("2026-12-01", evs)!;
    expect(c).toContain("Faltan 9 días");
    expect(c.toLowerCase()).not.toContain("esper");
  });
  it("evento en curso", () => expect(consejoDeEvento("2026-12-11", evs)).toContain("en curso"));
  it("muy lejos: no dice nada", () => expect(consejoDeEvento("2026-10-01", evs)).toBeNull());
  it("1 día", () => expect(consejoDeEvento("2026-12-09", evs)).toContain("Faltan 1 día "));
  it("sin eventos: nada", () => expect(consejoDeEvento("2026-12-01", [])).toBeNull());
  it("fecha estimada se avisa", () => expect(consejoDeEvento("2026-11-16", EVENTOS)).toContain("(fecha estimada)"));
  it("el calendario real no trae fechas sin fuente", () => EVENTOS.forEach((e) => expect(e.fuente).toBeTruthy()));
});

describe("consejosDePrecio", () => {
  it("avisa de precios en efectivo sin sumarlos al número", () => {
    const objetivo = identificar("PS5 Slim Digital + Astro Bot + Gran Turismo 7");
    const r = calcular([{ titulo: "PS5 Slim Digital + Astro Bot + Gran Turismo 7", precio: 700, moneda: "ARS", tipoPrecio: "efectivo", fuente: "tienda", vendedor: "tienda-grande", hayStock: true, fecha: null, estado: "nuevo" }],
      { objetivo, hoy: "2026-11-16", cotizacionDolar: null });
    expect(r.cantidad).toBe(0);
    expect(consejosDePrecio(r, (n) => `$${n}`)[0]).toContain("efectivo desde $700");
  });
});
