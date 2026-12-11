import { describe, expect, it } from "vitest";
import { distributionChartType } from "./chart-policy";
import { chatChartPresentation } from "./chat-charts";

describe("Escolha automática de gráficos", () => {
  it("reserva a pizza para duas a cinco partes com ao menos 5% do total", () => {
    for (const values of [[95, 5], [50, 30, 20], [20, 20, 20, 20, 20]])
      expect(distributionChartType(values.map(value => ({ value })))).toBe("pie");
  });
  it("usa barras para valores pequenos, muitos grupos, zeros e dados inválidos", () => {
    for (const values of [[], [100], [96, 4], [0, 0], [100, 0], [NaN, 50], [Infinity, 50], [-5, 105], [20, 20, 20, 20, 10, 10]])
      expect(distributionChartType(values.map(value => ({ value })))).toBe("bar");
  });
  it("usa barras para metas e comparações, sem tratar receitas e despesas como partes de um total", () => {
    for (const source of ["goals", "income_expense", "recurring_expenses"] as const)
      expect(chatChartPresentation(source, [{ value: 50 }, { value: 50 }])).toBe("bar");
  });
});
