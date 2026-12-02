import { active, monthTransactions, today, transactionTotals } from "./finance";
import type { State, Transaction } from "./model";

/** Collection view: original due-month entries plus overdue obligations brought forward.
 * No records, amounts, due dates, installment groups or annual totals are rewritten.
 */
export function monthlyMovements(state: State, month: string, asOf = today()) {
  const due = monthTransactions(state, month);
  const carried = state.transactions.filter((t) => {
    if (!active(t) || (t.kind !== "income" && t.kind !== "expense") || t.date >= `${month}-01`) return false;
    // Unsettled older entries belong in the actual current collection month only.
    if (t.status === "planned") return month === asOf.slice(0, 7) && t.date < asOf;
    // Keep the receipt in its settlement month's list after confirming an old entry.
    return t.status === "paid" && !!t.paidDate?.startsWith(month) && t.paidDate <= asOf;
  });
  const transactions: Transaction[] = [...due, ...carried];
  return { transactions, carried, totals: transactionTotals(transactions),
    dueTotals: transactionTotals(due), carriedTotals: transactionTotals(carried) };
}
