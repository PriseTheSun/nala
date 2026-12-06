import { expect, it, vi } from "vitest";
import { createSeed } from "./seed";
import { expandRecurrences, RecurrenceLimitError } from "./finance";

const limits = vi.hoisted(() => ({ transactions: 50000 }));
vi.mock("./model", async (original) => ({ ...await original<typeof import("./model")>(), get maxTransactions() { return limits.transactions; } }));

it("aplica o orçamento compartilhado antes de materializar e preserva os registros anteriores", () => {
  const state = createSeed();
  limits.transactions = 3;
  state.transactions = [];
  const base = { id: "a", description: "Mensal", kind: "expense" as const,
    amount: 100, category: "Teste", firstDate: "2026-01-31" };
  state.recurrences = [base];
  const filled = expandRecurrences(state, "2026-03");
  expect(filled.transactions.map(t => t.date)).toEqual(["2026-01-31","2026-02-28","2026-03-31"]);
  filled.transactions[0].status = "canceled";
  expect(expandRecurrences(filled, "2026-03")).toBe(filled);
  state.recurrences.push({ ...base, id: "b" });
  expect(() => expandRecurrences(state, "2026-03")).toThrow(RecurrenceLimitError);
  expect(state.transactions).toEqual([]);
});
