import { beforeAll, beforeEach, afterAll, describe, expect, it, vi } from 'vitest';
import { PrismaClient, Prisma } from '@prisma/client';
import { randomBytes, createHash } from 'node:crypto';
import { spawn, type ChildProcess } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { SharingService } from './sharing';
import { createSeed } from '../src/lib/seed';
import type { SharedModuleData, SharingModule } from '../src/lib/sharing';
import { MovementEmailWorker } from './movement-notifications';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
const enabled = process.env.NALA_REGISTRATION_TESTS === '1';
describe.skipIf(!enabled)('Compartilhamento com PostgreSQL e API reais', () => {
  const db = new PrismaClient();
  const send = vi.fn().mockResolvedValue(undefined);
  const service = new SharingService(db, send, () => ({ apiKey: 'fixture', from: 'noreply@nala.invalid', origin: 'https://nala.invalid' }));
  let a: {id:string;email:string;name:string}, b: typeof a, c: typeof a;
  let tokenA: string, tokenB: string, server: ChildProcess | undefined;
  const base = 'http://127.0.0.1:3019/api';
  const origin = 'http://localhost:5180';
  const entry = { description:'Mercado', kind:'expense' as const, category:'Alimentação', amount:12345, date:'2026-12-10', status:'planned' as const };
  async function invite() { const result = await service.invite(a,{email:b.email,name:'Casa'}); return { id:result.id, token:send.mock.calls.at(-1)![1] as string }; }
  const call = (path:string, method='GET', body?:unknown, user=a, cookie=tokenA, requestOrigin=origin) => fetch(base+path,{method,headers:{'Content-Type':'application/json',Origin:requestOrigin,'X-Nala-User':user.id,Cookie:`nala_session=${cookie}`},...(body ? {body:JSON.stringify(body)} : {})});
  beforeAll(async()=>{
    const url=new URL(process.env.DATABASE_URL || '');
    if(url.hostname!=='127.0.0.1'||!url.pathname.endsWith('_test')) throw new Error('Banco descartável obrigatório.');
    server=spawn(process.execPath,['node_modules/tsx/dist/cli.mjs','--tsconfig','server/tsconfig.json','server/main.ts'],{env:{...process.env,NODE_ENV:'test',PORT:'3019',HOST:'127.0.0.1',APP_ORIGIN:origin,RESEND_API_KEY:'',OPENAI_API_KEY:''},stdio:'ignore'});
    for(let i=0;i<80;i++){try{if((await fetch(base+'/health')).ok)return;}catch{}await delay(250);}throw new Error('API de teste não iniciou.');
  },30000);
  beforeEach(async()=>{
    send.mockClear();send.mockResolvedValue(undefined);
    await db.user.deleteMany({where:{email:{endsWith:'@sharing.invalid'}}});
    const make=async(name:string)=>{const state=createSeed();state.profile={...state.profile,name,avatar:'female-01'};state.transactions=[{id:'personal',...entry}];state.recurrences=[];return db.user.create({data:{email:name+'@sharing.invalid',name,passwordHash:'unused',finance:{create:{data:state as unknown as Prisma.InputJsonValue}}}});};
    a=await make('alice');b=await make('bob');c=await make('carol');
    [tokenA,tokenB]=[randomBytes(32).toString('hex'),randomBytes(32).toString('hex')];
    await db.session.createMany({data:[{userId:a.id,tokenHash:createHash('sha256').update(tokenA).digest('hex'),credentialVersion:1,expiresAt:new Date(Date.now()+3600000)},{userId:b.id,tokenHash:createHash('sha256').update(tokenB).digest('hex'),credentialVersion:1,expiresAt:new Date(Date.now()+3600000)}]});
  });
  afterAll(async()=>{server?.kill('SIGTERM');await db.user.deleteMany({where:{email:{endsWith:'@sharing.invalid'}}});await db.$disconnect();});
  it('persiste somente hash, exige aceite e notifica os dois participantes',async()=>{
    const {id,token}=await invite();
    expect(JSON.stringify(await db.sharedLedger.findUnique({where:{id}}))).not.toContain(token);
    expect(await service.entries(b,id,{month:'2026-12'})).toMatchObject({items:[],readOnly:true});
    await expect(service.create(b,id,{data:entry})).rejects.toThrow('não está ativo');
    expect((await service.notifications(a)).unreadCount).toBe(1);expect((await service.notifications(b)).unreadCount).toBe(1);
    expect(await service.preview(b,token)).toMatchObject({name:'Casa'});
    await service.accept(b,token);
    expect((await service.notifications(a)).unreadCount).toBe(2);expect((await service.notifications(b)).unreadCount).toBe(2);
    expect((await db.user.findUnique({where:{id:b.id}}))?.emailVerifiedAt).toBeInstanceOf(Date);
    await expect(service.accept(b,token)).rejects.toThrow('expirou');
  });
  it('não aceita e-mail diferente, tokens adulterados, expirados ou revogados',async()=>{
    const {id,token}=await invite();
    await expect(service.preview(c,token)).rejects.toThrow('mesmo e-mail');
    await expect(service.accept(a,token)).rejects.toThrow('mesmo e-mail');
    await expect(service.accept(b,'b'.repeat(64))).rejects.toThrow('expirou');
    await db.sharedLedger.update({where:{id},data:{expiresAt:new Date(0)}});
    await expect(service.accept(b,token)).rejects.toThrow('expirou');
    await service.revoke(a,id);await expect(service.accept(b,token)).rejects.toThrow('expirou');
  });
  it('aceita uma única vez em concorrência e bloqueia convites recíprocos duplicados',async()=>{
    const {token}=await invite();await expect(service.invite(b,{email:a.email,name:'Outra casa'})).rejects.toThrow('Já existe');
    const results=await Promise.allSettled([service.accept(b,token),service.accept(b,token)]);
    expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1);
    expect(await db.appNotification.count({where:{eventKey:{endsWith:':accepted'}}})).toBe(2);
  });
  it('isola autores, outras contas e não altera o estado financeiro pessoal',async()=>{
    const {id,token}=await invite();await service.accept(b,token);
    const before=await db.financeState.findMany({where:{userId:{in:[a.id,b.id]}}});
    const created=await service.create(a,id,{data:entry});
    await service.create(b,id,{data:{...entry,description:'Receita Bob',kind:'income'}});
    const list=await service.entries(b,id,{month:'2026-12'});expect(list.items).toHaveLength(2);expect(list.items.some(i=>i.creatorId===a.id)).toBe(true);
    await expect(service.edit(b,id,created.id,{revision:0,data:entry})).rejects.toThrow('Somente o autor');
    await expect(service.edit(b,id,created.id,{revision:0},true)).rejects.toThrow('Somente o autor');
    await expect(service.entries(c,id,{month:'2026-12'})).rejects.toThrow('não encontrado');
    await expect(service.create(c,id,{data:entry})).rejects.toThrow('não encontrado');
    await service.edit(a,id,created.id,{revision:0,data:{...entry,amount:100}});
    await expect(service.edit(a,id,created.id,{revision:0,data:entry})).rejects.toThrow('mudou');
    expect(await db.financeState.findMany({where:{userId:{in:[a.id,b.id]}}})).toEqual(before);
  });
  it('copia somente lançamentos do autor, uma vez, sem campos privados',async()=>{
    const {id,token}=await invite();await service.accept(b,token);
    const copies=await Promise.all([service.create(a,id,{sourceId:'personal'}),service.create(a,id,{sourceId:'personal'})]);expect(copies[0].id).toBe(copies[1].id);
    await expect(service.create(a,id,{sourceId:'unknown'})).rejects.toThrow('sua conta');
    const row=await db.sharedTransaction.findUniqueOrThrow({where:{id:copies[0].id}});expect(row.data).toEqual(entry);
    await expect(service.create(a,id,{data:{...entry,creatorId:b.id}})).rejects.toThrow();
  });
  it('revogação por qualquer parte bloqueia leitura cruzada e gravações',async()=>{
    const {id,token}=await invite();await service.accept(b,token);
    const own=await service.create(a,id,{data:entry});await service.create(b,id,{data:{...entry,description:'Bob'}});
    await expect(service.revoke(c,id)).rejects.toThrow('não encontrado');
    await service.revoke(b,id);
    const left=await service.entries(a,id,{month:'2026-12'}), right=await service.entries(b,id,{month:'2026-12'});
    expect(left.items).toHaveLength(1);expect(left.items[0].creatorId).toBe(a.id);expect(right.items).toHaveLength(1);expect(right.items[0].creatorId).toBe(b.id);expect(left.readOnly).toBe(true);
    await expect(service.create(a,id,{data:entry})).rejects.toThrow('não está ativo');
    await expect(service.edit(a,id,own.id,{revision:0},true)).rejects.toThrow('não está ativo');
    expect((await service.notifications(a)).items[0].title).toBe('Compartilhamento encerrado');
    expect((await service.notifications(b)).items[0].title).toBe('Compartilhamento encerrado');
  });
  it('revogar e gravar concorrentemente não deixa uma gravação posterior ao encerramento',async()=>{
    const {id,token}=await invite();await service.accept(b,token);
    await Promise.allSettled([service.revoke(a,id),service.create(b,id,{data:entry})]);
    const ledger=await db.sharedLedger.findUniqueOrThrow({where:{id}});
    const entries=await db.sharedTransaction.findMany({where:{ledgerId:id}});
    expect(ledger.status).toBe('revoked');expect(entries.every(e=>e.createdAt<=ledger.revokedAt!)).toBe(true);
  });
  it('remove token quando o envio falha e não concede acesso nem notifica sucesso',async()=>{
    send.mockRejectedValueOnce(new Error('private-provider-secret'));
    await expect(service.invite(a,{email:b.email,name:'Casa'})).rejects.toThrow('Nenhum acesso');
    const row=await db.sharedLedger.findFirstOrThrow({where:{ownerId:a.id}});expect(row.status).toBe('failed');expect(row.tokenHash).toBeNull();expect(row.pairKey).toBeNull();
    expect(await db.appNotification.count({where:{userId:a.id}})).toBe(0);
  });
  it('limita convites por destinatário e não permite auto-convite',async()=>{
    await expect(service.invite(a,{email:a.email,name:'Casa'})).rejects.toThrow('outra pessoa');
    for(let i=0;i<3;i++){const {id}=await invite();await service.revoke(a,id);}
    await expect(invite()).rejects.toThrow('Limite de convites');expect(send).toHaveBeenCalledTimes(3);
  });
  it('entrega o convite no sininho de quem se cadastra depois e isola as leituras',async()=>{
    await service.invite(a,{email:'new@sharing.invalid',name:'Casa'});
    const later=await db.user.create({data:{email:'new@sharing.invalid',name:'Nova pessoa',passwordHash:'unused'}});
    const notices=await service.notifications(later);expect(notices.items).toHaveLength(1);
    await service.notifications(later);expect(await db.appNotification.count({where:{userId:later.id}})).toBe(1);
    await service.readNotifications(c,{ids:[notices.items[0].id]});expect((await service.notifications(later)).unreadCount).toBe(1);
    await service.readNotifications(later,{});expect((await service.notifications(later)).unreadCount).toBe(0);
  });
  it('API exige sessão, vínculo da aba, origem e cookie de validação por e-mail',async()=>{
    const {id,token}=await invite();
    expect((await fetch(base+'/sharing')).status).toBe(401);
    expect((await call('/sharing','GET',undefined,b,tokenA)).status).toBe(412);
    expect((await call('/sharing/'+id,'DELETE',undefined,a,tokenA,'https://evil.invalid')).status).toBe(403);
    expect((await call('/sharing/invitations/accept','POST',{},b,tokenB)).status).toBe(400);
    const opened=await call('/sharing/invitations/open','POST',{token},b,tokenB);expect(opened.status).toBe(200);
    const cookie=opened.headers.getSetCookie().find(c=>c.startsWith('nala_sharing_invite='))!;expect(cookie).toContain('HttpOnly');expect(cookie).toContain('Path=/api/sharing');
    const headers={'Content-Type':'application/json',Origin:origin,'X-Nala-User':b.id,Cookie:`nala_session=${tokenB}; ${cookie.split(';')[0]}`};
    expect((await fetch(base+'/sharing/invitations/current',{headers})).status).toBe(200);
    expect((await db.sharedLedger.findUnique({where:{id}}))?.status).toBe('pending');
    expect((await fetch(base+'/sharing/invitations/accept',{method:'POST',headers})).status).toBe(200);
    const created=await call('/sharing/'+id+'/transactions','POST',{data:entry});expect(created.status).toBe(201);
    const item=await created.json();expect((await call(`/sharing/${id}/transactions/${item.id}`,'PATCH',{revision:0,data:entry},b,tokenB)).status).toBe(403);
    expect((await call('/sharing/'+id,'DELETE',undefined,b,tokenB)).status).toBe(200);
    expect((await call('/sharing/'+id+'/transactions?month=2026-12','GET',undefined,b,tokenB)).status).toBe(200);
    expect((await call('/sharing/'+id+'/transactions','POST',{data:entry})).status).toBe(403);
  });
  it('um novo cadastro com o mesmo e-mail não herda o compartilhamento antigo',async()=>{
    const {id,token}=await invite();await service.accept(b,token);await service.create(a,id,{data:entry});
    await db.user.delete({where:{id:b.id}});
    const replacement=await db.user.create({data:{email:b.email,name:'Nova conta',passwordHash:'unused'}});
    expect(await service.list(replacement)).toEqual([]);
    await expect(service.entries(replacement,id,{month:'2026-12'})).rejects.toThrow('não encontrado');
    await expect(service.create(replacement,id,{data:entry})).rejects.toThrow('não encontrado');
    await service.revoke(a,id);
  });
  it('pagina os registros sem misturar períodos e publica só o perfil dos participantes',async()=>{
    const {id,token}=await invite();await service.accept(b,token);
    await db.sharedTransaction.createMany({data:Array.from({length:22},(_,i)=>({ledgerId:id,creatorId:a.id,month:i===21?'2026-11':'2026-12',data:entry}))});
    const first=await service.entries(b,id,{month:'2026-12'}), second=await service.entries(b,id,{month:'2026-12',page:'2'});
    expect(first.items).toHaveLength(20);expect(second.items).toHaveLength(1);expect(first.total).toBe(21);
    expect(new Set([...first.items,...second.items].map(row=>row.id)).size).toBe(21);
    const visible=await service.list(b);expect(visible[0].members).toHaveLength(2);expect(visible[0].members[0].avatar).toBe('female-01');
    expect(JSON.stringify(visible)).not.toContain('passwordHash');expect(JSON.stringify(visible)).not.toContain('transactions');expect(JSON.stringify(visible)).not.toContain('tokenHash');
  });
  it('API de chave local exige sessão e não expõe credenciais',async()=>{
    const key='sk-'+'fixture'.repeat(6);
    expect((await fetch(base+'/ai/local-key')).status).toBe(401);
    const put=await call('/ai/local-key','PUT',{apiKey:key});expect(put.status).toBe(404);
    expect(await (await call('/ai/local-key')).json()).toEqual({enabled:true});
    expect(await (await call('/ai/local-key','GET',undefined,b,tokenB)).json()).toEqual({enabled:true});
    expect((await call('/ai/local-key','DELETE')).status).toBe(404);
  });
  it('consulta modelos com a chave da requisição, sem retenção e apenas no ambiente local autenticado', async () => {
    let requests = 0;
    const provider = createServer((req, res) => {
      requests++;
      expect(req.method).toBe('GET'); expect(req.url).toBe('/v1/models');
      expect(req.headers.authorization).toBe('Bearer catalog-fixture-key');
      expect(req.headers.cookie).toBeUndefined(); expect(req.headers['x-nala-user']).toBeUndefined();
      res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ data: [{ id: 'local-chat', name: 'Modelo local' }] }));
    });
    await new Promise<void>(resolve => provider.listen(0, '127.0.0.1', resolve));
    try {
      const original = await db.financeState.findUniqueOrThrow({ where: { userId: a.id } });
      const headers = { Origin: origin, 'X-Nala-User': a.id, Cookie: `nala_session=${tokenA}`, 'X-Nala-Local-AI-Provider': 'compatible', 'X-Nala-Local-AI-Key': 'catalog-fixture-key', 'X-Nala-Local-AI-URL': `http://127.0.0.1:${(provider.address() as AddressInfo).port}/v1` };
      const response = await fetch(base + '/ai/local-models', { headers });
      expect(response.status).toBe(200); expect(response.headers.get('Cache-Control')).toBe('no-store');
      expect(await response.json()).toEqual({ models: [{ id: 'local-chat', name: 'Modelo local' }] });
      expect(await db.financeState.findUniqueOrThrow({ where: { userId: a.id } })).toEqual(original);
      expect((await fetch(base + '/ai/local-models', { headers: { ...headers, Cookie: '' } })).status).toBe(401);
      expect((await fetch(base + '/ai/local-models', { headers: { ...headers, Origin: 'https://external.invalid' } })).status).toBe(404);
      expect((await call('/ai/local-models')).status).toBe(400);
      expect((await call('/ai/local-models', 'GET', undefined, b, tokenB)).status).toBe(400);
      expect(requests).toBe(1);
    } finally { await new Promise<void>(resolve => provider.close(() => resolve())); }
  });
  it('aplica provedor e modelo da aba no status sem persistir nem interferir em outra sessão', async () => {
    await call('/state'); // Complete the existing automatic profile/guardrail migration first.
    const original = await db.financeState.findUniqueOrThrow({ where: { userId: a.id } });
    const headers = { Origin: origin, 'X-Nala-User': a.id, Cookie: `nala_session=${tokenA}`, 'X-Nala-Local-AI-Provider': 'gemini', 'X-Nala-Local-AI-Model': 'gemini-fixture', 'X-Nala-Local-AI-Key': 'AIza-fixture-secret' };
    const status = await fetch(base + '/ai/status', { headers });
    expect(status.status).toBe(200);
    const view = await status.json(); expect(view).toMatchObject({ provider: 'Google Gemini', model: 'gemini-fixture', configured: true });
    expect(JSON.stringify(view)).not.toContain('AIza-fixture-secret');
    const models = await (await fetch(base + '/ai/models', { headers })).json();
    expect(models).toMatchObject({ localOverride: true, models: [{ id: 'gemini-fixture' }] });
    expect(await (await call('/ai/status', 'GET', undefined, b, tokenB)).json()).toMatchObject({ provider: 'OpenAI', configured: false });
    expect(await db.financeState.findUniqueOrThrow({ where: { userId: a.id } })).toEqual(original);
    expect((await fetch(base + '/ai/status', { headers: { ...headers, 'X-Nala-Local-AI-URL': 'https://wrong-destination.invalid' } })).status).toBe(400);
  });
  async function modulesInvite(modules: SharingModule[], owner=a, recipient=b) {
    const {id}=await service.invite(owner,{email:recipient.email,modules});
    const token=send.mock.calls.at(-1)![1] as string;
    return {id,token};
  }
  it('salvar entradas e saídas notifica ambos, sem repetir ao editar, e cancela e-mail após revogação', async () => {
    const { id, token } = await modulesInvite(['transactions']); await service.accept(b, token);
    const record = await (await call('/state')).json();
    record.data.transactions.push({ ...entry, id: 'notice-income', kind: 'income' }, { ...entry, id: 'notice-expense' });
    const saved = await call('/state', 'PUT', { ...record, action: 'Lançamentos criados', detail: 'Fixture' });
    expect(saved.status).toBe(200);
    const next = await saved.json();
    const notices = () => db.appNotification.findMany({ where: { eventKey: { startsWith: 'movement:' }, userId: { in: [a.id, b.id, c.id] } } });
    expect(await notices()).toHaveLength(4);
    expect((await notices()).every(row => row.emailStatus === 'pending')).toBe(true);
    next.data.transactions.find((row: { id: string }) => row.id === 'notice-income').amount += 1;
    expect((await call('/state', 'PUT', { ...next, action: 'Valor editado', detail: 'Fixture' })).status).toBe(200);
    expect(await notices()).toHaveLength(4);
    await service.revoke(b, id);
    const mail = vi.fn().mockResolvedValue(undefined);
    await new MovementEmailWorker(db, mail, () => ({ apiKey: 'fixture', from: 'noreply@nala.invalid', origin: 'https://nala.invalid' })).flush();
    expect(mail).toHaveBeenCalledTimes(2);
    expect(mail.mock.calls.every(args => args[0] === a.email)).toBe(true);
    expect((await notices()).filter(row => row.userId === b.id).every(row => row.emailStatus === 'cancelled')).toBe(true);
  });
  it('não envia detalhes a quem compartilha só relatórios e exige nova sessão aos 45 minutos', async () => {
    const { token } = await modulesInvite(['reports']); await service.accept(b, token);
    const record = await (await call('/state')).json();
    record.data.transactions.push({ ...entry, id: 'private-notice' });
    expect((await call('/state', 'PUT', { ...record, action: 'Despesa criada', detail: 'Fixture' })).status).toBe(200);
    expect(await db.appNotification.count({ where: { userId: b.id, eventKey: { startsWith: 'movement:' } } })).toBe(0);
    const me = await call('/auth/me'); expect(me.status).toBe(200);
    expect(Date.parse(me.headers.get('X-Nala-Session-Expires')!) - Date.now()).toBeLessThanOrEqual(45 * 60000);
    await db.session.updateMany({ where: { userId: a.id }, data: { createdAt: new Date(Date.now() - 45 * 60000) } });
    const expired = await call('/state'); expect(expired.status).toBe(401); expect(await expired.json()).toMatchObject({ code: 'SESSION_EXPIRED' });
  });
  it('salvar um rascunho de entrada pelo chat avisa ambos uma única vez', async () => {
    const { token } = await modulesInvite(['transactions']); await service.accept(b, token);
    const draft = { kind: 'transaction', fields: Object.entries({ kind: 'income', description: 'Receita pelo chat', amount: '10000', date: '2026-12-11', category: 'Outros', status: 'planned' }).map(([name, value]) => ({ name, value })) };
    const conversation = await db.conversation.create({ data: { userId: a.id } });
    const turn = await db.chatTurn.create({ data: { conversationId: conversation.id, requestId: 'fixture-notice', question: 'Entrada', month: '2026-12', status: 'complete', interaction: { draft, suggestions: [] } } });
    const path = `/ai/conversations/${conversation.id}/turns/${turn.id}/apply`;
    const first = await call(path, 'POST', draft); expect(first.status).toBe(200);
    expect((await call(path, 'POST', draft)).status).toBe(200);
    expect(await db.appNotification.count({ where: { eventKey: { startsWith: 'movement:' }, userId: { in: [a.id, b.id] } } })).toBe(2);
  });
  const content = async <M extends SharingModule>(user:typeof a,module:M) => service.moduleContent(user,module,{month:'2026-12'}) as Promise<SharedModuleData[M]>;
  it('compartilha módulos somente após aceite explícito e mostra autoria dos dois lados',async()=>{
    const {id,token}=await modulesInvite(['transactions']);
    expect((await content(a,'transactions')).movements).toEqual([]);
    expect(await service.preview(b,token)).toMatchObject({modules:['transactions']});
    expect(send.mock.calls.at(-1)![6]).toEqual(['transactions']);
    await service.accept(b,token);
    const left=await content(a,'transactions'),right=await content(b,'transactions');
    expect(left.movements).toHaveLength(1);expect(left.movements[0]).toMatchObject({author:{id:b.id,avatar:'female-01'},editable:false,data:{id:'personal',amount:entry.amount}});
    expect(right.movements[0].author.id).toBe(a.id);
    expect((await content(a,'goals')).goals).toEqual([]);expect((await content(a,'reports')).summary.expense).toBe(0);
    await service.revoke(b,id);expect((await content(a,'transactions')).movements).toEqual([]);expect((await content(b,'transactions')).movements).toEqual([]);
  });
  it('relatórios isolados retornam agregados sem conceder acesso a lançamentos, metas ou endpoints antigos',async()=>{
    const {id,token}=await modulesInvite(['reports']);await service.accept(b,token);
    const summary=await content(a,'reports');expect(summary.summary.expense).toBe(entry.amount);expect(summary.categories).toEqual([{name:'Alimentação',value:entry.amount}]);
    expect(JSON.stringify(summary)).not.toContain('Mercado');expect(JSON.stringify(summary)).not.toContain('personal');expect(JSON.stringify(summary)).not.toContain('passwordHash');
    expect((await content(a,'transactions')).movements).toEqual([]);expect((await content(a,'goals')).goals).toEqual([]);
    await expect(service.entries(a,id,{month:'2026-12'})).rejects.toThrow('não fazem parte');await expect(service.create(a,id,{data:entry})).rejects.toThrow('não fazem parte');
    const http=await call('/sharing/content/reports?month=2026-12');expect(http.status).toBe(200);expect((await http.json()).summary.expense).toBe(entry.amount);
  });
  it('metas não liberam dados de outros módulos e a revogação remove o acesso',async()=>{
    const {id,token}=await modulesInvite(['goals']);await service.accept(b,token);
    const goals=await content(a,'goals');expect(goals.goals.length).toBeGreaterThan(0);expect(goals.goals.every(g=>g.author.id===b.id)).toBe(true);
    expect(JSON.stringify(goals)).not.toContain('passwordHash');expect(JSON.stringify(goals)).not.toContain('Mercado');
    expect((await content(a,'transactions')).movements).toEqual([]);expect((await content(a,'reports')).summary.expense).toBe(0);
    await service.revoke(a,id);expect((await content(a,'goals')).goals).toEqual([]);
  });
  it('novos lançamentos e alterações aparecem sem cópias nem acesso transitivo',async()=>{
    const ab=await modulesInvite(['transactions','reports']);await service.accept(b,ab.token);
    const bc=await modulesInvite(['transactions'],b,c);await service.accept(c,bc.token);
    const before=await db.financeState.findUniqueOrThrow({where:{userId:b.id}});const stored=before.data as unknown as ReturnType<typeof createSeed>;
    await db.financeState.update({where:{userId:b.id},data:{data:{...stored,transactions:[{id:'personal',...entry,amount:9000},{id:'new',...entry,description:'Novo lançamento',amount:2000}]} as unknown as Prisma.InputJsonValue,revision:{increment:1}}});
    const combined=await content(a,'transactions');expect(combined.movements).toHaveLength(2);expect(combined.movements.every(row=>row.author.id===b.id)).toBe(true);
    expect((await content(a,'reports')).summary.expense).toBe(11000);
    expect((await content(c,'transactions')).movements.every(row=>row.author.id===b.id)).toBe(true);
    await db.financeState.update({where:{userId:b.id},data:{data:{...stored,transactions:[{id:'personal',...entry,status:'canceled'}]} as unknown as Prisma.InputJsonValue,revision:{increment:1}}});
    expect((await content(a,'transactions')).movements).toEqual([]);
    await service.revoke(a,ab.id);expect((await content(a,'reports')).summary.expense).toBe(0);
  });
  it('convites antigos preservam os registros selecionados sem liberar a conta inteira',async()=>{
    const {id,token}=await invite();await service.accept(b,token);await service.create(b,id,{data:{...entry,description:'Registro selecionado'}});
    const current=await content(a,'transactions');expect(current.movements).toHaveLength(1);expect(current.movements[0].data.description).toBe('Registro selecionado');
    expect(current.movements[0].ledgerId).toBe(id);expect((await content(a,'reports')).summary.expense).toBe(0);
  });
  it('recusa seleções vazias, desconhecidas e duplicadas sem enviar convites',async()=>{
    for(const modules of [[],['settings'],['transactions','transactions']])await expect(service.invite(a,{email:b.email,modules})).rejects.toThrow();
    expect(send).not.toHaveBeenCalled();
  });

});
