import { z } from "zod";
import type { State } from "./model";
import { categoryTotals, monthSummary, monthTransactions, sum, today } from "./finance";

export const monthlyAnalysisSchema = z.object({
  summary: z.string().trim().min(1).max(2000),
  observations: z.array(z.string().trim().min(1).max(800)).max(3),
  nextSteps: z.array(z.string().trim().min(1).max(800)).max(3),
}).strict();
export type MonthlyAnalysis = z.infer<typeof monthlyAnalysisSchema> & {
  month: string; generatedAt: string; model: string; transactionCount: number;
};
export type SavedMonthlyAnalysis = MonthlyAnalysis & { id: string; outdated: boolean };
export type MonthlyAnalysisHistory = { items: SavedMonthlyAnalysis[]; nextCursor: string | null };

export function monthlyAnalysisSnapshot(state: State, month: string, asOf = today()) {
  const transactions = monthTransactions(state, month).filter(
    (t) => t.kind === "income" || t.kind === "expense",
  );
  const totals = monthSummary(state, month);
  const overdue = transactions.filter((t) => t.kind === "expense" && t.status === "planned" && t.date < asOf);
  return {
    month, today: asOf, currency: "BRL", unit: "centavos", basis: "mês de vencimento",
    transactionCount: transactions.length,
    totals: {
      ...totals,
      pendingIncome: totals.income - totals.paidIncome,
      pendingExpense: totals.expense - totals.paidExpense,
      confirmedResult: totals.paidIncome - totals.paidExpense,
      overdueExpense: sum(overdue, (t) => t.amount), overdueCount: overdue.length,
    },
    categories: categoryTotals(state, month),
  };
}

// Compare only information used in the analysis. The calendar alone must not
// invalidate an archived month; changed overdue totals still change the signature.
export function monthlyAnalysisSignature(state: State, month: string, asOf = today()) {
  const { today: _today, ...snapshot } = monthlyAnalysisSnapshot(state, month, asOf);
  return JSON.stringify({
    version: 1,
    ...snapshot,
    categories: [...snapshot.categories].sort((a, b) => a.name.localeCompare(b.name)),
    model: state.ai.model,
    prompts: state.prompts.map(({ name, content }) => ({ name, content })),
    guardrails: state.guardrails.map(({ name, content }) => ({ name, content })),
  });
}
