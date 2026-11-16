import { describe, expect, it } from "vitest";
import { leerPrecios } from "../src/ocr/precios";

describe("leerPrecios", () => {
  it("formato argentino con puntos", () => {
    const r = leerPrecios("PS5 Slim $1.869.999 contado");
    expect(r.precios).toEqual([{ texto: "$1.869.999", valor: 1869999, moneda: "ARS" }]);
  });
  it("con espacio después del $", () => {
    expect(leerPrecios("$ 850.000").precios[0].valor).toBe(850000);
  });
  it("sin separadores", () => {
    expect(leerPrecios("$850000").precios[0].valor).toBe(850000);
  });
  it("dólares", () => {
    const r = leerPrecios("USD 1.200 o U$S 1200");
    expect(r.precios.map((p) => [p.valor, p.moneda])).toEqual([[1200, "USD"], [1200, "USD"]]);
  });
  it("varios precios (antes / ahora): devuelve todos, no elige", () => {
    const r = leerPrecios("ANTES $1.500.000 AHORA $1.299.000");
    expect(r.precios.map((p) => p.valor)).toEqual([1500000, 1299000]);
  });
  it("por privado", () => {
    const r = leerPrecios("Consola nueva. Precio por privado");
    expect(r.porPrivado).toBe(true);
    expect(r.precios).toEqual([]);
  });
  it("sin precio", () => {
    expect(leerPrecios("Hola, vendo consola").precios).toEqual([]);
  });
});
