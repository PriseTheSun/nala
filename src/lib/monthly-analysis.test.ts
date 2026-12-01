import { describe, expect, it } from "vitest";
import { createSeed } from "./seed";
import { parseBackup, type State, type Transaction } from "./model";
import { movementProjection } from "./finance";
import { monthlyAnalysisSnapshot } from "./monthly-analysis";
import { monthlyAnalysisGuardrail } from "./ai-settings";
import { createChatRecord } from "./chat-actions";

const entry = (data: Partial<Transaction>): Transaction => ({
  id: "one", description: "Teste", category: "Impostos", amount: 10000,
  kind: "expense", status: "planned", date: "2026-12-10", ...data,
});
const state = (): State => ({ ...createSeed(), transactions: [], recurrences: [] });
describe("Fluxo e análise ligados às movimentações", () => {
  it("usa somente receitas e despesas ativas do mês, sem saldo inicial ou fatura duplicada", () => {
    const s = state();
    s.transactions = [
      entry({ id: "income", kind: "income", amount: 50000, status: "paid" }),
      entry({ id: "expense", amount: 12345, date: "2026-12-01" }),
      entry({ id: "paid", amount: 2500, status: "paid" }),
      entry({ id: "other", date: "2027-01-01", amount: 1000 }),
      entry({ id: "canceled", status: "canceled", amount: 999999 }),
      entry({ id: "invoice", kind: "invoice_payment", amount: 2500 }),
      entry({ id: "transfer", kind: "transfer", amount: 999999 }),
    ];
    const snapshot = monthlyAnalysisSnapshot(s, "2026-12", "2026-12-02");
    expect(snapshot.transactionCount).toBe(3);
    expect(snapshot.totals).toMatchObject({ income: 50000, expense: 14845, result: 35155,
      paidIncome: 50000, paidExpense: 2500, pendingExpense: 12345, overdueExpense: 12345 });
    const projection = movementProjection(s, "2026-12", 3);
    expect(projection.map((p) => p.balance)).toEqual([35155, 34155, 34155]);
    expect(projection.map((p) => p.transactionCount)).toEqual([3, 1, 0]);
    expect(projection[0].income).toBe(snapshot.totals.income);
    expect(projection[0].expense).toBe(snapshot.totals.expense);
  });
  it("reflete criação, edição e cancelamento sem dados de exemplo ou projeções implícitas", () => {
    const s = state();
    expect(movementProjection(s, "2026-12", 1)[0].balance).toBe(0);
    s.transactions.push(entry({ amount: 3333 }));
    expect(movementProjection(s, "2026-12", 1)[0].expense).toBe(3333);
    s.transactions[0].amount = 4567;
    expect(monthlyAnalysisSnapshot(s, "2026-12").totals.expense).toBe(4567);
    s.transactions[0].status = "canceled";
    expect(movementProjection(s, "2026-12", 1)[0].transactionCount).toBe(0);
  });
  it("salva lançamentos e recorrências sem conta e preserva vínculos antigos válidos", () => {
    const s = state(); s.accounts = []; s.cards = [];
    s.transactions = [entry({})];
    s.recurrences = [{ id: "rec", description: "Mensal", category: "Impostos", amount: 100,
      kind: "expense", firstDate: "2027-01-01" }];
    expect(parseBackup(s).transactions[0].accountId).toBeUndefined();
    const fields = Object.entries({ description: "Pelo chat", amount: "1299", kind: "expense",
      date: "2027-01-01", category: "Impostos", status: "planned" }).map(([name, value]) => ({ name, value }));
    expect(createChatRecord(s, { kind: "transaction", fields }, "chat").transactions.at(-1))
      .toMatchObject({ id: "chat", amount: 1299 });
    expect(() => parseBackup({ ...s, transactions: [entry({ accountId: "missing" })] })).toThrow();
  });
  it("instala a instrução uma vez, preservando edição e exclusão posteriores", () => {
    const old = state(); old.guardrails = [];
    const migrated = parseBackup(old);
    expect(migrated.guardrails).toEqual([monthlyAnalysisGuardrail]);
    migrated.guardrails[0].content = "Minha instrução atual.";
    expect(parseBackup(migrated).guardrails[0].content).toBe("Minha instrução atual.");
    migrated.guardrails = [];
    expect(parseBackup(migrated).guardrails).toEqual([]);
  });
});
