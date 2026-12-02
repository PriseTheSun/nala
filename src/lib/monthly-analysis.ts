import { z } from "zod";
import type { State } from "./model";
import { transactionCategories, sum, today } from "./finance";
import { monthlyMovements } from "./monthly-movements";

export const monthlyAnalysisTextSchema = z.object({
  summary: z.string().trim().min(1).max(2000),
  observations: z.array(z.string().trim().min(1).max(800)).max(3),
  nextSteps: z.array(z.string().trim().min(1).max(800)).max(3),
}).strict();
const amount = z.number().int().safe().nonnegative();
export const monthlyAnalysisSchema = monthlyAnalysisTextSchema.extend({
  goalPlan: z.object({
    referenceAmount: amount,
    recordedContributions: amount,
    planning: z.object({
      income: amount, expense: amount, pendingIncome: amount, pendingExpense: amount,
      forecastAmount: amount, sharePercent: z.number().int().min(0).max(100),
    }).strict().optional(),
    scenarios: z.array(z.object({
      id: z.string().min(1).max(100), name: z.string().min(1).max(500),
      target: amount.positive(), saved: amount, remaining: amount,
      possibleContribution: amount, possibleSaved: amount,
    }).strict()).min(1).max(3),
  }).strict().optional(),
}).strict();
export type MonthlyAnalysis = z.infer<typeof monthlyAnalysisSchema> & {
  month: string; generatedAt: string; model: string; transactionCount: number;
};
export type SavedMonthlyAnalysis = MonthlyAnalysis & { id: string; outdated: boolean };
export type MonthlyAnalysisHistory = { items: SavedMonthlyAnalysis[]; nextCursor: string | null };
export type MonthlyGoalPlan = NonNullable<MonthlyAnalysis["goalPlan"]>;

// Percentages are illustrative controls, not an inferred commitment or a
// recommended saving rate. Divide before multiplying to keep cent values safe.
export function savingPortion(reference: number, percent: number) {
  if (!Number.isSafeInteger(reference) || reference < 0 || !Number.isInteger(percent) || percent < 0 || percent > 100)
    throw new Error("Valor ou percentual inválido para a simulação.");
  return Math.floor(reference / 100) * percent + Math.floor((reference % 100) * percent / 100);
}

export function monthlyGoalScenario(plan: MonthlyGoalPlan, goal: MonthlyGoalPlan["scenarios"][number], percent = plan.planning?.sharePercent ?? 100) {
  if (!plan.planning) return { contribution: goal.possibleContribution, after: goal.possibleSaved,
    unallocated: Math.max(0, plan.referenceAmount - goal.possibleContribution), conditional: false };
  const reference = plan.planning?.forecastAmount ?? plan.referenceAmount;
  const contribution = Math.min(savingPortion(reference, percent), goal.remaining);
  return { contribution, after: goal.saved + contribution, unallocated: reference - contribution,
    conditional: (plan.planning?.pendingIncome ?? 0) > 0 };
}

export function monthlyAnalysisSnapshot(state: State, month: string, asOf = today()) {
  const collection = monthlyMovements(state, month, asOf);
  const transactions = collection.transactions.filter(
    (t) => t.kind === "income" || t.kind === "expense",
  );
  const totals = collection.totals;
  const overdue = transactions.filter((t) => t.kind === "expense" && t.status === "planned" && t.date < asOf);
  const recordedContributions = sum(state.goals.flatMap((goal) => goal.contributions)
    .filter((contribution) => contribution.date.startsWith(month) && contribution.date <= asOf), (contribution) => contribution.amount);
  // A conservative scenario, not a bank balance: disregard unreceived income,
  // cover all registered monthly expenses and exclude already recorded saving.
  const referenceAmount = Math.max(0, totals.paidIncome - totals.expense - recordedContributions);
  const planning = {
    income: totals.income, expense: totals.expense,
    pendingIncome: totals.income - totals.paidIncome,
    pendingExpense: totals.expense - totals.paidExpense,
    forecastAmount: Math.max(0, totals.income - totals.expense - recordedContributions),
    sharePercent: 10,
  };
  return {
    month, today: asOf, currency: "BRL", unit: "centavos", basis: "vencimentos do mês, pendências anteriores no mês atual e baixas de vencimentos anteriores neste mês",
    carried: { count: collection.carried.length, ...collection.carriedTotals,
      dueMonths: [...new Set(collection.carried.map((t) => t.date.slice(0, 7)))].sort() },
    transactionCount: transactions.length,
    totals: {
      ...totals,
      pendingIncome: totals.income - totals.paidIncome,
      pendingExpense: totals.expense - totals.paidExpense,
      confirmedResult: totals.paidIncome - totals.paidExpense,
      overdueExpense: sum(overdue, (t) => t.amount), overdueCount: overdue.length,
    },
    categories: transactionCategories(transactions),
    goalContext: {
      referenceAmount, recordedContributions, planning,
      goals: state.goals.map(({ id, name, target, saved, deadline }) => {
        const remaining = Math.max(0, target - saved);
        const possibleContribution = Math.min(savingPortion(planning.forecastAmount, planning.sharePercent), remaining);
        return { id, name, target, saved, deadline, remaining, possibleContribution, possibleSaved: saved + possibleContribution };
      }),
    },
  };
}

// Compare only information used in the analysis. The calendar alone must not
// invalidate an archived month; changed overdue totals still change the signature.
export function monthlyAnalysisSignature(state: State, month: string, asOf = today()) {
  const { today: _today, ...snapshot } = monthlyAnalysisSnapshot(state, month, asOf);
  return JSON.stringify({
    version: 4,
    ...snapshot,
    categories: [...snapshot.categories].sort((a, b) => a.name.localeCompare(b.name)),
    model: state.ai.model,
    prompts: state.prompts.map(({ name, versions }) => ({ name, content: versions.at(-1)?.content ?? "" })),
    guardrails: state.guardrails.map(({ name, content }) => ({ name, content })),
  });
}
