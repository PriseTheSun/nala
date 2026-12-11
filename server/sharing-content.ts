import { BadRequestException } from '@nestjs/common';
import { Prisma, type PrismaClient, type SharedLedger } from '@prisma/client';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import { stateSchema, transactionSchema, type State, type Transaction } from '../src/lib/model';
import { expandRecurrences, monthSummary, categoryTotals, movementProjection } from '../src/lib/finance';
import { mergeMovements, type SharedMember, type SharedMovement, type SharedModuleData, type SharingModule } from '../src/lib/sharing';

const safeTransaction = transactionSchema.pick({ id: true, description: true, kind: true, amount: true, date: true,
  paidDate: true, category: true, status: true, installment: true, installments: true, recurrenceId: true });
const financeView = (transactions: Transaction[], recurrences: State['recurrences'] = []) => ({ transactions, recurrences, audit: [] }) as unknown as State;
const querySchema = z.object({ month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/) }).strict();
export async function readSharedModule<M extends SharingModule>(db: PrismaClient, user: { id: string; name: string }, module: M, query: unknown): Promise<SharedModuleData[M]> {
  const parsed = querySchema.safeParse(query);
  if (!parsed.success) throw new BadRequestException('Informe um mês válido.');
  const { month } = parsed.data;
  return db.$transaction(async tx => {
    // Lock the exact bilateral grants while reading; revocation uses the same rows.
    const grants = await tx.$queryRaw<SharedLedger[]>`SELECT * FROM "SharedLedger"
      WHERE status = 'active' AND ("ownerId" = ${user.id} OR "recipientId" = ${user.id}) ORDER BY id FOR SHARE`;
    const peerIds = [...new Set(grants.filter(g => g.modules.includes(module))
      .map(g => g.ownerId === user.id ? g.recipientId : g.ownerId).filter((id): id is string => !!id && id !== user.id))];
    const legacyGrants = module === 'transactions' ? grants.filter(g => !g.modules.length).map(g => g.id) : [];
    const legacy = module === 'goals' ? [] : await tx.sharedTransaction.findMany({
      where: { OR: [{ creatorId: { in: [user.id, ...peerIds] } }, ...(legacyGrants.length ? [{ ledgerId: { in: legacyGrants } }] : [])] },
      include: { ledger: { select: { status: true } } }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
    const authorIds = [...new Set([user.id, ...peerIds, ...legacy.map(row => row.creatorId)])];
    const profiles = await tx.$queryRaw<{ userId: string; profile: State['profile'] }[]>`
      SELECT "userId", data->'profile' AS profile FROM "FinanceState" WHERE "userId" IN (${Prisma.join(authorIds)})`;
    const users = await tx.user.findMany({ where: { id: { in: authorIds } }, select: { id: true, name: true } });
    const authors = new Map<string, SharedMember>(users.map(person => {
      const profile = profiles.find(p => p.userId === person.id)?.profile;
      return [person.id, { id: person.id, name: profile?.name || person.name, ...(profile?.avatar ? { avatar: profile.avatar } : {}) }];
    }));
    const participants = [...new Set([...peerIds, ...legacy.filter(row => row.creatorId !== user.id).map(row => row.creatorId)])]
      .flatMap(id => authors.get(id) ? [authors.get(id)!] : []);
    // Only the chosen module is read. No sessions, prompts, account/card data or other modules leave the server.
    if (module === 'goals') {
      const records = peerIds.length ? await tx.$queryRaw<{ userId: string; goals: unknown }[]>`
        SELECT "userId", data->'goals' AS goals FROM "FinanceState" WHERE "userId" IN (${Prisma.join(peerIds)})` : [];
      return { participants, goals: records.flatMap(record => stateSchema.shape.goals.parse(record.goals || [])
        .map(data => ({ data, author: authors.get(record.userId)! }))) } as SharedModuleData[M];
    }
    const records = await tx.$queryRaw<{ userId: string; transactions: unknown; recurrences: unknown }[]>`
      SELECT "userId", data->'transactions' AS transactions, data->'recurrences' AS recurrences FROM "FinanceState"
      WHERE "userId" IN (${Prisma.join([user.id, ...peerIds])})`;
    let ownTransactions: Transaction[] = [];
    const movements: SharedMovement[] = [];
    for (const record of records) {
      const transactions = stateSchema.shape.transactions.parse(record.transactions || []);
      const recurrences = stateSchema.shape.recurrences.parse(record.recurrences || []);
      const expanded = expandRecurrences(financeView(transactions, recurrences));
      const storedIds = new Set(transactions.map(t => t.id));
      const values = expanded.transactions.filter(t => t.status !== 'canceled' && (t.kind === 'income' || t.kind === 'expense')).map(t => safeTransaction.parse({ ...t,
        id: !storedIds.has(t.id) && t.recurrenceId ? createHash('sha256').update(`${t.recurrenceId}:${t.date}`).digest('hex').slice(0, 32) : t.id,
      }));
      if (record.userId === user.id) ownTransactions = values;
      else movements.push(...values.map(data => ({ data, author: authors.get(record.userId)!, editable: false })));
    }
    for (const row of legacy) movements.push({ data: safeTransaction.parse({ ...(row.data as object), id: row.id }),
      author: authors.get(row.creatorId)!, ledgerId: row.ledgerId, revision: row.revision, sourceTransactionId: row.sourceTransactionId,
      editable: row.creatorId === user.id && row.ledger.status === 'active' });
    if (module === 'transactions') return { movements, participants } as SharedModuleData[M];
    // Reports return aggregates, never individual movements, even when only Reports was granted.
    const ownAuthor = authors.get(user.id) || { id: user.id, name: user.name };
    const combined = mergeMovements(ownTransactions, ownAuthor, movements);
    const othersAndLegacy = combined.filter(row => row.author.id !== user.id || !!row.ledgerId);
    const view = financeView(othersAndLegacy);
    return { participants, summary: monthSummary(view, month), categories: categoryTotals(view, month), projection: movementProjection(view, month, 6) } as SharedModuleData[M];
  }, { timeout: 15000 });
}
