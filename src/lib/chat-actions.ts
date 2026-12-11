import { z } from "zod";
import { chatChartRequestsSchema, type ChatChart } from "./chat-charts";
import { parseBackup, type State } from "./model";
import { invoice, today } from "./finance";

export const draftKinds = [
  "account",
  "transaction",
  "card",
  "budget",
  "goal",
  "investment",
  "recurrence",
] as const;
export type DraftKind = (typeof draftKinds)[number];
type DraftField = {
  name: string;
  label: string;
  type?: "money" | "date" | "month" | "number" | "account" | "card";
  options?: [string, string][];
  optional?: boolean;
};
const account: DraftField = {
  name: "accountId",
  label: "Conta",
  type: "account",
  optional: true,
};
const category: DraftField = { name: "category", label: "Categoria" };
const kind: DraftField = {
  name: "kind",
  label: "Tipo",
  options: [
    ["expense", "Despesa"],
    ["income", "Receita"],
  ],
};
const amount: DraftField = {
  name: "amount",
  label: "Valor (R$)",
  type: "money",
};
const card: DraftField = {
  name: "cardId",
  label: "Cartão (opcional)",
  type: "card",
  optional: true,
};
export const draftModules: Record<
  DraftKind,
  { title: string; module: string; route: string; fields: DraftField[] }
> = {
  account: {
    title: "Nova conta",
    module: "Contas",
    route: "/contas",
    fields: [
      { name: "name", label: "Nome da conta" },
      { name: "institution", label: "Instituição" },
      {
        name: "type",
        label: "Tipo de conta",
        options: [
          ["Conta corrente", "Conta corrente"],
          ["Poupança", "Poupança"],
          ["Carteira", "Carteira"],
          ["Conta digital", "Conta digital"],
        ],
      },
      { name: "openingBalance", label: "Saldo inicial (R$)", type: "money" },
    ],
  },
  transaction: {
    title: "Novo lançamento",
    module: "Movimentações",
    route: "/movimentacoes",
    fields: [
      { name: "description", label: "Descrição" },
      kind,
      amount,
      { name: "date", label: "Data", type: "date" },
      category,
      account,
      card,
      {
        name: "status",
        label: "Situação",
        options: [
          ["planned", "Previsto"],
          ["paid", "Confirmado"],
        ],
      },
    ],
  },
  card: {
    title: "Novo cartão",
    module: "Cartões e faturas",
    route: "/cartoes",
    fields: [
      { name: "name", label: "Nome do cartão" },
      { name: "last4", label: "Últimos 4 dígitos" },
      { name: "limit", label: "Limite (R$)", type: "money" },
      { name: "closingDay", label: "Dia de fechamento (1–28)", type: "number" },
      { name: "dueDay", label: "Dia de vencimento (1–28)", type: "number" },
      account,
    ],
  },
  budget: {
    title: "Novo orçamento",
    module: "Orçamento",
    route: "/orcamento",
    fields: [
      { name: "month", label: "Mês", type: "month" },
      category,
      { name: "limit", label: "Limite mensal (R$)", type: "money" },
    ],
  },
  goal: {
    title: "Nova meta",
    module: "Metas financeiras",
    route: "/metas",
    fields: [
      { name: "name", label: "Nome da meta" },
      { name: "target", label: "Objetivo (R$)", type: "money" },
      { name: "saved", label: "Já guardado (R$)", type: "money" },
      { name: "deadline", label: "Prazo", type: "date" },
    ],
  },
  investment: {
    title: "Novo investimento",
    module: "Investimentos",
    route: "/investimentos",
    fields: [
      { name: "name", label: "Nome" },
      { name: "type", label: "Tipo de investimento" },
      { name: "invested", label: "Valor investido (R$)", type: "money" },
      { name: "current", label: "Valor atual (R$)", type: "money" },
    ],
  },
  recurrence: {
    title: "Nova recorrência mensal",
    module: "Movimentações",
    route: "/movimentacoes",
    fields: [
      { name: "description", label: "Descrição" },
      kind,
      amount,
      { name: "firstDate", label: "Primeira data", type: "date" },
      category,
      account,
      card,
    ],
  },
};
export const enabledDraftKinds = ["transaction", "goal", "recurrence"] as const;
export const isDraftEnabled = (kind: DraftKind): kind is (typeof enabledDraftKinds)[number] =>
  (enabledDraftKinds as readonly string[]).includes(kind);
export const activeDraftModules = Object.fromEntries(enabledDraftKinds.map((kind) => [kind, {
  ...draftModules[kind],
  fields: draftModules[kind].fields.filter((field) => !["account", "card"].includes(field.type || "")),
}])) as Record<(typeof enabledDraftKinds)[number], typeof draftModules.transaction>;

export function reviewModule(kind: DraftKind) {
  return isDraftEnabled(kind) ? activeDraftModules[kind] : draftModules[kind];
}

export const chatDraftSchema = z
  .object({
    kind: z.enum(draftKinds),
    fields: z
      .array(
        z
          .object({
            name: z.string().max(40),
            value: z.string().max(500).nullable(),
          })
          .strict(),
      )
      .max(12),
  })
  .strict()
  .superRefine((draft, ctx) => {
    const names = reviewModule(draft.kind).fields.map((f) => f.name);
    const seen = new Set<string>();
    for (const field of draft.fields) {
      if (!names.includes(field.name) || seen.has(field.name))
        ctx.addIssue({
          code: "custom",
          message: "Campo inválido ou repetido no rascunho.",
        });
      seen.add(field.name);
    }
  });
export type ChatDraft = z.infer<typeof chatDraftSchema>;
export const chatSuggestionsSchema = z
  .array(
    z
      .object({
        label: z.string().trim().min(1).max(64),
        message: z.string().trim().min(1).max(500),
      })
      .strict(),
  )
  .max(3);
export type ChatSuggestion = z.infer<typeof chatSuggestionsSchema>[number];
export const chatResponseSchema = z
  .object({
    answer: z.string().trim().min(1).max(12000),
    suggestions: chatSuggestionsSchema,
    draft: chatDraftSchema.nullable(),
    charts: chatChartRequestsSchema.default([]),
  })
  .strict();
export type ChatInteraction = Omit<
  z.infer<typeof chatResponseSchema>,
  "answer" | "charts"
> & {
  charts?: ChatChart[];
  applied?: { recordId: string; at: string; route: string };
};

/** Untrusted model fields become a small, allowlisted record, never a state patch. */
export function createChatRecord(
  state: State,
  raw: unknown,
  id: string,
): State {
  const draft = chatDraftSchema.parse(raw);
  const fields = Object.fromEntries(
    draft.fields.map((f) => [f.name, f.value?.trim() ?? ""]),
  );
  const record: Record<string, unknown> = { id, color: "#205D48" };
  for (const field of reviewModule(draft.kind).fields) {
    const value = fields[field.name];
    if (!value) {
      if (field.optional) continue;
      throw new Error(`Preencha ${field.label.toLocaleLowerCase("pt-BR")}.`);
    }
    if (field.options && !field.options.some(([option]) => option === value))
      throw new Error(
        `Selecione uma opção válida em ${field.label.toLocaleLowerCase("pt-BR")}.`,
      );
    if (field.type === "money" || field.type === "number") {
      if (!/^-?\d+$/.test(value) || !Number.isSafeInteger(Number(value)))
        throw new Error(`Confira ${field.label.toLocaleLowerCase("pt-BR")}.`);
      record[field.name] = Number(value);
    } else record[field.name] = value;
  }
  if (record.cardId) {
    const linked = state.cards.find((c) => c.id === record.cardId);
    if (
      !linked ||
      linked.accountId !== record.accountId ||
      record.kind !== "expense"
    )
      throw new Error("Selecione um cartão vinculado à conta da despesa.");
    if (record.status === "paid")
      throw new Error(
        "Compras no cartão devem ficar previstas até o pagamento da fatura.",
      );
    const firstMonth = String(record.date || record.firstDate).slice(0, 7);
    if (
      invoice(state, linked.id, firstMonth).paid > 0 ||
      (draft.kind === "recurrence" &&
        state.transactions.some(
          (t) =>
            t.kind === "invoice_payment" &&
            t.status === "paid" &&
            t.invoiceKey?.startsWith(linked.id + ":") &&
            t.invoiceKey.split(":")[1] >= firstMonth,
        ))
    )
      throw new Error(
        "Esse período já tem uma fatura paga. Revise o vencimento ou ajuste a fatura em Cartões e faturas.",
      );
  }
  if (record.status === "paid" && String(record.date) > today())
    throw new Error(
      "Um lançamento futuro deve ficar como previsto. Confira a data ou a situação.",
    );
  const next = structuredClone(state);
  const push = (
    key:
      | "accounts"
      | "transactions"
      | "cards"
      | "budgets"
      | "goals"
      | "investments"
      | "recurrences",
  ) => (next[key] as unknown[]).push(record);
  switch (draft.kind) {
    case "account":
      push("accounts");
      break;
    case "transaction":
      push("transactions");
      break;
    case "card":
      push("cards");
      break;
    case "budget":
      if (
        next.budgets.some(
          (b) =>
            b.month === record.month &&
            b.category.toLocaleLowerCase("pt-BR") ===
              String(record.category).toLocaleLowerCase("pt-BR"),
        )
      )
        throw new Error(
          "Já existe um orçamento para essa categoria e mês. Ajuste o limite na página Orçamento.",
        );
      push("budgets");
      break;
    case "goal":
      Object.assign(record, { icon: "target", contributions: [] });
      push("goals");
      break;
    case "investment":
      push("investments");
      break;
    case "recurrence":
      push("recurrences");
      break;
  }
  try {
    return parseBackup(next);
  } catch {
    throw new Error(
      "Confira os valores, as datas e a conta selecionada antes de salvar.",
    );
  }
}
