import { z } from "zod";
import { distributionChartType } from "./chart-policy";

export const chatChartSources = ["goals", "expenses_by_category", "income_expense", "recurring_expenses"] as const;
export const chatChartTypes = ["bar", "pie"] as const;

// The model selects a view. It never supplies numbers, markup, URLs or styles.
export const chatChartRequestsSchema = z.array(z.object({
  source: z.enum(chatChartSources),
  // Older model replies may include this; the application ignores the choice.
  type: z.enum(chatChartTypes).optional(),
  goalNames: z.array(z.string().trim().min(1).max(500)).max(3),
}).strict()).max(2);
export type ChatChartRequest = z.infer<typeof chatChartRequestsSchema>[number];

const amount = z.number().int().safe().nonnegative();
const label = z.string().trim().min(1).max(500);
const capturedAt = z.iso.datetime();
export const chatChartSchema = z.discriminatedUnion("source", [
  z.object({
    source: z.literal("goals"), type: z.literal("bar"), capturedAt,
    totalCount: z.number().int().min(1).max(100),
    goals: z.array(z.object({
      name: label, target: amount.positive(), saved: amount,
      deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    }).strict()).min(1).max(3),
  }).strict(),
  z.object({
    source: z.enum(["expenses_by_category", "income_expense", "recurring_expenses"]),
    type: z.enum(chatChartTypes), capturedAt,
    month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
    items: z.array(z.object({ label, value: amount }).strict()).min(1).max(6),
  }).strict().refine(chart => {
    const total = chart.items.reduce((sum, item) => sum + item.value, 0);
    return total > 0 && Number.isSafeInteger(total) && (chart.source !== "income_expense" || chart.type === "bar");
  }),
]);
export const chatChartsSchema = z.array(chatChartSchema).max(2);
export type ChatChart = z.infer<typeof chatChartSchema>;

export function chatChartPresentation(source: ChatChart["source"], items: readonly { value: number }[] = []) {
  return source === "expenses_by_category" ? distributionChartType(items) : "bar";
}
