import { describe, expect, it } from "vitest";
import {
  addMonths,
  createInstallments,
  monthSummary,
  accountBalance,
  payInvoice,
  invoice,
  cardCommitted,
  totalBalance,
  projection,
  expandRecurrences,
  today,
  currentMonth,
  shiftMonth,
  transactionsCsv,
  transactionStatus,
  transactionStatusLabel,
  setTransactionStatus,
} from "./finance";
import { createSeed } from "./seed";
import { parseBackup, type State, type Transaction } from "./model";
const blank = (): State => ({
  ...createSeed(),
  accounts: [
    {
      id: "a",
      name: "Conta A",
      institution: "Banco A",
      type: "Conta corrente",
      openingBalance: 100000,
      color: "#205d48",
    },
    {
      id: "b",
      name: "Conta B",
      institution: "Banco B",
      type: "Conta corrente",
      openingBalance: 0,
      color: "#205d48",
    },
  ],
  cards: [
    {
      id: "card",
      name: "Cartão",
      last4: "1234",
      limit: 100000,
      closingDay: 1,
      dueDay: 10,
      accountId: "a",
      color: "#205d48",
    },
  ],
  transactions: [],
  recurrences: [],
  budgets: [],
  goals: [],
  investments: [],
});
const transaction = (overrides: Partial<Transaction> = {}): Transaction => ({
  id: "tx",
  description: "Compra",
  kind: "expense",
  amount: 10000,
  date: today(),
  accountId: "a",
  category: "Compras",
  status: "paid",
  ...overrides,
});
describe("Motor financeiro", () => {
  it("repete o valor exato da parcela e mantém o dia de vencimento", () => {
    const list = createInstallments(
      transaction({ amount: 3333, date: "2028-01-31" }),
      3,
    );
    expect(list.map((t) => t.amount)).toEqual([3333, 3333, 3333]);
    expect(list.reduce((total, item) => total + item.amount, 0)).toBe(9999);
    expect(list.map((t) => t.date)).toEqual([
      "2028-01-31",
      "2028-02-29",
      "2028-03-31",
    ]);
    expect(list.map((t) => t.status)).toEqual(["paid", "planned", "planned"]);
  });
  it("não pula fevereiro em anos não bissextos", () => {
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
    expect(addMonths("2026-12-31", 1)).toBe("2027-01-31");
  });
  it("aceita um centavo por parcela, sem dividir nem arredondar", () => {
    expect(createInstallments(transaction({ amount: 1 }), 120).map((t) => t.amount))
      .toEqual(Array(120).fill(1));
  });
  it("rejeita quantidades e valores de parcela inválidos", () => {
    for (const count of [0, -1, 1.5, 121, NaN])
      expect(() => createInstallments(transaction(), count)).toThrow();
    for (const amount of [0, -1, 1.5, NaN, 100_000_000_001])
      expect(() => createInstallments(transaction({ amount }), 3)).toThrow();
  });
  it("transferência altera as contas sem gerar receita ou despesa", () => {
    const s = blank();
    s.transactions = [transaction({ kind: "transfer", targetAccountId: "b" })];
    expect(accountBalance(s, "a")).toBe(90000);
    expect(accountBalance(s, "b")).toBe(10000);
    expect(totalBalance(s)).toBe(100000);
    expect(monthSummary(s, currentMonth()).result).toBe(0);
  });
  it("pagamento de fatura altera o caixa uma única vez sem duplicar a despesa", () => {
    const s = blank();
    s.transactions = [transaction({ cardId: "card", status: "planned" })];
    expect(accountBalance(s, "a")).toBe(100000);
    const paid = payInvoice(s, "card", currentMonth());
    expect(accountBalance(paid, "a")).toBe(90000);
    expect(monthSummary(paid, currentMonth()).expense).toBe(10000);
    expect(invoice(paid, "card", currentMonth()).remaining).toBe(0);
    expect(cardCommitted(paid, "card")).toBe(0);
    expect(payInvoice(paid, "card", currentMonth())).toEqual(paid);
  });
  it("o limite do cartão inclui parcelas futuras", () => {
    const s = blank();
    s.transactions = createInstallments(
      transaction({ amount: 10000, cardId: "card", status: "planned" }),
      3,
    );
    expect(cardCommitted(s, "card")).toBe(30000);
    expect(cardCommitted(payInvoice(s, "card", currentMonth()), "card")).toBe(
      20000,
    );
  });
  it("exclui cancelados e não debita previsões do saldo disponível", () => {
    const s = blank();
    s.transactions = [
      transaction({ status: "canceled" }),
      transaction({ id: "2", status: "planned" }),
    ];
    expect(accountBalance(s, "a")).toBe(100000);
    expect(monthSummary(s, currentMonth()).expense).toBe(10000);
  });
  it("projeta compras no cartão sem duplicar a fatura paga", () => {
    const s = blank();
    s.transactions = [transaction({ cardId: "card", status: "planned" })];
    expect(projection(s, currentMonth(), 1)[0].balance).toBe(90000);
    expect(
      projection(payInvoice(s, "card", currentMonth()), currentMonth(), 1)[0]
        .balance,
    ).toBe(90000);
  });
  it("um pagamento posterior não muda retroativamente a projeção anterior", () => {
    const s = blank(),
      previous = shiftMonth(currentMonth(), -1);
    s.transactions = [
      transaction({
        cardId: "card",
        date: `${previous}-10`,
        status: "planned",
      }),
    ];
    const paid = payInvoice(s, "card", previous);
    expect(projection(paid, previous, 1)[0].balance).toBe(90000);
  });
  it("expande recorrências sem duplicar e preserva ocorrências canceladas", () => {
    const s = blank();
    s.recurrences = [
      {
        id: "rec",
        description: "Mensal",
        amount: 10000,
        accountId: "a",
        category: "Moradia",
        kind: "expense",
        firstDate: "2026-01-31",
      },
    ];
    const expanded = expandRecurrences(s, "2026-03");
    expect(expanded.transactions.map((t) => t.date)).toEqual([
      "2026-01-31",
      "2026-02-28",
      "2026-03-31",
    ]);
    expanded.transactions[0].status = "canceled";
    expect(expandRecurrences(expanded, "2026-03")).toEqual(expanded);
  });
  it("valida vínculos e datas de backups", () => {
    const s = blank();
    s.transactions = [transaction({ accountId: "inexistente" })];
    expect(() => parseBackup(s)).toThrow();
    s.transactions = [transaction({ date: "2026-02-31" })];
    expect(() => parseBackup(s)).toThrow();
    expect(() => parseBackup(createSeed())).not.toThrow();
  });
  it("protege exportações CSV contra fórmulas executáveis", () => {
    expect(
      transactionsCsv([transaction({ description: '=HYPERLINK("x")' })]),
    ).toContain("'=");
  });
  it("aplica atraso somente após o vencimento e nunca a pagos ou cancelados", () => {
    const pending = transaction({ date: "2026-12-01", status: "planned" });
    expect(transactionStatus(pending, "2026-11-30")).toBe("planned");
    expect(transactionStatusLabel(pending, "2026-12-01")).toBe("A pagar");
    expect(transactionStatus(pending, "2026-12-02")).toBe("overdue");
    expect(transactionStatusLabel(pending, "2026-12-02")).toBe("Atrasado");
    expect(transactionStatus({ ...pending, status: "paid" }, "2026-12-02")).toBe("paid");
    expect(transactionStatus({ ...pending, status: "canceled" }, "2026-12-02")).toBe("canceled");
    expect(transactionStatusLabel({ ...pending, kind: "income" }, "2026-12-01")).toBe("A receber");
  });
  it("paga uma recorrência antecipada na mesma linha sem recriar a ocorrência", () => {
    const s = blank();
    s.recurrences = [{
      id: "rec", description: "Mensal", amount: 10000, accountId: "a",
      category: "Moradia", kind: "expense", firstDate: "2027-01-15",
    }];
    const expanded = expandRecurrences(s, "2027-03");
    const original = expanded.transactions[0];
    const paid = setTransactionStatus(expanded, original.id, "paid", "2026-12-01");
    expect(paid.transactions[0]).toMatchObject({
      id: original.id, date: "2027-01-15", paidDate: "2026-12-01", status: "paid", recurrenceId: "rec",
    });
    expect(expandRecurrences(paid, "2027-03").transactions).toEqual(paid.transactions);
    expect(paid.transactions).toHaveLength(3);
    expect(accountBalance(paid, "a", "2026-12-01")).toBe(90000);
    expect(accountBalance(paid, "a", "2026-11-30")).toBe(100000);
    expect(projection(paid, "2026-12", 2).map((p) => p.balance)).toEqual([90000, 90000]);
    expect(parseBackup(paid).transactions[0].paidDate).toBe("2026-12-01");
    const unpaid = setTransactionStatus(paid, original.id, "planned");
    expect(unpaid.transactions[0].paidDate).toBeUndefined();
    expect(accountBalance(unpaid, "a", "2026-12-01")).toBe(100000);
    expect(unpaid.transactions.map((t) => t.id)).toEqual(expanded.transactions.map((t) => t.id));
  });
  it("pagamento tardio afeta o caixa na data efetiva e preserva o vencimento", () => {
    const s = blank();
    s.transactions = [transaction({ date: "2026-11-20", status: "planned" })];
    const paid = setTransactionStatus(s, "tx", "paid", "2026-12-01");
    expect(paid.transactions[0].date).toBe("2026-11-20");
    expect(accountBalance(paid, "a", "2026-11-30")).toBe(100000);
    expect(accountBalance(paid, "a", "2026-12-01")).toBe(90000);
    expect(projection(paid, "2026-11", 2).map((p) => p.balance)).toEqual([100000, 90000]);
  });
  it("não propaga o pagamento da primeira parcela para as demais", () => {
    const installments = createInstallments(transaction({
      date: "2027-01-15", paidDate: "2026-12-01", amount: 30000,
    }), 3);
    expect(installments.map((t) => t.paidDate)).toEqual(["2026-12-01", undefined, undefined]);
    const s = { ...blank(), transactions: installments };
    const paid = setTransactionStatus(s, installments[1].id, "paid", "2027-02-15");
    expect(paid.transactions).toHaveLength(3);
    expect(paid.transactions.map((t) => t.status)).toEqual(["paid", "paid", "planned"]);
    expect(paid.transactions[1].date).toBe("2027-02-15");
  });
  it("o status direto não altera compras no cartão nem registros cancelados", () => {
    const s = blank();
    s.transactions = [transaction({ cardId: "card", status: "planned" })];
    expect(setTransactionStatus(s, "tx", "paid")).toEqual(s);
    s.transactions = [transaction({ status: "canceled" })];
    expect(setTransactionStatus(s, "tx", "paid")).toEqual(s);
  });
});
