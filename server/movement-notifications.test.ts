import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PrismaClient, Prisma } from '@prisma/client';
import { createSeed } from '../src/lib/seed';
import { addedMovements, enqueueMovementNotices, MovementEmailWorker, sendMovementEmail } from './movement-notifications';
const config = { apiKey: 'fixture', from: 'noreply@nala.invalid', origin: 'https://nala.invalid' };
const entry = { id: 'entry', kind: 'income' as const, description: 'Salário', amount: 10000, date: '2026-12-11', category: 'Salário', status: 'paid' as const };
afterEach(() => vi.useRealTimers());
it('distingue criações de edições, baixas e projeções recorrentes já existentes', () => {
  const before = createSeed(); before.transactions = [entry]; before.recurrences = [];
  const after = { ...before, transactions: [{ ...entry, amount: 20000 }, { ...entry, id: 'expense', kind: 'expense' as const }] };
  expect(addedMovements(before, after).map(row => row.id)).toEqual(['expense']);
  expect(addedMovements(before, { ...after, transactions: [{ ...entry, id: 'canceled', status: 'canceled' }] })).toEqual([]);
  before.recurrences = [{ id: 'rule', kind: 'expense', description: 'Conta', amount: 100, firstDate: '2026-12-01', category: 'Casa' }];
  expect(addedMovements(before, structuredClone(before))).toEqual([]);
});
it('notifica autor e cada participante direto uma vez, com e-mail na mesma transação', async () => {
  const createMany = vi.fn().mockResolvedValue({ count: 2 });
  const tx = { $queryRaw: vi.fn().mockResolvedValue([{ id: 'ledger', ownerId: 'alice', recipientId: 'bob' }]), user: { findUniqueOrThrow: vi.fn().mockResolvedValue({ name: 'Alice' }) }, appNotification: { createMany } } as unknown as Prisma.TransactionClient;
  await enqueueMovementNotices(tx, 'alice', [entry]);
  const rows = createMany.mock.calls[0][0].data;
  expect(rows).toHaveLength(2);
  expect(rows.map((row: { userId: string }) => row.userId)).toEqual(['alice', 'bob']);
  expect(rows[0].eventKey).toBe(rows[1].eventKey);
  expect(rows[0]).toMatchObject({ emailStatus: 'pending', sharingLedgerId: null, title: 'Nova receita registrada' });
  expect(rows[1].sharingLedgerId).toBe('ledger');
  expect(createMany.mock.calls[0][0].skipDuplicates).toBe(true);
});
it('envia um e-mail por destinatário, com chave de idempotência, sem valores ou segredos no conteúdo', async () => {
  const request = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ id: 'sent' }));
  await sendMovementEmail('bob@nala.invalid', { id: 'notice', title: 'Nova receita registrada' }, config, request);
  const options = request.mock.calls[0][1]!;
  expect(new Headers(options.headers).get('Idempotency-Key')).toBe('movement/notice');
  const body = JSON.parse(options.body as string);
  expect(body.to).toEqual(['bob@nala.invalid']); expect(body.text).toContain('https://nala.invalid/movimentacoes');
  expect(body.text).not.toContain(config.apiKey); expect(body.text).not.toContain('R$');
});
describe('Entrega durável de e-mails', () => {
  function fixture({ active = true, attempts = 0 } = {}) {
    const notice = { id: 'notice', userId: 'bob', sharingLedgerId: 'ledger', title: 'Nova despesa registrada', user: { email: 'bob@nala.invalid' }, emailAttempts: attempts, createdAt: new Date() };
    const update = vi.fn().mockResolvedValue({});
    const tx = { $queryRaw: vi.fn().mockResolvedValueOnce([{ id: 'notice' }]).mockResolvedValueOnce(active ? [{ id: 'ledger' }] : []), appNotification: { findUniqueOrThrow: vi.fn().mockResolvedValue(notice), update } };
    const db = { $transaction: (fn: (arg: unknown) => unknown) => fn(tx) } as unknown as PrismaClient;
    return { db, update };
  }
  it('mantém o aviso e reagenda quando o provedor falha', async () => {
    const { db, update } = fixture();
    const send = vi.fn().mockRejectedValue(new Error('provider-private-content'));
    await new MovementEmailWorker(db, send, () => config).flush(1);
    expect(update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ emailStatus: 'pending', emailAttempts: 1, emailNextAttemptAt: expect.any(Date) }) }));
    expect(JSON.stringify(update.mock.calls)).not.toContain('provider-private-content');
  });
  it('cancela a entrega após revogação sem enviar', async () => {
    const { db, update } = fixture({ active: false }); const send = vi.fn();
    await new MovementEmailWorker(db, send, () => config).flush(1);
    expect(send).not.toHaveBeenCalled(); expect(update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ emailStatus: 'cancelled' }) }));
  });
  it('marca envio confirmado e preserva a fila quando falta configuração', async () => {
    const { db, update } = fixture(); const send = vi.fn();
    await new MovementEmailWorker(db, send, () => { throw new Error('unconfigured'); }).flush(1);
    expect(update).not.toHaveBeenCalled(); expect(send).not.toHaveBeenCalled();
    await new MovementEmailWorker(db, send, () => config).flush(1);
    expect(send).toHaveBeenCalledOnce(); expect(update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ emailStatus: 'sent', emailSentAt: expect.any(Date) }) }));
  });
});
