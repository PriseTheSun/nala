import { describe, expect, it } from "vitest";
import { annualMovements } from "./annual-movements";
import { createSeed } from "./seed";
import type { Transaction } from "./model";

const tx = (overrides: Partial<Transaction>): Transaction => ({
  id: "test", kind: "income", description: "Teste", category: "Salário",
  amount: 10000, status: "paid", date: "2026-01-15", ...overrides,
});
describe("Visão anual de Movimentações", () => {
  it("cobre janeiro a dezembro e exclui outros anos, cancelados e duplicações históricas", () => {
    const state = { ...createSeed(), transactions: [
      tx({ amount: 10001 }), tx({ date: "2026-12-20", kind: "expense", amount: 20002 }),
      tx({ date: "2025-12-31", amount: 99999 }), tx({ date: "2027-01-01", amount: 99999 }),
      tx({ status: "canceled", amount: 99999 }), tx({ kind: "transfer", amount: 99999 }),
      tx({ kind: "invoice_payment", amount: 99999 }),
    ] };
    const result = annualMovements(state, "2026", "forecast");
    expect(result.months).toHaveLength(12);
    expect(result.months[0].month).toBe("2026-01");
    expect(result.months[11].month).toBe("2026-12");
    expect([result.income, result.expense, result.result, result.count]).toEqual([10001, 20002, -10001, 2]);
    expect(result.chart[1]).toMatchObject({ income: null, expense: null });
    expect(result.peakIncome.months.map((row) => row.month)).toEqual(["2026-01"]);
    expect(result.peakExpense.months.map((row) => row.month)).toEqual(["2026-12"]);
  });
  it("separa confirmados de pendentes pelo vencimento, inclusive após alteração do lançamento", () => {
    const state = { ...createSeed(), transactions: [
      tx({ amount: 900000, status: "planned" }),
      tx({ kind: "expense", amount: 300000, status: "planned" }),
      tx({ amount: 100000, date: "2026-02-01", paidDate: "2026-03-01" }),
      tx({ kind: "expense", amount: 50000, date: "2026-02-01" }),
    ] };
    const forecast = annualMovements(state, "2026", "forecast");
    const confirmed = annualMovements(state, "2026", "confirmed");
    expect([forecast.income, forecast.expense]).toEqual([1000000, 350000]);
    expect([confirmed.income, confirmed.expense]).toEqual([100000, 50000]);
    expect(confirmed.months[1].income).toBe(100000);
    expect(confirmed.chart[0]).toMatchObject({ income: 0, expense: 0 });
    expect([confirmed.pendingIncome, confirmed.pendingExpense]).toEqual([900000, 300000]);
    state.transactions[0].status = "paid";
    expect(annualMovements(state, "2026", "confirmed").income).toBe(1000000);
  });
  it("preserva empates e não inventa destaques para um ano sem registros", () => {
    const state = { ...createSeed(), transactions: [tx({}), tx({ date: "2026-02-15" })] };
    expect(annualMovements(state, "2026", "forecast").peakIncome.months).toHaveLength(2);
    const empty = annualMovements(state, "2027", "forecast");
    expect(empty.count).toBe(0);
    expect(empty.peakIncome.months).toEqual([]);
    expect(empty.chart.every((row) => row.income === null && row.expense === null)).toBe(true);
  });
});
