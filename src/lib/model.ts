import { z } from "zod";
import { defaultGuardrails, modelIds } from "./ai-settings";
import { randomAvatar } from "./avatars";

const id = z.string().min(1).max(100);
const text = z.string().trim().min(1).max(500);
const cents = z.number().int().safe().nonnegative().max(100_000_000_000);
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const d = new Date(value + "T12:00:00");
    return !Number.isNaN(+d) && d.toISOString().slice(0, 10) === value;
  }, "Data inválida");
export const transactionSchema = z.object({
  id,
  description: text,
  kind: z.enum(["income", "expense", "transfer", "invoice_payment"]),
  amount: cents.positive(),
  date,
  category: text,
  accountId: id,
  cardId: id.optional(),
  targetAccountId: id.optional(),
  status: z.enum(["paid", "planned", "canceled"]),
  groupId: id.optional(),
  installment: z.number().int().positive().optional(),
  installments: z.number().int().positive().optional(),
  recurrenceId: id.optional(),
  invoiceKey: z.string().optional(),
});
export const stateSchema = z.object({
  version: z.literal(1),
  profile: z.object({
    name: text,
    currency: z.literal("BRL"),
    notifications: z.boolean(),
    demo: z.boolean(),
    avatar: z.string().max(350000).refine((value) =>
      /^(male|female)-(0[1-9]|10)$/.test(value) ||
      /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value),
      "Imagem de perfil inválida.",
    ).optional(),
  }),
  ai: z.object({ model: z.enum(modelIds).default("gpt-4.1-mini") }).default({ model: "gpt-4.1-mini" }),
  guardrails: z.array(z.object({ id, name: text, content: z.string().trim().min(1).max(10000) })).max(100).default(defaultGuardrails),
  accounts: z
    .array(
      z.object({
        id,
        name: text,
        institution: text,
        type: text,
        openingBalance: z
          .number()
          .int()
          .safe()
          .min(-100_000_000_000)
          .max(100_000_000_000),
        color: z.string().regex(/^#[a-fA-F0-9]{6}$/),
      }),
    )
    .max(100),
  cards: z
    .array(
      z.object({
        id,
        name: text,
        last4: z.string().regex(/^\d{4}$/),
        limit: cents.positive(),
        closingDay: z.number().int().min(1).max(28),
        dueDay: z.number().int().min(1).max(28),
        accountId: id,
        color: z.string().regex(/^#[a-fA-F0-9]{6}$/),
      }),
    )
    .max(100),
  transactions: z.array(transactionSchema).max(50000),
  recurrences: z
    .array(
      z.object({
        id,
        description: text,
        kind: z.enum(["income", "expense"]),
        amount: cents.positive(),
        category: text,
        accountId: id,
        cardId: id.optional(),
        firstDate: date,
      }),
    )
    .max(1000),
  budgets: z.array(
    z.object({
      month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
      category: text,
      limit: cents.positive(),
    }),
  ),
  goals: z
    .array(
      z.object({
        id,
        name: text,
        target: cents.positive(),
        saved: cents,
        deadline: date,
        icon: z.string(),
        color: z.string(),
        contributions: z.array(
          z.object({ id, date, amount: cents.positive() }),
        ),
      }),
    )
    .max(100),
  investments: z
    .array(
      z.object({ id, name: text, type: text, invested: cents, current: cents }),
    )
    .max(1000),
  prompts: z
    .array(
      z.object({
        id,
        name: text,
        description: z.string().trim().max(500),
        active: z.boolean(),
        versions: z
          .array(
            z.object({
              version: z.number().int().positive(),
              content: z.string().trim().min(1).max(10000),
              createdAt: z.string(),
            }),
          )
          .min(1),
      }),
    )
    .max(100),
  completedActions: z.array(z.string()),
  readNotifications: z.array(z.string()),
  audit: z
    .array(
      z.object({
        id,
        date: z.string(),
        action: text,
        detail: z.string().max(1000),
      }),
    )
    .max(1000),
});
export type State = z.infer<typeof stateSchema>;
export type Transaction = z.infer<typeof transactionSchema>;
export type Account = State["accounts"][number];
export type Card = State["cards"][number];
export const categories = [
  "Moradia",
  "Alimentação",
  "Transporte",
  "Saúde",
  "Lazer",
  "Educação",
  "Assinaturas",
  "Compras",
  "Salário",
  "Freelance",
  "Outros",
];
export const categoryColors: Record<string, string> = {
  Moradia: "#205d48",
  Alimentação: "#6b9984",
  Transporte: "#a3c4b3",
  Saúde: "#589c9c",
  Lazer: "#d4b67b",
  Educação: "#a19ac4",
  Assinaturas: "#b9c8bd",
  Compras: "#91aaa0",
  Outros: "#d8dfd9",
};
export const uid = () => crypto.randomUUID();

export function parseBackup(value: unknown): State {
  const state = stateSchema.parse(value);
  state.profile.avatar ??= randomAvatar(state.profile.name);
  if (state.prompts.reduce((sum, item) => sum + (item.versions.at(-1)?.content.length ?? 0), 0) + state.guardrails.reduce((sum, item) => sum + item.content.length, 0) > 40000)
    throw new Error("A biblioteca de prompts e guardrails ultrapassa 40.000 caracteres.");
  const accountIds = new Set(state.accounts.map((a) => a.id));
  const cardIds = new Set(state.cards.map((c) => c.id));
  for (const items of [
    state.accounts,
    state.cards,
    state.transactions,
    state.recurrences,
    state.goals,
    state.investments,
    state.prompts,
    state.guardrails,
  ]) {
    if (new Set(items.map((item) => item.id)).size !== items.length)
      throw new Error("O arquivo contém identificadores duplicados.");
  }
  if (
    state.cards.some((c) => !accountIds.has(c.accountId)) ||
    [...state.transactions, ...state.recurrences].some(
      (t) =>
        !accountIds.has(t.accountId) || (t.cardId && !cardIds.has(t.cardId)),
    )
  )
    throw new Error("O arquivo referencia uma conta ou cartão inexistente.");
  if (
    state.transactions.some(
      (t) =>
        t.kind === "transfer" &&
        (!t.targetAccountId ||
          !accountIds.has(t.targetAccountId) ||
          t.targetAccountId === t.accountId ||
          t.cardId),
    )
  )
    throw new Error("Transferência inválida no arquivo.");
  if (
    state.transactions.some(
      (t) =>
        (t.cardId && t.kind !== "expense") ||
        (t.kind === "invoice_payment" &&
          (!t.invoiceKey || !cardIds.has(t.invoiceKey.split(":")[0]))),
    )
  )
    throw new Error("Vínculo de fatura inválido no arquivo.");
  return state;
}
