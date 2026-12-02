import { movementProjection, sum } from "./finance";
import type { State } from "./model";

export type AnnualBasis = "forecast" | "confirmed";

/** Calendar year, using the same due-month ledger as the transaction list. */
export function annualMovements(state: State, year: string, basis: AnnualBasis) {
  const months = movementProjection(state, `${year}-01`, 12).map((row) => {
    const income = basis === "confirmed" ? row.paidIncome : row.income;
    const expense = basis === "confirmed" ? row.paidExpense : row.expense;
    return { ...row, income, expense, result: income - expense };
  });
  const income = sum(months, (row) => row.income);
  const expense = sum(months, (row) => row.expense);
  const peaks = (field: "income" | "expense") => {
    const value = Math.max(...months.map((row) => row[field]));
    return { value, months: value > 0 ? months.filter((row) => row[field] === value) : [] };
  };
  return {
    months, income, expense, result: income - expense,
    count: sum(months, (row) => row.transactionCount),
    paidIncome: sum(months, (row) => row.paidIncome),
    paidExpense: sum(months, (row) => row.paidExpense),
    pendingIncome: sum(months, (row) => row.pendingIncome),
    pendingExpense: sum(months, (row) => row.pendingExpense),
    peakIncome: peaks("income"), peakExpense: peaks("expense"),
    chart: months.map((row) => ({
      month: row.month, name: row.name,
      // Missing records are gaps, never an invented zero-income/zero-expense month.
      income: row.transactionCount ? row.income : null,
      expense: row.transactionCount ? row.expense : null,
    })),
  };
}

export type AnnualMovementsData = ReturnType<typeof annualMovements>;
