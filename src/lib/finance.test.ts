import { describe, expect, it } from "vitest";
import {
  addMonths,
  splitInstallments,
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
  it("divide o total sem perder centavos e mantém o dia de vencimento", () => {
    const list = splitInstallments(
      transaction({ amount: 10000, date: "2028-01-31" }),
      3,
    );
    expect(list.map((t) => t.amount)).toEqual([3334, 3333, 3333]);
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
  it("rejeita parcelas sem centavos suficientes", () => {
    expect(() => splitInstallments(transaction({ amount: 2 }), 3)).toThrow();
    expect(() => splitInstallments(transaction(), 121)).toThrow();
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
    s.transactions = splitInstallments(
      transaction({ amount: 30000, cardId: "card", status: "planned" }),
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
});
