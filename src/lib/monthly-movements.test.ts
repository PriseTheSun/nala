import { describe, expect, it } from "vitest";
import { monthlyMovements } from "./monthly-movements";
import { createSeed } from "./seed";
import { expandRecurrences, setTransactionStatus } from "./finance";
import { annualMovements } from "./annual-movements";
import { monthlyAnalysisSnapshot, monthlyAnalysisSignature } from "./monthly-analysis";
import type { Transaction } from "./model";

const entry = (overrides: Partial<Transaction> = {}): Transaction => ({
  id: "past", description: "Parcela", kind: "expense", amount: 25000,
  category: "Compras", date: "2026-11-10", status: "planned", ...overrides,
});
const fixture = () => ({ ...createSeed(), recurrences: [], transactions: [
  entry({ installment: 1, installments: 3, groupId: "purchase" }),
  entry({ id: "current", date: "2026-12-10", installment: 2, installments: 3, groupId: "purchase" }),
  entry({ id: "next", date: "2027-01-10", installment: 3, installments: 3, groupId: "purchase" }),
] });

describe("Pendências anteriores em Movimentações", () => {
  it("soma parcelas vencidas ao mês atual sem alterar, duplicar ou antecipar parcelas", () => {
    const state = fixture(); const original = structuredClone(state);
    const december = monthlyMovements(state, "2026-12", "2026-12-01");
    expect(december.transactions.map((t) => t.id)).toEqual(["current", "past"]);
    expect(december.totals.expense).toBe(50000);
    expect(december.carriedTotals.expense).toBe(25000);
    expect(state).toEqual(original);
    expect(monthlyMovements(state, "2027-01", "2026-12-01").totals.expense).toBe(25000);
    const january = monthlyMovements(state, "2027-01", "2027-01-01");
    expect(january.transactions).toHaveLength(3);
    expect(january.totals.expense).toBe(75000);
    expect(annualMovements(state, "2026", "forecast").expense).toBe(50000);
  });
  it("marca só uma parcela, guarda a baixa no mês e deixa de carregá-la para meses seguintes", () => {
    const state = fixture();
    const paid = setTransactionStatus(state, "past", "paid", "2026-12-01");
    expect(paid.transactions[0]).toMatchObject({ date: "2026-11-10", paidDate: "2026-12-01", status: "paid", installment: 1, groupId: "purchase" });
    expect(paid.transactions.slice(1)).toEqual(state.transactions.slice(1));
    expect(monthlyMovements(paid, "2026-12", "2026-12-01").totals).toMatchObject({ expense: 50000, paidExpense: 25000 });
    expect(monthlyMovements(paid, "2027-01", "2027-01-01").totals.expense).toBe(50000);
    expect(monthlyMovements(paid, "2026-12", "2027-01-01").transactions.map((t) => t.id)).toEqual(["current", "past"]);
    const undone = setTransactionStatus(paid, "past", "planned");
    expect(undone.transactions[0].paidDate).toBeUndefined();
    expect(monthlyMovements(undone, "2027-01", "2027-01-01").totals.expense).toBe(75000);
  });
  it("carrega receitas pendentes, exclui cancelados/transferências/faturas e baixas anteriores", () => {
    const state = fixture();
    state.transactions.push(entry({ id: "income", kind: "income", amount: 90000 }));
    for (const override of [{ status: "canceled" }, { kind: "transfer" }, { kind: "invoice_payment" },
      { status: "paid", paidDate: "2026-11-15" }, { status: "paid" }]) {
      state.transactions.push(entry({ ...override as Partial<Transaction>, id: String(state.transactions.length), amount: 999999 }));
    }
    expect(monthlyMovements(state, "2026-12", "2026-12-01").totals).toMatchObject({ income: 90000, expense: 50000, result: 40000 });
  });
  it("mantém a ocorrência recorrente após confirmar o pagamento", () => {
    const state = fixture();
    const recurring = { ...state, transactions: [entry({ recurrenceId: "r" })], recurrences: [
      { id: "r", description: "Parcela", kind: "expense" as const, amount: 25000, category: "Compras", firstDate: "2026-11-10" },
    ] };
    const paid = setTransactionStatus(recurring, "past", "paid", "2026-12-01");
    const expanded = expandRecurrences(paid, "2027-01");
    expect(expanded.transactions.filter((t) => t.date === "2026-11-10")).toHaveLength(1);
    expect(expanded.transactions.find((t) => t.id === "past")?.status).toBe("paid");
  });
  it("envia à análise os mesmos totais e invalida o histórico após baixar uma pendência", () => {
    const state = fixture();
    const snapshot = monthlyAnalysisSnapshot(state, "2026-12", "2026-12-01");
    expect(snapshot.totals.expense).toBe(50000);
    expect(snapshot.carried).toMatchObject({ count: 1, expense: 25000, dueMonths: ["2026-11"] });
    expect(snapshot.transactionCount).toBe(2);
    const paid = setTransactionStatus(state, "past", "paid", "2026-12-01");
    expect(monthlyAnalysisSignature(paid, "2026-12", "2026-12-01"))
      .not.toBe(monthlyAnalysisSignature(state, "2026-12", "2026-12-01"));
  });
});
