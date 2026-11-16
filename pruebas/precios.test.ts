import { describe, expect, it } from "vitest";
import { leerPrecios } from "../src/ocr/precios";

describe("leerPrecios", () => {
  it("formato argentino con puntos", () => {
    const r = leerPrecios("PS5 Slim $1.869.999 contado");
    expect(r.precios).toEqual([{ tipo: "base", texto: "$1.869.999", valor: 1869999, moneda: "ARS", posibleDolares: false }]);
  });
  it("con espacio después del $", () => {
    expect(leerPrecios("$ 850.000").precios[0].valor).toBe(850000);
  });
  it("sin separadores", () => {
    expect(leerPrecios("$850000").precios[0].valor).toBe(850000);
  });
  it("dólares", () => {
    const r = leerPrecios("USD 1.200 o U$S 1200");
    expect(r.precios.map((p) => [p.valor, p.moneda])).toEqual([[1200, "USD"]]); // mismo precio dos veces: se cuenta una sola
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
  it("símbolo atrás: 655$ y 559 $", () => {
    expect(leerPrecios("655$").precios.map((p) => p.valor)).toEqual([655]);
    expect(leerPrecios("559 $").precios.map((p) => p.valor)).toEqual([559]);
  });
  it("monto bajo con $ se marca como posible dólares", () => {
    expect(leerPrecios("$559").precios[0].posibleDolares).toBe(true);
    expect(leerPrecios("$950.000").precios[0].posibleDolares).toBe(false);
  });
  it("NO pega el número de la línea de abajo (caso real: $950 000 / 510)", () => {
    const r = leerPrecios("$950 000\n510 vistas");
    expect(r.precios.map((p) => p.valor)).toEqual([950000]);
  });
  it("NO pega tres grupos con espacios", () => {
    expect(leerPrecios("$950 000 510").precios.map((p) => p.valor)).not.toContain(950000510);
  });
  it("no repite el mismo precio", () => {
    expect(leerPrecios("$950.000 y otra vez $950.000").precios).toHaveLength(1);
  });
  describe("separa precio base de cuotas y otras opciones (caso real de Mercado Libre)", () => {
    const texto = [
      "Sony Playstation 5 consola Slim",
      "Standard + Juego Astro Bot Y Gt7",
      "$ 2.099.999",
      "Mismo precio 18 cuotas de $ 116.666",
      "tarjeta Mercado Pago",
      "15% OFF en 1 cuota",
      "Otra opción de compra",
      "$ 1.795.999",
      "Mejor precio",
    ].join("\n");
    const r = leerPrecios(texto);
    it("el base es el de arriba", () => expect(r.base?.valor).toBe(2099999));
    it("la cuota no es base", () => expect(r.precios.find((p) => p.valor === 116666)?.tipo).toBe("cuota"));
    it("la otra opción no es base", () => expect(r.precios.find((p) => p.valor === 1795999)?.tipo).toBe("otra-opcion"));
  });
  it("precio sin impuestos no es base", () => {
    const r = leerPrecios("$ 1.000.000\nPrecio sin impuestos nacionales $ 826.446");
    expect(r.base?.valor).toBe(1000000);
    expect(r.precios[1].tipo).toBe("sin-impuestos");
  });
  it("REGRESIÓN real: '$1 000 000' con espacios es un millón", () => {
    expect(leerPrecios("$1 000 000").precios[0].valor).toBe(1000000);
    expect(leerPrecios("$ 2 099 999").precios[0].valor).toBe(2099999);
    expect(leerPrecios("$12 600 000").precios[0].valor).toBe(12600000);
  });
  it("'$950 000 510' (texto pegado) no se convierte en 950 millones", () => {
    expect(leerPrecios("$950 000 510").precios.map((p) => p.valor)).not.toContain(950000510);
  });
  it("precio tachado (marcado por el lector) no es base", () => {
    const r = leerPrecios("$1 000 000 ⟦tachado⟧ $1 200 000");
    expect(r.base?.valor).toBe(1000000);
    expect(r.precios.find((p) => p.valor === 1200000)?.tipo).toBe("tachado");
  });
});
