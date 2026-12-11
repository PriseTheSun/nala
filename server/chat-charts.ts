import { chatChartPresentation, chatChartRequestsSchema, chatChartsSchema, type ChatChart } from "../src/lib/chat-charts";
import { monthTransactions, monthSummary } from "../src/lib/finance";
import type { State } from "../src/lib/model";
import { redactSecrets } from "./openai";

const maxSlices = 6;
function groupedItems(entries: { label: string; value: number }[]) {
  // Map also treats user-supplied category names such as __proto__ as plain data.
  const totals = new Map<string, number>();
  for (const item of entries) totals.set(item.label, (totals.get(item.label) || 0) + item.value);
  const sorted = [...totals].map(([label, value]) => ({ label, value }))
    .filter(item => item.value > 0)
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
  if (sorted.length <= maxSlices) return sorted;
  return [...sorted.slice(0, maxSlices - 1), {
    label: "Demais categorias",
    value: sorted.slice(maxSlices - 1).reduce((sum, item) => sum + item.value, 0),
  }];
}

/** Read-only snapshots, derived exclusively from the authenticated server state. */
export function buildChatCharts(
  state: State, month: string, requests: unknown, includeDetails = true,
  apiKey = "", capturedAt = new Date().toISOString(),
): ChatChart[] {
  const selections = chatChartRequestsSchema.parse(requests);
  if (!includeDetails) return [];
  const charts: ChatChart[] = [];
  const seen = new Set<string>();
  const clean = (value: string) => redactSecrets(value, apiKey);
  for (const selection of selections) {
    if (seen.has(selection.source)) continue;
    seen.add(selection.source);
    if (selection.source === "goals") {
      const goals = state.goals.filter(goal => !selection.goalNames.length || selection.goalNames.includes(goal.name)).slice(0, 3);
      if (!goals.length) continue;
      charts.push({ source: "goals", type: "bar", capturedAt, totalCount: state.goals.length,
        goals: goals.map(({ name, target, saved, deadline }) => ({ name: clean(name), target, saved, deadline })),
      });
      continue;
    }
    let items: { label: string; value: number }[];
    if (selection.source === "income_expense") {
      const { income, expense } = monthSummary(state, month);
      items = [{ label: "Receitas", value: income }, { label: "Despesas", value: expense }];
    } else {
      const expenses = selection.source === "recurring_expenses"
        ? state.recurrences.filter(item => item.kind === "expense" && item.firstDate.slice(0, 7) <= month)
        : monthTransactions(state, month).filter(item => item.kind === "expense");
      items = groupedItems(expenses.map(item => ({ label: clean(item.category), value: item.amount })));
    }
    if (!items.some(item => item.value > 0)) continue;
    charts.push({ source: selection.source, type: chatChartPresentation(selection.source, items),
      capturedAt, month, items,
    });
  }
  return chatChartsSchema.parse(charts);
}
