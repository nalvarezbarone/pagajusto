import { describe, expect, it } from "vitest";
import { confianza, mediana, posicionEnBarra, semaforo } from "../src/calculo/calculo";

describe("mediana", () => {
  it("lista vacía → null", () => expect(mediana([])).toBeNull());
  it("cantidad impar", () => expect(mediana([3, 1, 2])).toBe(2));
  it("cantidad par", () => expect(mediana([1, 2, 3, 4])).toBe(2.5));
  it("un precio absurdo casi no pesa", () => expect(mediana([100, 100, 100, 100, 99999])).toBe(100));
});

describe("semáforo (mediana 1000)", () => {
  it("más de 10% abajo → barato", () => expect(semaforo(899, 1000)).toBe("barato"));
  it("justo 10% abajo → justo", () => expect(semaforo(900, 1000)).toBe("justo"));
  it("+5% → justo", () => expect(semaforo(1050, 1000)).toBe("justo"));
  it("+5,1% → amarillo", () => expect(semaforo(1051, 1000)).toBe("amarillo"));
  it("+15% → amarillo", () => expect(semaforo(1150, 1000)).toBe("amarillo"));
  it("+15,1% → caro", () => expect(semaforo(1151, 1000)).toBe("caro"));
});

describe("confianza", () => {
  it("8 o más", () => expect(confianza(8)).toBe("muy-confiable"));
  it("7", () => expect(confianza(7)).toBe("orientativo"));
  it("3", () => expect(confianza(3)).toBe("orientativo"));
  it("2", () => expect(confianza(2)).toBe("pocos-datos"));
});

describe("posición en la barra", () => {
  it("igual a la mediana: dentro de lo justo", () => { const p = posicionEnBarra(1000, 1000); expect(p).toBeGreaterThan(0.2); expect(p).toBeLessThan(0.5); });
  it("-10% es el límite barato/justo (20%)", () => expect(posicionEnBarra(900, 1000)).toBeCloseTo(0.2));
  it("+5% es el límite justo/algo caro (50%)", () => expect(posicionEnBarra(1050, 1000)).toBeCloseTo(0.5));
  it("+15% es el límite algo caro/caro (70%)", () => expect(posicionEnBarra(1150, 1000)).toBeCloseTo(0.7));
  it("se queda en los bordes si se pasa", () => { expect(posicionEnBarra(100, 1000)).toBe(0); expect(posicionEnBarra(9000, 1000)).toBe(1); });
});
