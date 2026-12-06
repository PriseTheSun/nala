import { describe, it, expect } from "vitest";
import { createSeed } from "../src/lib/seed";
import { createChatRecord, type ChatDraft } from "../src/lib/chat-actions";
import { parseChatResponse } from "./chat-actions";
import { conversationMessages } from "./chat";

const draft = (
  kind: ChatDraft["kind"],
  fields: Record<string, string | null>,
): ChatDraft => ({
  kind,
  fields: Object.entries(fields).map(([name, value]) => ({ name, value })),
});
const account = draft("account", {
  name: "Conta teste",
  institution: "Banco teste",
  type: "Conta corrente",
  openingBalance: "0",
});
const goal = draft("goal", {
  name: "Reserva",
  target: "1000000",
  saved: "0",
  deadline: "2027-12-01",
});

describe("Rascunhos colaborativos do chat", () => {
  it("aceita preenchimento parcial, mas não cria um registro sem dados obrigatórios", () => {
    const partial = draft("goal", { name: "Reserva", target: null });
    expect(
      parseChatResponse(
        JSON.stringify({
          answer: "Qual valor?",
          suggestions: [
            { label: "Definir valor", message: "Me ajude a definir o valor." },
          ],
          draft: partial,
        }),
      ).draft,
    ).toEqual(partial);
    expect(() => createChatRecord(createSeed(), partial, "new-goal")).toThrow(
      "objetivo",
    );
  });
  it("rejeita JSON truncado, campos extras e comandos fora do catálogo", () => {
    for (const value of [
      "{",
      JSON.stringify({
        answer: "Oi",
        suggestions: [],
        draft: { kind: "delete", fields: [] },
      }),
      JSON.stringify({
        answer: "Oi",
        suggestions: [],
        draft: {
          ...account,
          fields: [
            ...account.fields,
            { name: "userId", value: "another-user" },
          ],
        },
      }),
    ])
      expect(() => parseChatResponse(value)).toThrow("nenhum registro");
  });
  it("salva em centavos e preserva os dados de outros módulos", () => {
    const state = createSeed();
    const next = createChatRecord(state, goal, "new-goal");
    expect(next.goals.at(-1)).toMatchObject({
      id: "new-goal",
      target: 1000000,
      saved: 0,
      contributions: [],
    });
    expect(next.accounts).toEqual(state.accounts);
    expect(state.goals.some((g) => g.id === "new-goal")).toBe(false);
    expect(
      createChatRecord(state, account, "new-account").accounts.at(-1)
        ?.openingBalance,
    ).toBe(0);
  });
  it("rejeita valores negativos, datas impossíveis e conta de outro usuário", () => {
    const state = createSeed();
    for (const invalid of [
      draft("goal", {
        name: "Reserva",
        target: "-100",
        saved: "0",
        deadline: "2027-12-01",
      }),
      draft("goal", {
        name: "Reserva",
        target: "100",
        saved: "0",
        deadline: "2027-02-30",
      }),
      draft("transaction", {
        description: "Mercado",
        kind: "expense",
        amount: "10000",
        date: "2026-12-01",
        category: "Alimentação",
        accountId: "not-owned",
        status: "planned",
      }),
    ])
      expect(() => createChatRecord(state, invalid, "new")).toThrow();
  });
  it("não paga uma fatura nem vincula um cartão a outra conta", () => {
    const state = createSeed();
    const card = state.cards[0];
    for (const [accountId, status] of [
      [card.accountId, "paid"],
      ["another", "planned"],
    ]) {
      expect(() =>
        createChatRecord(
          state,
          draft("transaction", {
            description: "Compra",
            kind: "expense",
            amount: "15050",
            date: "2026-12-01",
            category: "Mercado",
            accountId,
            cardId: card.id,
            status,
          }),
          "new",
        ),
      ).toThrow();
    }
  });
  it("não sobrescreve um orçamento existente", () => {
    const state = createSeed();
    const budget = state.budgets[0];
    expect(() =>
      createChatRecord(
        state,
        draft("budget", {
          month: budget.month,
          category: budget.category,
          limit: "100",
        }),
        "new",
      ),
    ).toThrow("Já existe");
  });
  it("não confirma lançamentos futuros nem acrescenta compras a faturas já pagas", () => {
    const state = createSeed();
    const card = state.cards[0];
    const fields = {
      description: "Compra",
      kind: "expense",
      amount: "15050",
      date: "2099-01-01",
      category: "Mercado",
      status: "paid",
    };
    expect(() =>
      createChatRecord(state, draft("transaction", fields), "future-qa"),
    ).toThrow("futuro");
    state.transactions.push({
      id: "paid-invoice-qa",
      description: "Fatura QA",
      kind: "invoice_payment",
      category: "Fatura",
      amount: 15050,
      date: "2026-12-10",
      accountId: card.accountId,
      invoiceKey: `${card.id}:2026-12`,
      status: "paid",
    });
    expect(() =>
      createChatRecord(
        state,
        draft("transaction", {
          ...fields,
          date: "2026-12-10",
          cardId: card.id,
          status: "planned",
        }),
        "paid-card-qa",
      ),
    ).toThrow("Campo inválido");
  });
  it("cria os demais tipos de registro nos módulos correspondentes", () => {
    const state = createSeed();
    const accountId = state.accounts[0].id;
    const transaction = {
      description: "Mercado QA",
      kind: "expense",
      amount: "15050",
      date: "2026-12-01",
      category: "Mercado QA",
      status: "planned",
    };
    expect(
      createChatRecord(
        state,
        draft("transaction", transaction),
        "tx-qa",
      ).transactions.at(-1),
    ).toMatchObject({ id: "tx-qa", amount: 15050 });
    expect(
      createChatRecord(
        state,
        draft("card", {
          name: "Cartão QA",
          last4: "1234",
          limit: "500000",
          closingDay: "5",
          dueDay: "12",
          accountId,
        }),
        "card-qa",
      ).cards.at(-1)?.last4,
    ).toBe("1234");
    expect(
      createChatRecord(
        state,
        draft("budget", {
          month: "2026-12",
          category: "Mercado QA",
          limit: "40000",
        }),
        "budget-qa",
      ).budgets.at(-1)?.limit,
    ).toBe(40000);
    expect(
      createChatRecord(
        state,
        draft("investment", {
          name: "Investimento QA",
          type: "Renda fixa",
          invested: "100000",
          current: "110000",
        }),
        "investment-qa",
      ).investments.at(-1)?.current,
    ).toBe(110000);
    expect(
      createChatRecord(
        state,
        draft("recurrence", {
          description: "Internet QA",
          kind: "expense",
          amount: "9990",
          firstDate: "2026-12-01",
          category: "Serviços",
        }),
        "recurrence-qa",
      ).recurrences.at(-1)?.amount,
    ).toBe(9990);
  });
  it("leva o rascunho e o recibo real de salvamento para a próxima resposta", () => {
    const messages = conversationMessages([
      {
        question: "Criar meta",
        answer: "Revise os dados",
        month: "2026-12",
        interaction: {
          draft: goal,
          suggestions: [],
          applied: { recordId: "new-goal", route: "/metas", at: "2026-12-01" },
        },
      },
    ]);
    expect(messages[1].content).toContain("new-goal");
    expect(messages[1].content).toContain("applied");
  });
});

it("mantém vínculos históricos fora dos novos rascunhos e da edição reaberta", async () => {
  const { draftFromInputs } = await import("../src/components/ChatDraftForm");
  const { chatDraftSchema } = await import("../src/lib/chat-actions");
  for (const kind of ["transaction","recurrence"] as const) {
    const historical = draft(kind, { accountId: "conta-antiga", cardId: "cartao-antigo" });
    const cleaned = draftFromInputs(historical, Object.fromEntries(historical.fields.map(f => [f.name, f.value || ""])));
    expect(cleaned.fields.map(f => f.name)).not.toContain("accountId");
    expect(cleaned.fields.map(f => f.name)).not.toContain("cardId");
    expect(chatDraftSchema.safeParse(cleaned).success).toBe(true);
    expect(chatDraftSchema.safeParse(historical).success).toBe(false);
  }
});
