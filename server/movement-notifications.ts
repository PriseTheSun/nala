import { createHash } from 'node:crypto';
import { Prisma, type PrismaClient } from '@prisma/client';
import type { State, Transaction } from '../src/lib/model';
import { expandRecurrences, money } from '../src/lib/finance';
import { registrationEmailConfiguration } from './registration-email';

type Tx = Prisma.TransactionClient;
const identity = (row: Transaction) => row.recurrenceId ? JSON.stringify(['recurrence', row.recurrenceId, row.date]) : row.id;
export function addedMovements(before: State, after: State) {
  // Existing projected recurrences are not new entries merely because the client saved them.
  const known = new Set(expandRecurrences(before).transactions.map(identity));
  return expandRecurrences(after).transactions.filter(row =>
    ['income', 'expense'].includes(row.kind) && row.status !== 'canceled' && !known.has(identity(row)));
}
export async function enqueueMovementNotices(tx: Tx, userId: string, rows: Transaction[], legacyLedgerId?: string) {
  if (!rows.length) return;
  // Share the same lock as revocation; no recipient can be added after access ends.
  const ledgers = await tx.$queryRaw<{ id: string; ownerId: string; recipientId: string }[]>`
    SELECT id, "ownerId", "recipientId" FROM "SharedLedger"
    WHERE status = 'active' AND "recipientId" IS NOT NULL
      AND ("ownerId" = ${userId} OR "recipientId" = ${userId})
      AND (${legacyLedgerId ? Prisma.sql`id = ${legacyLedgerId}` : Prisma.sql`modules @> ARRAY['transactions']::text[]`})
    ORDER BY id FOR SHARE`;
  const author = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { name: true } });
  const recipients = new Map<string, string | null>([[userId, null]]);
  for (const ledger of ledgers) recipients.set(ledger.ownerId === userId ? ledger.recipientId : ledger.ownerId, ledger.id);
  const notices = rows.flatMap(row => {
    const eventKey = 'movement:' + createHash('sha256').update(JSON.stringify([userId, legacyLedgerId || 'personal', identity(row)])).digest('hex');
    const kind = row.kind === 'income' ? 'receita' : 'despesa';
    return [...recipients].map(([recipient, ledgerId]) => ({
      userId: recipient, eventKey, title: `Nova ${kind} registrada`,
      detail: `${author.name} adicionou ${row.description} · ${money(row.amount)}.`,
      route: '/movimentacoes', emailStatus: 'pending', emailNextAttemptAt: new Date(), sharingLedgerId: ledgerId,
    }));
  });
  // Notification + durable email intent commit together with the financial change.
  for (let index = 0; index < notices.length; index += 500)
    await tx.appNotification.createMany({ data: notices.slice(index, index + 500), skipDuplicates: true });
}
export async function notifyStateAdditions(tx: Tx, userId: string, before: State, after: State) {
  return enqueueMovementNotices(tx, userId, addedMovements(before, after));
}

type EmailConfig = ReturnType<typeof registrationEmailConfiguration>;
export async function sendMovementEmail(email: string, notice: { id: string; title: string }, config: EmailConfig, request: typeof fetch = fetch) {
  // Financial amounts/descriptions remain behind login rather than in inbox previews.
  const response = await request('https://api.resend.com/emails', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
    headers: { Authorization: `Bearer ${config.apiKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': `movement/${notice.id}` },
    body: JSON.stringify({ from: `Nala <${config.from}>`, to: [email], subject: `Nala — ${notice.title}`,
      text: `${notice.title} na sua lista de movimentações.\n\nEntre na Nala para conferir o autor, o valor e os detalhes:\n${config.origin}/movimentacoes\n\nNala` }),
  });
  await response.body?.cancel();
  if (!response.ok) throw new Error('Falha no envio do aviso de movimentação.');
}
export class MovementEmailWorker {
  private running = false;
  constructor(private db: PrismaClient, private send = sendMovementEmail, private configuration = registrationEmailConfiguration) {}
  async flush(limit = 10) {
    if (this.running) return;
    this.running = true;
    try {
      let config: EmailConfig;
      try { config = this.configuration(); } catch { return; } // Keep queued until email is configured.
      for (let index = 0; index < limit; index++) {
        const processed = await this.db.$transaction(async tx => {
          const candidates = await tx.$queryRaw<{ id: string }[]>`
            SELECT id FROM "AppNotification" WHERE "emailStatus" = 'pending' AND "emailNextAttemptAt" <= NOW()
            ORDER BY "emailNextAttemptAt", id LIMIT 1 FOR UPDATE SKIP LOCKED`;
          if (!candidates.length) return false;
          const notice = await tx.appNotification.findUniqueOrThrow({ where: { id: candidates[0].id }, include: { user: { select: { email: true } } } });
          if (notice.sharingLedgerId) {
            const active = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM "SharedLedger"
              WHERE id = ${notice.sharingLedgerId} AND status = 'active'
              AND ("ownerId" = ${notice.userId} OR "recipientId" = ${notice.userId}) FOR SHARE`;
            if (!active.length) {
              await tx.appNotification.update({ where: { id: notice.id }, data: { emailStatus: 'cancelled', emailNextAttemptAt: null } });
              return true;
            }
          }
          // Retry within the provider's 24h idempotency window; ambiguous older sends need manual review.
          if (notice.emailAttempts && Date.now() - notice.createdAt.getTime() >= 23 * 3600000) {
            await tx.appNotification.update({ where: { id: notice.id }, data: { emailStatus: 'failed', emailNextAttemptAt: null } });
            return true;
          }
          try {
            await this.send(notice.user.email, notice, config);
            await tx.appNotification.update({ where: { id: notice.id }, data: { emailStatus: 'sent', emailSentAt: new Date(), emailAttempts: { increment: 1 }, emailNextAttemptAt: null } });
          } catch {
            // Never persist or log provider errors, which can echo credentials or recipient data.
            const attempts = notice.emailAttempts + 1;
            await tx.appNotification.update({ where: { id: notice.id }, data: { emailAttempts: attempts,
              emailStatus: attempts >= 12 ? 'failed' : 'pending',
              emailNextAttemptAt: attempts >= 12 ? null : new Date(Date.now() + Math.min(3600000, 30000 * 2 ** (attempts - 1))) } });
          }
          return true;
        }, { timeout: 15000 });
        if (!processed) break;
      }
    } finally { this.running = false; }
  }
}
