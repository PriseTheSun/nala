import { categoryTotals, monthSummary, monthTransactions, movementProjection, today } from "../src/lib/finance";
import type { State } from "../src/lib/model";
import { monthlyAnalysisGuardrail } from "../src/lib/ai-settings";

// Rebuilt from the authenticated user's current persisted state on every turn.
// Never read preferences from the chat request or reuse a conversation snapshot.
export function personalInstructions(state: State, scope: "chat" | "monthly-analysis" = "chat") {
  return {
    promptLibrary: state.prompts.map((item) => ({
      title: item.name,
      text: item.versions.at(-1)?.content ?? "",
    })),
    guardrails: state.guardrails
      .filter((item) => scope === "monthly-analysis" || item.id !== monthlyAnalysisGuardrail.id)
      .map((item) => ({ title: item.name, text: item.content })),
  };
}

export function chatFinancialContext(data: State, month: string, includeDetails = false) {
  const monthly = monthTransactions(data, month);
  const summary = {
    today: today(), month, currency: "BRL", unit: "centavos",
    recordedIncomeExpenseCount: monthly.filter((t) => t.kind === "income" || t.kind === "expense").length,
    ...monthSummary(data, month),
    forecast: movementProjection(data, month, 3),
    goalCount: data.goals.length, recurrenceCount: data.recurrences.length,
  };
  if (!includeDetails) return summary;
  return {
    ...summary, categories: categoryTotals(data, month),
    goals: data.goals.map(({ name, target, saved, deadline }) => ({ name, target, saved, deadline })),
    recurrences: data.recurrences.map(({ description, amount, kind, category, firstDate }) =>
      ({ description, amount, kind, category, firstDate })),
    recentTransactions: monthly.slice(-60).map(({ description, date, amount, kind, category, status }) =>
      ({ description, date, amount, kind, category, status })),
  };
}
