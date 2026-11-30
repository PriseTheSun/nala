import { describe, expect, it } from "vitest";
import { financialSuggestions } from "./chat-suggestions";
import { money } from "./finance";
import { createSeed } from "./seed";
import type { State, Transaction } from "./model";

const blank = (): State => ({
  ...createSeed(),
  accounts: [],
  cards: [],
  transactions: [],
  recurrences: [],
  budgets: [],
  goals: [],
  investments: [],
});
const tx = (changes: Partial<Transaction> = {}): Transaction => ({
  id: "expense",
  kind: "expense",
  description: "Despesa de teste",
  amount: 10000,
  category: "Mercado",
  date: "2026-11-10",
  status: "planned",
  accountId: "test",
  ...changes,
});
const suggestions = (state: State, month = "2026-11") =>
  financialSuggestions(state, month, "2026-11-15");

describe("Sugestões financeiras no chat", () => {
  it("mostra o saldo atual negativo mesmo sem lançamentos no mês", () => {
    const state = blank();
    state.accounts = [
      {
        id: "account",
        name: "Conta",
        institution: "Banco",
        type: "Conta corrente",
        openingBalance: -25000,
        color: "#205d48",
      },
    ];
    const result = suggestions(state);
    expect(result[0].id).toBe("negative-balance");
    expect(result[0].detail).toContain(money(-25000));
    expect(result.some((s) => s.id === "missing-month")).toBe(true);
  });
  it("trata uma base vazia como falta de dados, sem inventar uma situação positiva", () => {
    const result = suggestions(blank());
    expect(result.map((s) => s.id)).toEqual([
      "start",
      "first-records",
      "first-goal",
    ]);
    expect(JSON.stringify(result)).not.toContain("R$");
  });
  it("prioriza atrasos e déficit pelos valores ativos do mês", () => {
    const state = blank();
    state.transactions = [
      tx(),
      tx({ id: "salary", kind: "income", amount: 5000, status: "paid" }),
      tx({ id: "canceled", amount: 990000, status: "canceled" }),
      tx({ id: "future", date: "2026-12-10", amount: 990000 }),
    ];
    const result = suggestions(state);
    expect(result.map((s) => s.id).slice(0, 2)).toEqual(["overdue", "deficit"]);
    expect(result[0].detail).toContain(money(10000));
    expect(result[1].detail).toContain(money(5000));
    expect(result).toHaveLength(3);
  });
  it("não trata gastos quitados, compras no cartão ou vencimentos de hoje como atrasos", () => {
    const state = blank();
    state.transactions = [
      tx({ status: "paid" }),
      tx({ id: "card", cardId: "card" }),
      tx({ id: "today", date: "2026-11-15" }),
    ];
    expect(suggestions(state).some((s) => s.id === "overdue")).toBe(false);
  });
  it("calcula excesso de orçamento sem duplicar fatura ou contar transferências", () => {
    const state = blank();
    state.budgets = [
      { month: "2026-11", category: "Mercado", limit: 10000 },
      { month: "2026-12", category: "Mercado", limit: 1 },
    ];
    state.transactions = [
      tx({ status: "paid", amount: 15000, cardId: "card" }),
      tx({
        id: "invoice",
        kind: "invoice_payment",
        amount: 15000,
        status: "paid",
      }),
      tx({
        id: "transfer",
        kind: "transfer",
        amount: 90000,
        targetAccountId: "other",
      }),
      tx({ id: "income", kind: "income", amount: 20000, status: "paid" }),
    ];
    expect(suggestions(state).find((s) => s.id === "budget")?.detail).toContain(
      money(5000),
    );
    expect(
      suggestions(state).find((s) => s.id === "surplus")?.detail,
    ).toContain(money(5000));
  });
  it("distingue um mês sem lançamentos de um mês com sobra", () => {
    const state = blank();
    state.transactions = [tx({ kind: "income", amount: 20000 })];
    expect(suggestions(state).some((s) => s.id === "surplus")).toBe(true);
    expect(suggestions(state, "2026-12").some((s) => s.id === "surplus")).toBe(
      false,
    );
    expect(
      suggestions(state, "2026-12").some((s) => s.id === "missing-month"),
    ).toBe(true);
  });
  it("considera a meta pendente mais próxima e calcula apenas o valor restante", () => {
    const state = blank();
    state.goals = [
      {
        id: "done",
        name: "Concluída",
        target: 10000,
        saved: 10000,
        deadline: "2026-10-10",
        icon: "Target",
        color: "#205d48",
        contributions: [],
      },
      {
        id: "goal",
        name: "Viagem",
        target: 30000,
        saved: 10000,
        deadline: "2026-12-10",
        icon: "Target",
        color: "#205d48",
        contributions: [],
      },
    ];
    const goal = suggestions(state).find((s) => s.id === "goal");
    expect(goal?.title).toContain("Viagem");
    expect(goal?.detail).toContain(money(20000));
  });
});
