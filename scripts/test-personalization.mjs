import { testFetch } from "./test-client.mjs";
import 'dotenv/config';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
const db = new PrismaClient();
const base = 'http://127.0.0.1:3010/api';
let userId;
let cookie;
async function request(path, method = 'GET', body) {
  return testFetch(base + path, { method, headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5180', ...(cookie ? { Cookie: cookie } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
}
try {
  assert.equal((await request('/ai/models')).status, 401);
  const registration = await request('/auth/register', 'POST', { name: 'Érika Teste', email: `qa-personalization-${randomUUID()}@nala.invalid`, password: randomUUID() });
  assert.equal(registration.status, 201);
  userId = (await registration.json()).id;
  cookie = registration.headers.get('set-cookie').split(';')[0];
  let record = await (await request('/state')).json();
  assert.match(record.data.profile.avatar, /^female-/);
  assert.equal((await (await request('/state')).json()).data.profile.avatar, record.data.profile.avatar);
  async function save(mutator) {
    const next = structuredClone(record.data);
    mutator(next);
    const result = await request('/state', 'PUT', { data: next, revision: record.revision, action: 'Teste de preferências', detail: 'Somente dados fictícios.' });
    assert.equal(result.status, 200);
    record = await result.json();
  }
  await save((data) => {
    data.profile.avatar = 'female-10';
    data.ai.model = 'gpt-5.4-mini';
    data.prompts = [{ id: 'qa-prompt', name: 'Formato', description: '', active: true, versions: [{ version: 1, content: 'Comece cada resposta com a palavra AURORA.', createdAt: new Date().toISOString() }] }];
    data.guardrails = [{ id: 'qa-rule', name: 'Finalização', content: 'Termine cada resposta com a palavra JARDIM.' }];
  });
  assert.equal((await (await request('/ai/status')).json()).model, 'gpt-5.4-mini');
  assert.equal(record.data.profile.avatar, 'female-10');
  const invalid = structuredClone(record.data);
  invalid.ai.model = 'arbitrary-model';
  assert.equal((await request('/state', 'PUT', { data: invalid, revision: record.revision, action: 'Teste', detail: '' })).status, 400);
  if (process.env.NALA_TEST_LIVE_AI === '1') {
    const catalog = await request('/ai/models');
    assert.equal(catalog.status, 200);
    assert((await catalog.json()).models.some((model) => model.id === 'gpt-5.4-mini'));
    const conversation = await (await request('/ai/conversations', 'POST')).json();
    const chatBody = { conversationId: conversation.id, requestId: randomUUID(), month: '2026-11', message: 'Diga olá em uma frase seguindo os textos atuais da minha biblioteca.' };
    const first = await request('/ai/chat', 'POST', chatBody);
    assert.equal(first.status, 200);
    const answer = (await first.json()).answer;
    assert.match(answer, /AURORA/i); assert.match(answer, /JARDIM/i);
    await save((data) => {
      data.prompts[0].versions.push({ version: 2, content: 'Comece cada resposta com a palavra CEDRO. Não use mais a palavra de abertura anterior.', createdAt: new Date().toISOString() });
      data.guardrails[0].content = 'Termine cada resposta com a palavra LAGOA. Não use mais a palavra de fechamento anterior.';
    });
    const second = await request('/ai/chat', 'POST', { ...chatBody, requestId: randomUUID() });
    assert.equal(second.status, 200);
    const updated = (await second.json()).answer;
    assert.match(updated, /CEDRO/i); assert.match(updated, /LAGOA/i);
    console.log('IA real: modelo selecionado e textos atualizados aplicados na mesma conversa.');
  }
  await save((data) => { data.prompts = []; data.guardrails = []; });
  const empty = await (await request('/state')).json();
  assert.deepEqual(empty.data.prompts, []); assert.deepEqual(empty.data.guardrails, []);
  console.log('Perfil, avatar persistente, modelo e CRUD de instruções verificados.');
} finally {
  if (userId) await db.user.deleteMany({ where: { id: userId } });
  await db.$disconnect();
}
