import "dotenv/config";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient(), ids = [];
const request = (path, method = "GET", body, cookie, origin = "http://localhost:5180") =>
  fetch(`http://127.0.0.1:3010/api${path}`, { method,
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
  console.log("Análise mensal: autenticação, origem, isolamento, mês, contexto autenticado, guardrail persistido e integração com movimentações aprovados.");
} finally {
  await db.user.deleteMany({ where: { id: { in: ids } } });
  await db.$disconnect();
}
