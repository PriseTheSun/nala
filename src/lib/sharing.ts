import { z } from "zod";
import { transactionSchema, type State, type Transaction } from "./model";
import { monthSummary, movementProjection } from "./finance";
export const sharingModules = [
  { id: "transactions", label: "Movimentações", description: "Receitas e despesas existentes e futuras na mesma lista de Lançamentos do mês." },
  { id: "goals", label: "Metas", description: "Objetivos, valores reservados, prazos e progresso das metas." },
  { id: "reports", label: "Relatórios", description: "Totais, gráficos e categorias, sem liberar os lançamentos individuais por este módulo." },
] as const;
export const sharingModulesSchema = z.array(z.enum(["transactions", "goals", "reports"])).min(1, "Selecione pelo menos um módulo.").max(3)
  .refine(values => new Set(values).size === values.length, "Não repita módulos.");
export type SharingModule = typeof sharingModules[number]["id"];
export const sharingModuleLabels = (modules: readonly string[]) => sharingModules.filter(m => modules.includes(m.id)).map(m => m.label).join(", ");
export const sharedEntrySchema = transactionSchema.pick({ description: true, amount: true, date: true, category: true, status: true, paidDate: true })
  .extend({ kind: z.enum(["income", "expense"]) }).strict();
export type SharedEntryInput = z.infer<typeof sharedEntrySchema>;
export type SharedMember = { id: string; name: string; avatar?: string };
export type SharedLedgerView = { id: string; name: string; modules: SharingModule[]; ownerId: string; recipientId: string | null; invitedEmail: string; status: string; expiresAt: string; createdAt: string; members: SharedMember[] };
export type SharedEntry = { id: string; creatorId: string; revision: number; sourceTransactionId: string | null; data: SharedEntryInput };
export type AppNotice = { id: string; title: string; detail: string; route: string; readAt: string | null; createdAt: string };
export type SharedMovement = { data: Transaction; author: SharedMember; editable: boolean; ledgerId?: string; revision?: number; sourceTransactionId?: string | null };
export type SharedGoal = { data: State["goals"][number]; author: SharedMember };
export type SharedModuleData = {
  transactions: { movements: SharedMovement[]; participants: SharedMember[] };
  goals: { goals: SharedGoal[]; participants: SharedMember[] };
  reports: { summary: ReturnType<typeof monthSummary>; categories: { name: string; value: number }[]; projection: ReturnType<typeof movementProjection>; participants: SharedMember[] };
};
export type MovementRow = Transaction & { sourceId: string; author: SharedMember; editable: boolean; ledgerId?: string; revision?: number };
export function sameMovement(a: Transaction, b: Transaction) {
  return ["description", "kind", "amount", "date", "paidDate", "category", "status"].every(key => a[key as keyof Transaction] === b[key as keyof Transaction]);
}
export function mergeMovements(personal: Transaction[], author: SharedMember, shared: SharedMovement[]): MovementRow[] {
  const originals = new Map<string, Transaction>();
  for (const t of personal) originals.set(`${author.id}:${t.id}`, t);
  for (const row of shared) if (!row.ledgerId) originals.set(`${row.author.id}:${row.data.id}`, row.data);
  const rows: MovementRow[] = personal.map(t => ({ ...t, sourceId: t.id, id: `personal:${author.id}:${t.id}`, author, editable: true }));
  const included = new Set(rows.map(t => t.id));
  for (const row of shared) {
    const original = row.sourceTransactionId ? originals.get(`${row.author.id}:${row.sourceTransactionId}`) : undefined;
    if (original && sameMovement(original, row.data)) continue;
    const id = row.ledgerId ? `legacy:${row.ledgerId}:${row.data.id}` : `personal:${row.author.id}:${row.data.id}`;
    if (included.has(id)) continue;
    included.add(id);
    rows.push({ ...row.data, id, sourceId: row.data.id, author: row.author, editable: row.editable, ...(row.ledgerId ? { ledgerId: row.ledgerId, revision: row.revision } : {}) });
  }
  return rows;
}
type Report = Omit<SharedModuleData['reports'], 'participants'>;
export function combineReports(personal: Report, shared: Report | null): Report {
  if (!shared) return personal;
  function addNumbers<T extends object>(base: T, extra: T): T {
    const values = extra as Record<string, unknown>;
    return Object.fromEntries(Object.entries(base).map(([key, value]) => [key,
      typeof value === 'number' && typeof values[key] === 'number' ? value + values[key] : value])) as T;
  }
  const categories = new Map(personal.categories.map(row => [row.name, row.value]));
  for (const row of shared.categories) categories.set(row.name, (categories.get(row.name) || 0) + row.value);
  return { summary: addNumbers(personal.summary, shared.summary),
    categories: [...categories].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value),
    projection: personal.projection.map(row => { const extra = shared.projection.find(item => item.month === row.month); return extra ? addNumbers(row, extra) : row; }) };
}
export function sharedReportCsv(report: Report) {
  const rows = [['Indicador / Categoria', 'Valor (R$)'], ['Receitas previstas', report.summary.income], ['Despesas previstas', report.summary.expense],
    ['Resultado do mês', report.summary.result], ['Receitas recebidas', report.summary.paidIncome], ['Despesas pagas', report.summary.paidExpense],
    ...report.categories.map(row => [`Categoria: ${row.name}`, row.value])];
  const escape = (value: string | number) => '"' + (typeof value === 'number' ? (value / 100).toFixed(2).replace('.', ',') : value)
    .replace(/^[=+@\-\t\r]/, "'$&").replaceAll('"', '""') + '"';
  return '\uFEFF' + rows.map(row => row.map(value => escape(value)).join(';')).join('\r\n');
}
