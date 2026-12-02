import { describe, expect, it } from "vitest";
import { createSeed } from "./seed";
import { parseBackup, type State, type Transaction } from "./model";
import { movementProjection } from "./finance";
import { monthlyAnalysisSchema, monthlyAnalysisSignature, monthlyAnalysisSnapshot, monthlyGoalScenario, savingPortion } from "./monthly-analysis";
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
  it("marca mudanças relevantes sem envelhecer o histórico apenas pela passagem do dia", () => {
    const s = state(); s.transactions = [entry({ status: "paid" })];
    const original = monthlyAnalysisSignature(s, "2026-12", "2026-12-01");
    s.profile.name = "Outro nome";
    expect(monthlyAnalysisSignature(s, "2026-12", "2026-12-02")).toBe(original);
    s.transactions[0].amount += 1;
    expect(monthlyAnalysisSignature(s, "2026-12", "2026-12-02")).not.toBe(original);
  });
  it("identifica novos atrasos e mudanças no modelo e nas instruções", () => {
    const s = state(); s.transactions = [entry({ date: "2026-12-10" })];
    const original = monthlyAnalysisSignature(s, "2026-12", "2026-12-10");
    expect(monthlyAnalysisSignature(s, "2026-12", "2026-12-11")).not.toBe(original);
    s.ai.model = "gpt-4.1";
    expect(monthlyAnalysisSignature(s, "2026-12", "2026-12-10")).not.toBe(original);
    s.ai.model = "gpt-4.1-mini";
    s.guardrails = [{ ...monthlyAnalysisGuardrail, content: "Nova instrução" }];
    expect(monthlyAnalysisSignature(s, "2026-12", "2026-12-10")).not.toBe(original);
  });
  it("compara o texto da versão mais recente dos prompts", () => {
    const s = state();
    s.prompts = [{ id: "prompt", name: "Análise", description: "", active: true,
      versions: [{ version: 1, content: "Primeira instrução", createdAt: "2026-12-01" }] }];
    const original = monthlyAnalysisSignature(s, "2026-12");
    s.prompts[0].versions.push({ version: 2, content: "Instrução revisada", createdAt: "2026-12-01" });
    expect(monthlyAnalysisSignature(s, "2026-12")).not.toBe(original);
    const revised = monthlyAnalysisSignature(s, "2026-12");
    s.prompts[0].versions[0].content = "Texto histórico";
    expect(monthlyAnalysisSignature(s, "2026-12")).toBe(revised);
  });
  it("separa referência recebida e previsão, desconta aportes e limita o cenário ao objetivo", () => {
    const s = state();
    s.transactions = [entry({ id: "income", kind: "income", amount: 500000, status: "paid" }),
      entry({ id: "pending-income", kind: "income", amount: 900000 }),
      entry({ id: "paid-expense", amount: 100000, status: "paid" }), entry({ id: "pending-expense", amount: 200000 })];
    s.goals = [{ id: "goal", name: "Meta", target: 300000, saved: 200000, deadline: "2027-06-01", icon: "target", color: "#205d48",
      contributions: [{ id: "deposit", amount: 50000, date: "2026-12-01" }, { id: "older", amount: 10000, date: "2026-11-01" }] }];
    const plan = monthlyAnalysisSnapshot(s, "2026-12", "2026-12-02").goalContext;
    expect(plan).toMatchObject({ referenceAmount: 150000, recordedContributions: 50000,
      planning: { forecastAmount: 1050000, sharePercent: 10 },
      goals: [{ saved: 200000, remaining: 100000, possibleContribution: 100000, possibleSaved: 300000 }] });
    s.transactions[0].status = "planned";
    expect(monthlyAnalysisSnapshot(s, "2026-12").goalContext).toMatchObject({ referenceAmount: 0,
      planning: { forecastAmount: 1050000 }, goals: [{ possibleContribution: 100000 }] });
    s.goals[0].saved = 400000;
    expect(monthlyAnalysisSnapshot(s, "2026-12").goalContext.goals[0]).toMatchObject({ remaining: 0, possibleContribution: 0, possibleSaved: 400000 });
  });
  it("planeja poupar parte do excedente futuro mesmo com receita ainda a receber", () => {
    const s = state();
    s.transactions = [entry({ id: "salary", kind: "income", amount: 900000 }), entry({ id: "expense", amount: 300000 })];
    s.goals = [{ id: "home", name: "Comprar casa", target: 45000000, saved: 0,
      deadline: "2036-12-01", icon: "target", color: "#205d48", contributions: [] }];
    const context = monthlyAnalysisSnapshot(s, "2026-12").goalContext;
    const plan = { ...context, scenarios: context.goals };
    expect(plan).toMatchObject({ referenceAmount: 0, planning: { forecastAmount: 600000, pendingIncome: 900000 },
      scenarios: [{ possibleContribution: 60000, possibleSaved: 60000 }] });
    expect(monthlyGoalScenario(plan, plan.scenarios[0])).toEqual({ contribution: 60000, after: 60000, unallocated: 540000, conditional: true });
    expect(monthlyGoalScenario(plan, plan.scenarios[0], 20).contribution).toBe(120000);
    expect(monthlyGoalScenario(plan, plan.scenarios[0], 0).contribution).toBe(0);
    s.transactions[0].status = "paid";
    const received = monthlyAnalysisSnapshot(s, "2026-12").goalContext;
    expect(monthlyGoalScenario({ ...received, scenarios: received.goals }, received.goals[0]).conditional).toBe(false);
    s.transactions[0].amount = 100000;
    expect(monthlyAnalysisSnapshot(s, "2026-12").goalContext).toMatchObject({ planning: { forecastAmount: 0 }, goals: [{ possibleContribution: 0 }] });
  });
  it("preserva os gráficos antigos e calcula percentuais em centavos inteiros", () => {
    const old = { referenceAmount: 10000, recordedContributions: 0, scenarios: [{ id: "one", name: "Meta",
      target: 100000, saved: 0, remaining: 100000, possibleContribution: 10000, possibleSaved: 10000 }] };
    expect(monthlyAnalysisSchema.parse({ summary: "Anterior", observations: [], nextSteps: [], goalPlan: old }).goalPlan).toEqual(old);
    expect(monthlyGoalScenario(old, old.scenarios[0], 10).contribution).toBe(10000);
    expect(savingPortion(101, 10)).toBe(10);
    expect(savingPortion(1, 10)).toBe(0);
    expect(savingPortion(Number.MAX_SAFE_INTEGER, 100)).toBe(Number.MAX_SAFE_INTEGER);
    expect(savingPortion(Number.MAX_SAFE_INTEGER, 10)).toBe(900719925474099);
    expect(() => savingPortion(1000, 101)).toThrow();
  });
  it("considera mudanças nas metas sem alterar análises antigas que só contêm texto", () => {
    const s = state();
    const original = monthlyAnalysisSignature(s, "2026-12");
    s.goals[0].saved += 100;
    expect(monthlyAnalysisSignature(s, "2026-12")).not.toBe(original);
    expect(monthlyAnalysisSchema.parse({ summary: "Análise anterior", observations: [], nextSteps: [] }).goalPlan).toBeUndefined();
    s.goals = [];
    expect(monthlyAnalysisSnapshot(s, "2026-12").goalContext.goals).toEqual([]);
  });
});
