import { type State, type Transaction, uid } from "./model";

export const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(
    new Date(),
  );
export const currentMonth = () => today().slice(0, 7);
export const money = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const compactMoney = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", {
    notation: "compact",
    maximumFractionDigits: 1,
  });
export const formatDate = (date: string) =>
  new Date(date + "T12:00:00").toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
  });
export const monthLabel = (month: string, short = false) =>
  new Date(month + "-15T12:00:00").toLocaleDateString("pt-BR", {
    month: short ? "short" : "long",
    ...(short ? {} : { year: "numeric" }),
  });
export function addMonths(date: string, amount: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const target = new Date(Date.UTC(year, month - 1 + amount, 1));
  const last = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
  ).getUTCDate();
  target.setUTCDate(Math.min(day, last));
  return target.toISOString().slice(0, 10);
}
export const shiftMonth = (month: string, delta: number) =>
  addMonths(month + "-01", delta).slice(0, 7);
export const sum = <T>(items: T[], fn: (item: T) => number) =>
  items.reduce((total, item) => total + fn(item), 0);
export const active = (t: Transaction) => t.status !== "canceled";
export const transactionStatus = (
  t: Pick<Transaction, "status" | "date">,
  referenceDate = today(),
) => t.status === "planned" && t.date < referenceDate ? "overdue" : t.status;
export function transactionStatusLabel(
  t: Pick<Transaction, "kind" | "status" | "date">,
  referenceDate = today(),
) {
  const status = transactionStatus(t, referenceDate);
  if (status === "canceled") return "Cancelado";
  if (status === "overdue") return "Atrasado";
  if (t.kind === "income") return status === "paid" ? "Recebido" : "A receber";
  if (t.kind === "transfer")
    return status === "paid" ? "Transferido" : "A transferir";
  return status === "paid" ? "Pago" : "A pagar";
}
export const cashDate = (t: Transaction) =>
  (t.status === "paid" ? t.paidDate : undefined) ?? t.date;
export function setTransactionStatus(
  state: State,
  id: string,
  status: "planned" | "paid",
  paidDate = today(),
): State {
  return {
    ...state,
    transactions: state.transactions.map((t) =>
      t.id === id && active(t) && !t.cardId && t.kind !== "invoice_payment"
        ? {
            ...t,
            status,
            // The due date identifies recurring occurrences and must stay put.
            paidDate: status === "paid" ? t.paidDate ?? paidDate : undefined,
          }
        : t,
    ),
  };
}
export const monthTransactions = (state: State, month: string) =>
  state.transactions.filter((t) => t.date.startsWith(month) && active(t));
export function accountBalance(
  state: State,
  accountId: string,
  through = today(),
) {
  return (
    (state.accounts.find((a) => a.id === accountId)?.openingBalance ?? 0) +
    sum(
      state.transactions.filter(
        (t) => t.status === "paid" && !t.cardId && cashDate(t) <= through,
      ),
      (t) => {
        if (t.kind === "transfer")
          return t.targetAccountId === accountId
            ? t.amount
            : t.accountId === accountId
              ? -t.amount
              : 0;
        if (t.accountId !== accountId) return 0;
        return t.kind === "income" ? t.amount : -t.amount;
      },
    )
  );
}
export const totalBalance = (state: State) =>
  sum(state.accounts, (a) => accountBalance(state, a.id));
export function monthSummary(state: State, month: string) {
  return transactionTotals(monthTransactions(state, month));
}
export function transactionTotals(tx: Transaction[]) {
  const income = sum(
    tx.filter((t) => t.kind === "income"),
    (t) => t.amount,
  );
  const expense = sum(
    tx.filter((t) => t.kind === "expense"),
    (t) => t.amount,
  );
  return {
    income,
    expense,
    result: income - expense,
    paidIncome: sum(
      tx.filter((t) => t.kind === "income" && t.status === "paid"),
      (t) => t.amount,
    ),
    paidExpense: sum(
      tx.filter((t) => t.kind === "expense" && t.status === "paid"),
      (t) => t.amount,
    ),
  };
}
export function categoryTotals(state: State, month: string) {
  return transactionCategories(monthTransactions(state, month));
}
export function transactionCategories(transactions: Transaction[]) {
  const result: Record<string, number> = {};
  transactions
    .filter((t) => t.kind === "expense")
    .forEach((t) => {
      result[t.category] = (result[t.category] ?? 0) + t.amount;
    });
  return Object.entries(result)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}
export function invoice(
  state: State,
  cardId: string,
  month: string,
  paidBefore?: string,
) {
  const charges = monthTransactions(state, month).filter(
    (t) => t.cardId === cardId,
  );
  const total = sum(charges, (t) => t.amount);
  const paid = sum(
    state.transactions.filter(
      (t) =>
        t.kind === "invoice_payment" &&
        t.invoiceKey === `${cardId}:${month}` &&
        t.status === "paid" &&
        (!paidBefore || cashDate(t) < paidBefore),
    ),
    (t) => t.amount,
  );
  return { charges, total, paid, remaining: Math.max(0, total - paid) };
}
export function cardCommitted(state: State, cardId: string) {
  return Math.max(
    0,
    sum(
      state.transactions.filter((t) => t.cardId === cardId && active(t)),
      (t) => t.amount,
    ) -
      sum(
        state.transactions.filter(
          (t) => t.invoiceKey?.startsWith(cardId + ":") && t.status === "paid",
        ),
        (t) => t.amount,
      ),
  );
}
export function payInvoice(state: State, cardId: string, month: string): State {
  const card = state.cards.find((c) => c.id === cardId);
  const { remaining } = invoice(state, cardId, month);
  if (!card || !remaining) return state;
  const payment: Transaction = {
    id: uid(),
    description: `Fatura ${card.name} · ${monthLabel(month)}`,
    kind: "invoice_payment",
    amount: remaining,
    date: today(),
    category: "Fatura",
    accountId: card.accountId,
    status: "paid",
    invoiceKey: `${cardId}:${month}`,
  };
  return {
    ...state,
    transactions: [
      ...state.transactions.map((t) =>
        t.cardId === cardId && t.date.startsWith(month) && active(t)
          ? { ...t, status: "paid" as const }
          : t,
      ),
      payment,
    ],
  };
}
/** base.amount is the exact amount of EACH installment, supplied by the user. */
export function createInstallments(
  base: Omit<Transaction, "id">,
  count: number,
): Transaction[] {
  if (
    !Number.isInteger(count) ||
    count < 1 ||
    count > 120 ||
    base.amount < 1 ||
    base.amount > 100_000_000_000 ||
    !Number.isSafeInteger(base.amount)
  )
    throw new Error("Quantidade ou valor de parcelas inválido.");
  const groupId = count > 1 ? uid() : undefined;
  return Array.from({ length: count }, (_, i) => ({
    ...base,
    id: uid(),
    amount: base.amount,
    date: addMonths(base.date, i),
    status: i === 0 ? base.status : "planned",
    paidDate: i === 0 && base.status === "paid" ? base.paidDate : undefined,
    groupId,
    installment: count > 1 ? i + 1 : undefined,
    installments: count > 1 ? count : undefined,
  }));
}
export function expandRecurrences(
  state: State,
  throughMonth = shiftMonth(currentMonth(), 12),
): State {
  const added: Transaction[] = [];
  const existing = new Set(
    state.transactions
      .filter((t) => t.recurrenceId)
      .map((t) => `${t.recurrenceId}:${t.date}`),
  );
  for (const recurrence of state.recurrences) {
    for (let i = 0; i < 1200; i++) {
      const date = addMonths(recurrence.firstDate, i);
      if (date.slice(0, 7) > throughMonth) break;
      if (!existing.has(`${recurrence.id}:${date}`))
        added.push({
          ...recurrence,
          id: uid(),
          date,
          recurrenceId: recurrence.id,
          status: "planned",
        });
    }
  }
  return added.length
    ? { ...state, transactions: [...state.transactions, ...added] }
    : state;
}
export function projection(state: State, startMonth: string, count: number) {
  // Reconstruct from opening balances. Card charges affect cash on the due date;
  // invoice payments replace, rather than duplicate, those expected outflows.
  const projected = expandRecurrences(state, shiftMonth(startMonth, count - 1));
  return Array.from({ length: count }, (_, index) => {
    const month = shiftMonth(startMonth, index);
    const endDate = addMonths(month + "-01", 1);
    const eligible = projected.transactions.filter(
      (t) =>
        active(t) && cashDate(t) < endDate && !t.cardId && t.kind !== "transfer",
    );
    let balance =
      sum(projected.accounts, (a) => a.openingBalance) +
      sum(eligible, (t) => (t.kind === "income" ? t.amount : -t.amount));
    for (const card of projected.cards) {
      const months = new Set(
        projected.transactions
          .filter((t) => t.cardId === card.id && t.date < endDate && active(t))
          .map((t) => t.date.slice(0, 7)),
      );
      for (const invoiceMonth of months)
        balance -= invoice(projected, card.id, invoiceMonth, endDate).remaining;
    }
    return {
      month,
      name: monthLabel(month, true),
      ...monthSummary(projected, month),
      balance,
    };
  });
}
/** Same due-month ledger used by Movimentações; no opening balances or estimates. */
export function movementProjection(state: State, startMonth: string, count: number) {
  let balance = 0;
  return Array.from({ length: count }, (_, index) => {
    const month = shiftMonth(startMonth, index);
    const summary = monthSummary(state, month);
    balance += summary.result;
    return {
      month, name: monthLabel(month, true), ...summary, balance,
      confirmedResult: summary.paidIncome - summary.paidExpense,
      pendingIncome: summary.income - summary.paidIncome,
      pendingExpense: summary.expense - summary.paidExpense,
      transactionCount: monthTransactions(state, month).filter(
        (t) => t.kind === "income" || t.kind === "expense",
      ).length,
    };
  });
}

export function notifications(state: State, month: string) {
  if (!state.profile.notifications) return [];
  const items: {
    id: string;
    title: string;
    detail: string;
    route: string;
    type: "warning" | "info";
  }[] = [];
  const summary = monthSummary(state, month);
  if (summary.result < 0)
    items.push({
      id: `negative:${month}`,
      title: "Seu mês merece atenção",
      detail: `As despesas previstas superam as receitas em ${money(-summary.result)}.`,
      route: "/orientacao-financeira",
      type: "warning",
    });
  state.transactions
    .filter(
      (t) =>
        active(t) &&
        t.status === "planned" &&
        t.kind === "expense" &&
        !t.cardId &&
        t.date <= today(),
    )
    .slice(0, 12)
    .forEach((t) =>
      items.push({
        id: `due:${t.id}`,
        title:
          t.date < today() ? "Pagamento em atraso" : "Pagamento vence hoje",
        detail: `${t.description} · ${money(t.amount)}`,
        route: "/movimentacoes",
        type: "warning",
      }),
    );
  return items;
}
export function exportFile(
  name: string,
  content: string,
  type = "application/json",
) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function transactionsCsv(transactions: Transaction[]) {
  const escape = (text: string) =>
    '"' + text.replace(/^[=+@\-\t\r]/, "'$&").replaceAll('"', '""') + '"';
  return (
    "\uFEFF" +
    [
      [
        "Data",
        "Descrição",
        "Tipo",
        "Categoria",
        "Valor (R$)",
        "Status",
        "Parcela",
      ],
      ...transactions.map((t) => [
        t.date,
        t.description,
        t.kind,
        t.category,
        (t.amount / 100).toFixed(2).replace(".", ","),
        transactionStatusLabel(t),
        t.installment ? `${t.installment}/${t.installments}` : "",
      ]),
    ]
      .map((row) => row.map(escape).join(";"))
      .join("\r\n")
  );
}
