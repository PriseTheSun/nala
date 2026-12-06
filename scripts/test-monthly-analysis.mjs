import { testFetch } from "./test-client.mjs";
import "dotenv/config";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { generateAndSaveAnalysis } from "../server/monthly-analysis-history.ts";
const db = new PrismaClient(), ids = [];
const request = (path, method = "GET", body, cookie, origin = "http://localhost:5180") =>
  testFetch(`http://127.0.0.1:3010/api${path}`, { method,
    headers: { "Content-Type": "application/json", Origin: origin, ...(cookie ? { Cookie: cookie } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
async function signup() {
  const response = await request("/auth/register", "POST", {
    name: "QA análise mensal", email: `qa-monthly-${randomUUID()}@nala.invalid`, password: randomUUID(),
  });
  assert.equal(response.status, 201);
  ids.push((await response.json()).id);
  return response.headers.get("set-cookie").split(";")[0];
}
try {
  const a = await signup(), b = await signup();
  const payload = { month: "2026-12" };
  assert.equal((await request("/ai/monthly-analysis", "POST", payload)).status, 401);
  assert.equal((await request("/ai/monthly-analysis", "POST", payload, a, "https://other.invalid")).status, 403);
  assert.equal((await request("/ai/monthly-analysis", "POST", { month: "2026-13" }, a)).status, 400);
  assert.equal((await request("/ai/monthly-analysis", "POST", { ...payload, financialData: { income: 999999 } }, a)).status, 400);
  const initial = await (await request("/state", "GET", undefined, a)).json();
  const guardrail = initial.data.guardrails.find((g) => g.id === "monthly-movements-analysis");
  assert.ok(guardrail);
  initial.data.transactions = [{ id: randomUUID(), description: "Sem conta bancária", kind: "expense",
    amount: 3333, category: "Impostos", date: "2026-12-01", status: "planned" }];
  initial.data.goals = [{ id: randomUUID(), name: "Meta de teste", target: 100000, saved: 10000,
    deadline: "2027-06-01", icon: "target", color: "#205d48", contributions: [] }];
  const saved = await request("/state", "PUT", { ...initial, action: "Teste", detail: "Movimentação sem conta" }, a);
  assert.equal(saved.status, 200);
  const state = await saved.json();
  assert.equal(state.data.accounts.length, 0);
  const summary = await (await request("/finance/summary?month=2026-12", "GET", undefined, a)).json();
  assert.equal(summary.projection[0].expense, 3333);
  assert.equal(summary.projection[0].balance, -3333);
  // B must not analyze or observe A's records. Empty requests never call the provider.
  const empty = await request("/ai/monthly-analysis", "POST", payload, b);
  assert.equal(empty.status, 400);
  assert.match((await empty.json()).message, /Cadastre/);
  state.data.guardrails = state.data.guardrails.filter((g) => g.id !== guardrail.id);
  assert.equal((await request("/state", "PUT", { ...state, action: "Teste", detail: "Excluir instrução" }, a)).status, 200);
  const after = await (await request("/state", "GET", undefined, a)).json();
  assert.equal(after.data.guardrails.some((g) => g.id === guardrail.id), false);
  const historyPath = "/ai/monthly-analysis/2026-12";
  assert.equal((await request(historyPath)).status, 401);
  assert.equal((await request("/ai/monthly-analysis/2026-13", "GET", undefined, a)).status, 400);
  const fakeProvider = async () => new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({
    summary: "Análise persistida de teste", observations: ["Valores do mês"], nextSteps: ["Conferir os lançamentos"], goalIds: [initial.data.goals[0].id],
  }) } }] }), { status: 200 });
  const requestId = randomUUID();
  const first = await generateAndSaveAnalysis(db, ids[0], after.data, "2026-12", requestId, "test-key", fakeProvider);
  await db.$disconnect(); await db.$connect();
  const read = async (cookie = a, path = historyPath) => {
    const response = await request(path, "GET", undefined, cookie);
    assert.equal(response.status, 200);
    return response.json();
  };
  let history = await read();
  assert.equal(history.items[0].id, first.id);
  assert.equal(history.items[0].summary, "Análise persistida de teste");
  assert.equal(history.items[0].goalPlan.scenarios[0].saved, 10000);
  assert.equal(history.items[0].goalPlan.scenarios[0].possibleContribution, 0);
  assert.equal(history.items[0].goalPlan.planning.forecastAmount, 0);
  assert.equal(history.items[0].goalPlan.planning.sharePercent, 10);
  assert.equal(history.items[0].outdated, false);
  assert.deepEqual((await read(b)).items, []);
  assert.deepEqual((await read(a, "/ai/monthly-analysis/2027-01")).items, []);
  assert.equal((await request(`${historyPath}?cursor=${first.id}`, "GET", undefined, b)).status, 404);
  const retry = await request("/ai/monthly-analysis", "POST", { ...payload, requestId }, a);
  assert.equal(retry.status, 200);
  assert.equal((await retry.json()).id, first.id);
  assert.equal(await db.monthlyAnalysis.count({ where: { userId: ids[0] } }), 1);
  after.data.transactions[0].amount = 5555;
  after.data.goals[0].saved = 20000;
  const edited = await request("/state", "PUT", { ...after, action: "Teste", detail: "Alterar dados após análise" }, a);
  assert.equal(edited.status, 200);
  const changed = await edited.json();
  history = await read();
  assert.equal(history.items[0].outdated, true);
  assert.equal(history.items[0].summary, "Análise persistida de teste");
  assert.equal(history.items[0].goalPlan.scenarios[0].saved, 10000);
  const second = await generateAndSaveAnalysis(db, ids[0], changed.data, "2026-12", randomUUID(), "test-key", fakeProvider);
  history = await read();
  assert.equal(history.items.length, 2);
  assert.equal(history.items[0].id, second.id);
  assert.equal(history.items[0].outdated, false);
  assert.equal(history.items[0].goalPlan.scenarios[0].saved, 20000);
  assert.equal(history.items[1].id, first.id);
  await assert.rejects(generateAndSaveAnalysis(db, ids[0], changed.data, "2026-12", randomUUID(), "test-key",
    async () => { throw new Error("Falha simulada"); }));
  assert.equal(await db.monthlyAnalysis.count({ where: { userId: ids[0] } }), 2);
  await db.monthlyAnalysis.createMany({ data: Array.from({ length: 20 }, () => ({
    ...second, id: randomUUID(), requestId: randomUUID(), generatedAt: new Date(),
  })) });
  const page1 = await read();
  assert.equal(page1.items.length, 20);
  assert.ok(page1.nextCursor);
  const page2 = await read(a, `${historyPath}?cursor=${page1.nextCursor}`);
  assert.equal(page2.items.length, 2);
  assert.equal(page2.nextCursor, null);
  assert.equal(new Set([...page1.items, ...page2.items].map((entry) => entry.id)).size, 22);
  for (let i = 0; i < 12; i++) await read(); // Reading archives must not consume the AI generation quota.
  console.log("Análise mensal: gravação automática, histórico, paginação, consulta após reconexão, idempotência, preservação após falha, aviso de dados alterados e isolamento aprovados.");
} finally {
  await db.user.deleteMany({ where: { id: { in: ids } } });
  await db.$disconnect();
}
