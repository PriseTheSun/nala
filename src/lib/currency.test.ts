import { describe, expect, it } from "vitest";
import { numericFormatter } from "react-number-format";
import { centsToDecimal, decimalToCents } from "./currency";

describe("Valores monetários dos formulários", () => {
  it.each([
    ["0", "0"], ["0.01", "1"], ["0.29", "29"], ["12.5", "1250"],
    ["1234.56", "123456"], ["-250.75", "-25075"],
    ["1000000000.00", "100000000000"],
  ])("converte %s para %s centavos sem ponto flutuante", (decimal, cents) => {
    expect(decimalToCents(decimal)).toBe(cents);
    expect(decimalToCents(centsToDecimal(cents))).toBe(cents);
  });
  it("preserva vazio e sinal durante a edição, sem assumir zero", () => {
    for (const value of ["", "-"]) {
      expect(decimalToCents(value)).toBe(value);
      expect(centsToDecimal(value)).toBe(value);
    }
    expect(decimalToCents("1.005")).toBe("");
    expect(decimalToCents("inválido")).toBe("");
  });
  it("exibe reais com milhar, vírgula e dois centavos", () => {
    const format = (cents: number) => numericFormatter(centsToDecimal(cents), {
      prefix: "R$ ", thousandSeparator: ".", decimalSeparator: ",",
      decimalScale: 2, fixedDecimalScale: true,
    });
    expect(format(123456)).toBe("R$ 1.234,56");
    expect(format(1)).toBe("R$ 0,01");
    expect(format(-25075)).toBe("-R$ 250,75");
  });
});
