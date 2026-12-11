import { BadRequestException, ConflictException, ForbiddenException, NotFoundException, ServiceUnavailableException, HttpException } from '@nestjs/common';
import { PrismaClient, Prisma, type SharedLedger } from '@prisma/client';
import { createHash, randomBytes } from 'node:crypto';
import { z } from 'zod';
import { emailAddress, verificationToken, registrationEmailConfiguration } from './registration-email';
import { sendSharingEmail } from './sharing-email';
import { sharedEntrySchema, sharingModulesSchema, sharingModuleLabels, type SharedEntryInput, type SharedMember, type SharingModule } from '../src/lib/sharing';
import { readSharedModule } from './sharing-content';
import type { State } from '../src/lib/model';
import { enqueueMovementNotices } from './movement-notifications';

type Actor = { id: string; email: string; name: string };
type Tx = Prisma.TransactionClient;
const hash = (v: string) => createHash('sha256').update(v).digest('hex');
const expired = () => new BadRequestException('O convite expirou ou foi encerrado. Peça um novo convite.');
export const sharingCookie = 'nala_sharing_invite';
export const sharingCookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/api/sharing', maxAge: 72 * 3600000 };
const member = (ledger: SharedLedger, user: Actor) => ledger.ownerId === user.id || ledger.recipientId === user.id ||
  (['pending', 'sending'].includes(ledger.status) && ledger.invitedEmail === user.email);
const route = (ledger: SharedLedger) => !ledger.modules.length || ledger.modules.includes('transactions') ? '/movimentacoes' : ledger.modules.includes('goals') ? '/metas' : '/relatorios';
function requireMovements(ledger: SharedLedger) {
  if (ledger.modules.length && !ledger.modules.includes('transactions')) throw new ForbiddenException('Movimentações não fazem parte deste compartilhamento.');
}
const json = (data: unknown) => data as Prisma.InputJsonValue;
function parse<T>(schema: z.ZodType<T>, input: unknown) {
  const value = schema.safeParse(input);
  if (!value.success) throw new BadRequestException(value.error.issues[0]?.message || 'Dados inválidos.');
  return value.data;
}
function profile(user: { id: string; name: string }, profiles: Map<string, State['profile']>): SharedMember {
  const stored = profiles.get(user.id);
  return { id: user.id, name: stored?.name || user.name, ...(stored?.avatar ? { avatar: stored.avatar } : {}) };
}
export class SharingService {
  constructor(private db: PrismaClient, private send = sendSharingEmail, private configuration = registrationEmailConfiguration) {}
  private async notify(tx: Tx, userId: string, ledger: SharedLedger, event: string, title: string, detail: string) {
    await tx.appNotification.upsert({ where: { userId_eventKey: { userId, eventKey: `${ledger.id}:${event}` } }, update: {},
      create: { userId, eventKey: `${ledger.id}:${event}`, title, detail, route: ['sent', 'invited', 'revoked'].includes(event) ? '/configuracoes#compartilhamento' : route(ledger) } });
  }
  private async audit(tx: Tx, userId: string, action: string, detail: string) {
    await tx.auditLog.create({ data: { userId, action, detail } });
  }
  private async lock(tx: Tx, id: string, user: Actor, active = true) {
    await tx.$queryRaw`SELECT id FROM "SharedLedger" WHERE id = ${id} FOR UPDATE`;
    const ledger = await tx.sharedLedger.findUnique({ where: { id } });
    if (!ledger || !member(ledger, user)) throw new NotFoundException('Compartilhamento não encontrado.');
    if (active && ledger.status !== 'active') throw new ForbiddenException('Este compartilhamento não está ativo.');
    return ledger;
  }
  async invite(user: Actor, input: unknown) {
    // Keep old clients' selected-record invitations compatible; they never gain full-module access.
    const inputValue = parse(z.union([
      z.object({ email: emailAddress, modules: sharingModulesSchema }).strict(),
      z.object({ email: emailAddress, name: z.string().trim().min(2).max(80) }).strict(),
    ]), input);
    const modules: SharingModule[] = 'modules' in inputValue ? inputValue.modules : [];
    const value = { ...inputValue, name: 'name' in inputValue ? inputValue.name : sharingModuleLabels(modules) };
    if (value.email === user.email) throw new BadRequestException('Convide outra pessoa.');
    const config = this.configuration();
    const token = randomBytes(32).toString('hex');
    const pairKey = hash(JSON.stringify([user.email, value.email].sort()));
    const ledger = await this.db.$transaction(async tx => {
      // Persistent limits, including concurrent requests and failed deliveries.
      await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(147203819)`;
      const hour = new Date(Date.now() - 3600000), day = new Date(Date.now() - 86400000);
      if (await tx.sharedLedger.count({ where: { ownerId: user.id, createdAt: { gte: hour } } }) >= 5 ||
          await tx.sharedLedger.count({ where: { invitedEmail: value.email, createdAt: { gte: hour } } }) >= 3 ||
          await tx.sharedLedger.count({ where: { createdAt: { gte: day } } }) >= 90)
        throw new HttpException('Limite de convites atingido. Aguarde antes de enviar outro e-mail.', 429);
      await tx.sharedLedger.updateMany({ where: { pairKey, status: { in: ['pending', 'sending'] }, expiresAt: { lte: new Date() } }, data: { status: 'expired', pairKey: null, tokenHash: null } });
      if (await tx.sharedLedger.findUnique({ where: { pairKey } })) throw new ConflictException('Já existe um convite ou compartilhamento entre vocês. Consulte a lista abaixo.');
      const recipient = await tx.user.findUnique({ where: { email: value.email }, select: { id: true } });
      return tx.sharedLedger.create({ data: { name: value.name, modules, ownerId: user.id, invitedEmail: value.email, recipientId: recipient?.id,
        pairKey, status: 'sending', tokenHash: hash(token), expiresAt: new Date(Date.now() + 72 * 3600000) } });
    });
    try { await this.send(value.email, token, user.name, value.name, config, undefined, modules); }
    catch {
      await this.db.sharedLedger.updateMany({ where: { id: ledger.id, status: 'sending' }, data: { status: 'failed', pairKey: null, tokenHash: null } });
      throw new ServiceUnavailableException('Não foi possível enviar o convite. Nenhum acesso foi concedido. Tente novamente mais tarde.');
    }
    await this.db.$transaction(async tx => {
      const current = await this.lock(tx, ledger.id, user, false);
      if (current.status !== 'sending') return;
      await tx.sharedLedger.update({ where: { id: ledger.id }, data: { status: 'pending' } });
      await this.notify(tx, user.id, ledger, 'sent', 'Convite enviado', `Você convidou ${value.email} para “${value.name}”. Aguardando aceite pelo e-mail.`);
      if (ledger.recipientId) await this.notify(tx, ledger.recipientId, ledger, 'invited', 'Convite de compartilhamento', `${user.name} convidou você para “${value.name}”. Abra o link enviado ao seu e-mail para aceitar.`);
      await this.audit(tx, user.id, 'Convite de compartilhamento enviado', value.name);
    });
    return { id: ledger.id, message: 'Convite enviado. O acesso será liberado após a confirmação por e-mail.' };
  }
  async preview(user: Actor, token: unknown) {
    if (!verificationToken.safeParse(token).success) throw expired();
    const ledger = await this.db.sharedLedger.findUnique({ where: { tokenHash: hash(token as string) }, include: { owner: { select: { name: true } } } });
    if (!ledger || ledger.status !== 'pending' || ledger.expiresAt <= new Date()) throw expired();
    if (ledger.invitedEmail !== user.email) throw new ForbiddenException('Entre com o mesmo e-mail que recebeu o convite.');
    return { id: ledger.id, name: ledger.name, modules: ledger.modules, invitedBy: ledger.owner.name, expiresAt: ledger.expiresAt };
  }
  async accept(user: Actor, token: unknown) {
    const preview = await this.preview(user, token);
    return this.db.$transaction(async tx => {
      const ledger = await this.lock(tx, preview.id, user, false);
      if (ledger.status !== 'pending' || ledger.expiresAt <= new Date() || ledger.tokenHash !== hash(token as string)) throw expired();
      await tx.sharedLedger.update({ where: { id: ledger.id }, data: { status: 'active', recipientId: user.id, tokenHash: null, acceptedAt: new Date() } });
      await tx.user.updateMany({ where: { id: user.id, emailVerifiedAt: null }, data: { emailVerifiedAt: new Date() } });
      for (const id of [ledger.ownerId, user.id]) {
        await this.notify(tx, id, ledger, 'accepted', 'Compartilhamento aceito', ledger.modules.length
          ? `Você e ${id === ledger.ownerId ? user.name : preview.invitedBy} compartilham: ${sharingModuleLabels(ledger.modules)}. Os registros aparecem nas telas habituais; cada pessoa altera somente os próprios.`
          : `“${ledger.name}” está ativo. Cada pessoa pode incluir lançamentos e editar os próprios.`);
        await this.audit(tx, id, 'Compartilhamento aceito', ledger.name);
      }
      return { id: ledger.id };
    });
  }
  async revoke(user: Actor, id: string) {
    await this.db.$transaction(async tx => {
      const ledger = await this.lock(tx, id, user, false);
      if (['revoked', 'expired', 'failed'].includes(ledger.status)) return;
      await tx.sharedLedger.update({ where: { id }, data: { status: 'revoked', tokenHash: null, pairKey: null, revokedAt: new Date() } });
      for (const userId of new Set([ledger.ownerId, ledger.recipientId].filter((v): v is string => !!v))) {
        await this.notify(tx, userId, ledger, 'revoked', 'Compartilhamento encerrado', `${user.name} encerrou o compartilhamento. Os dados da outra pessoa deixaram de aparecer; seus próprios registros foram preservados.`);
        await this.audit(tx, userId, 'Compartilhamento encerrado', ledger.name);
      }
    });
    return { ok: true };
  }
  async list(user: Actor) {
    const rows = await this.db.sharedLedger.findMany({ where: { OR: [{ ownerId: user.id }, { recipientId: user.id }, { invitedEmail: user.email, status: { in: ['pending', 'sending'] } }] },
      orderBy: { createdAt: 'desc' },
      include: { owner: { select: { id: true, name: true } }, recipient: { select: { id: true, name: true } } } });
    const ids = [...new Set(rows.flatMap(row => [row.ownerId, ...(row.recipientId && row.status === 'active' ? [row.recipientId] : [])]))];
    // Read only the public profile, never the other participant's financial document.
    const publicProfiles = ids.length ? await this.db.$queryRaw<{ userId: string; profile: State['profile'] }[]>`
      SELECT "userId", data->'profile' AS profile FROM "FinanceState" WHERE "userId" IN (${Prisma.join(ids)})` : [];
    const profiles = new Map(publicProfiles.map(row => [row.userId, row.profile]));
    return rows.map(row => ({ id: row.id, name: row.name, modules: row.modules, ownerId: row.ownerId, recipientId: ['active', 'revoked'].includes(row.status) ? row.recipientId : null, invitedEmail: row.invitedEmail,
      status: row.status === 'pending' && row.expiresAt <= new Date() ? 'expired' : row.status,
      expiresAt: row.expiresAt, createdAt: row.createdAt,
      members: [profile(row.owner, profiles), ...(row.recipient && row.status === 'active' ? [profile(row.recipient, profiles)] : [])] }));
  }
  async moduleContent(user: Actor, module: string, query: unknown) {
    const selected = parse(z.enum(['transactions', 'goals', 'reports']), module);
    return readSharedModule(this.db, user, selected, query);
  }
  async entries(user: Actor, id: string, query: unknown) {
    const { month, page } = parse(z.object({ month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/), page: z.coerce.number().int().min(1).max(2500).default(1) }).strict(), query);
    return this.db.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "SharedLedger" WHERE id = ${id} FOR SHARE`;
      const ledger = await tx.sharedLedger.findUnique({ where: { id } });
      if (!ledger || !member(ledger, user)) throw new NotFoundException('Compartilhamento não encontrado.');
      requireMovements(ledger);
      if (!['active', 'revoked'].includes(ledger.status)) return { items: [], total: 0, page, readOnly: true };
      const where = { ledgerId: id, month, ...(ledger.status === 'revoked' ? { creatorId: user.id } : {}) };
      const [items, total] = await Promise.all([
        tx.sharedTransaction.findMany({ where, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], skip: (page - 1) * 20, take: 20,
          select: { id: true, creatorId: true, data: true, revision: true, sourceTransactionId: true } }),
        tx.sharedTransaction.count({ where }),
      ]);
      return { items, total, page, readOnly: ledger.status !== 'active' };
    });
  }
  async create(user: Actor, id: string, input: unknown) {
    const parsed = parse(z.union([z.object({ sourceId: z.string().min(1).max(100) }).strict(), z.object({ data: sharedEntrySchema }).strict()]), input);
    return this.db.$transaction(async tx => {
      const ledger = await this.lock(tx, id, user);
      requireMovements(ledger);
      let data: SharedEntryInput;
      let sourceId: string | undefined;
      if ('sourceId' in parsed) {
        sourceId = parsed.sourceId;
        const finance = await tx.financeState.findUnique({ where: { userId: user.id } });
        const source = (finance?.data as unknown as State)?.transactions.find(t => t.id === sourceId);
        if (!source || !['income', 'expense'].includes(source.kind)) throw new BadRequestException('Escolha uma receita ou despesa da sua conta.');
        data = parse(sharedEntrySchema, { description: source.description, kind: source.kind, amount: source.amount, date: source.date, category: source.category, status: source.status, ...(source.paidDate ? { paidDate: source.paidDate } : {}) });
        const existing = await tx.sharedTransaction.findUnique({ where: { ledgerId_creatorId_sourceTransactionId: { ledgerId: id, creatorId: user.id, sourceTransactionId: sourceId } } });
        if (existing) return { id: existing.id };
      } else data = parsed.data;
      if (await tx.sharedTransaction.count({ where: { ledgerId: id } }) >= 50000) throw new BadRequestException('Esta área atingiu o limite de 50.000 lançamentos.');
      const entry = await tx.sharedTransaction.create({ data: { ledgerId: id, creatorId: user.id, sourceTransactionId: sourceId, data: json(data), month: data.date.slice(0, 7) } });
      await enqueueMovementNotices(tx, user.id, [{ ...data, id: entry.id }], id);
      await this.audit(tx, user.id, 'Movimentação compartilhada criada', ledger.name);
      return { id: entry.id };
    });
  }
  async edit(user: Actor, ledgerId: string, id: string, input: unknown, remove = false) {
    const { revision, data } = parse(z.object({ revision: z.number().int().nonnegative(), data: sharedEntrySchema.optional() }).strict(), input);
    if (!remove && !data) throw new BadRequestException('Informe os dados da movimentação.');
    return this.db.$transaction(async tx => {
      const ledger = await this.lock(tx, ledgerId, user);
      requireMovements(ledger);
      const row = await tx.sharedTransaction.findFirst({ where: { id, ledgerId } });
      if (!row) throw new NotFoundException('Lançamento não encontrado.');
      if (row.creatorId !== user.id) throw new ForbiddenException('Somente o autor pode alterar ou excluir este lançamento.');
      if (row.revision !== revision) throw new ConflictException('Este lançamento mudou. Atualize a lista antes de continuar.');
      if (remove) await tx.sharedTransaction.delete({ where: { id } });
      else await tx.sharedTransaction.update({ where: { id }, data: { data: json(data), month: data!.date.slice(0, 7), revision: { increment: 1 } } });
      await this.audit(tx, user.id, remove ? 'Movimentação compartilhada excluída' : 'Movimentação compartilhada atualizada', ledger.name);
      return { ok: true };
    });
  }
  async notifications(user: Actor) {
    // A recipient may create their account after the invitation was delivered.
    const invites = await this.db.sharedLedger.findMany({ where: { invitedEmail: user.email, status: 'pending', expiresAt: { gt: new Date() } }, include: { owner: { select: { name: true } } } });
    await this.db.$transaction(async tx => {
      for (const ledger of invites) {
        await tx.sharedLedger.updateMany({ where: { id: ledger.id, recipientId: null }, data: { recipientId: user.id } });
        await this.notify(tx, user.id, ledger, 'invited', 'Convite de compartilhamento', `${ledger.owner.name} convidou você para “${ledger.name}”. Abra o link enviado ao seu e-mail para aceitar.`);
      }
    });
    const [items, unreadCount] = await this.db.$transaction([
      this.db.appNotification.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' }, take: 100,
        select: { id: true, title: true, detail: true, route: true, readAt: true, createdAt: true } }),
      this.db.appNotification.count({ where: { userId: user.id, readAt: null } }),
    ]);
    return { items, unreadCount };
  }
  async readNotifications(user: Actor, input: unknown) {
    const { ids } = parse(z.object({ ids: z.array(z.string().uuid()).max(100).optional() }).strict(), input);
    await this.db.appNotification.updateMany({ where: { userId: user.id, readAt: null, ...(ids ? { id: { in: ids } } : {}) }, data: { readAt: new Date() } });
    return { ok: true };
  }
}
