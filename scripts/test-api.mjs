import { testFetch } from "./test-client.mjs";
import "dotenv/config";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient(),
  base = "http://127.0.0.1:3010/api",
  ids = [];
const request = (
  path,
  { method = "GET", body, cookie, origin = "http://localhost:5180" } = {},
) =>
  testFetch(base + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      Origin: origin,
      ...(cookie ? { Cookie: cookie } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
try {
  assert.equal((await request("/state")).status, 401);
  const signup = async (name) => {
    const res = await request("/auth/register", {
      method: "POST",
      body: {
        name,
        email: `qa-${name}-${Date.now()}@financefy.invalid`,
        password: "Financefy-QA-Temporary-2026",
        demo: true,
      },
    });
    assert.equal(res.status, 201, "Cadastro deve funcionar após confirmar o e-mail.");
    const user = await res.json();
    ids.push(user.id);
    assert.match(res.headers.get("set-cookie"), /HttpOnly/i);
    return { ...user, cookie: res.headers.get("set-cookie").split(";")[0] };
  };
  const a = await signup("primeiro"),
    b = await signup("segundo");
  let record = await (await request("/state", { cookie: a.cookie })).json();
  // Contract regressions: the owner in a tab is a precondition, distinct from the shared cookie.
  for (const method of ["GET", "PUT"]) {
    const stale = await testFetch(base + "/state", { method,
      headers: { Cookie: b.cookie, "X-Nala-User": a.id, Origin: "http://localhost:5180", "Content-Type": "application/json" },
      ...(method === "PUT" ? { body: JSON.stringify({ ...record, action: "Revisão de teste", detail: "" }) } : {}),
    });
    assert.equal(stale.status, 412);
  }
  for (const email of [a.email, ` ${a.email.toUpperCase()} `]) {
    const response = await request("/auth/register", { method: "POST", body: {
      name: "QA Cadastro", email, password: "temporary-registration-test",
    }});
    assert.equal(response.status, 409);
    assert.equal(response.headers.get("set-cookie"), null);
    assert.equal((await response.json()).message, "Este e-mail já está cadastrado. Entre na sua conta.");
  }
  const registrationEmail = `qa-registration-${randomUUID()}@nala.invalid`;
  const registration = { name: "QA Cadastro", email: registrationEmail, password: "temporary-registration-test" };
  for (const invalid of [{ name: "" }, { email: "invalido" }, { password: "curta" }]) {
    const response = await request("/auth/register", { method: "POST", body: { ...registration, ...invalid } });
    assert.equal(response.status, 400);
    assert.equal(response.headers.get("set-cookie"), null);
  }
  const registrations = await Promise.all([registration, { ...registration, email: ` ${registrationEmail.toUpperCase()} ` }]
    .map(body => request("/auth/register", { method: "POST", body })));
  for (const response of registrations) {
    if (response.ok) ids.push((await response.json()).id);
    else assert.equal(response.headers.get("set-cookie"), null);
  }
  // A proof issued before the winner commits is revoked; a later proof reaches
  // the unique-email check instead. Both paths must prevent a second account.
  assert.equal(registrations.filter(response => response.status === 201).length, 1);
  assert(registrations.every(response => [201, 400, 409].includes(response.status)));
  const registered = await db.user.findUnique({
    where: { email: registrationEmail }, include: { finance: true, sessions: true, audit: true },
  });
  assert.equal(registered.name, registration.name);
  assert(registered.finance);
  assert.equal(registered.sessions.length, 1);
  assert.equal(registered.audit.length, 1);
  console.log("Cadastro com e-mail confirmado: criação de conta e sessão, validação de campos e e-mail duplicado verificados.");
  for (const field of [
    "accounts",
    "cards",
    "transactions",
    "recurrences",
    "budgets",
    "goals",
    "investments",
  ])
    assert.deepEqual(
      record.data[field],
      [],
      `Cadastro deve iniciar sem ${field}, mesmo se um cliente antigo enviar demo=true.`,
    );
  assert.equal(record.data.profile.demo, false);
  const changed = structuredClone(record.data);
  changed.accounts = [
    {
      id: "qa-account",
      name: "Conta de teste",
      institution: "Teste",
      type: "Conta corrente",
      openingBalance: 0,
      color: "#205d48",
    },
  ];
  changed.transactions = [
    {
      id: "qa-income",
      description: "Receita fictícia de teste",
      kind: "income",
      amount: 100000,
      category: "Salário",
      date: "2026-11-05",
      accountId: "qa-account",
      status: "paid",
    },
  ];
  changed.profile.name = "Isolamento verificado";
  changed.audit = [
    {
      id: "forjado",
      date: new Date().toISOString(),
      action: "Forjado",
      detail: "Tentativa de substituir auditoria",
    },
  ];
  let result = await request("/state", {
    method: "PUT",
    cookie: a.cookie,
    body: {
      revision: record.revision,
      data: changed,
      action: "Teste de isolamento",
      detail: "Alteração apenas da conta A.",
    },
  });
  assert.equal(result.status, 200);
  const saved = await result.json();
  assert.equal(saved.data.profile.name, "Isolamento verificado");
  assert(!saved.data.audit.some((a) => a.id === "forjado"));
  const other = await (await request("/state", { cookie: b.cookie })).json();
  assert.equal(other.data.profile.name, "segundo");
  assert.equal(
    (
      await request("/state", {
        method: "PUT",
        cookie: a.cookie,
        body: {
          revision: record.revision,
          data: changed,
          action: "Conflito",
          detail: "",
        },
      })
    ).status,
    409,
  );
  changed.transactions[0].amount = -1;
  assert.equal(
    (
      await request("/state", {
        method: "PUT",
        cookie: a.cookie,
        body: {
          revision: saved.revision,
          data: changed,
          action: "Inválido",
          detail: "",
        },
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await request("/auth/logout", {
        method: "POST",
        cookie: a.cookie,
        origin: "https://untrusted.example",
      })
    ).status,
    403,
  );
  const month = saved.data.transactions[0].date.slice(0, 7);
  const summary = await (
    await request(`/finance/summary?month=${month}`, { cookie: a.cookie })
  ).json();
  assert.equal(typeof summary.balance, "number");
  assert(summary.projection.length === 12);
  const aiStatus = await (
    await request("/ai/status", { cookie: a.cookie })
  ).json();
  assert(!JSON.stringify(aiStatus).includes("sk-"));
  const created = await request("/ai/conversations", {
    method: "POST",
    cookie: a.cookie,
  });
  assert.equal(created.status, 201);
  const conversation = await created.json();
  const conversationPath = "/ai/conversations/" + conversation.id;
  assert.equal((await request(conversationPath)).status, 401);
  assert.equal(
    (await request(conversationPath, { cookie: b.cookie })).status,
    404,
  );
  assert.deepEqual(
    await (await request("/ai/conversations", { cookie: b.cookie })).json(),
    [],
  );
  const requestId = randomUUID();
  const body = {
    month,
    conversationId: conversation.id,
    requestId,
    message:
      "Minha meta fictícia chama-se Jardim Aurora. Guarde esse nome para esta conversa e confirme em uma frase.",
  };
  if (aiStatus.configured) {
    assert.equal(
      (await request("/ai/chat", { method: "POST", cookie: b.cookie, body }))
        .status,
      404,
    );
    // A pending response locks this conversation, not the entire user account.
    const pending = await db.chatTurn.create({
      data: {
        conversationId: conversation.id,
        requestId: randomUUID(),
        question: "Teste concorrente",
        month,
      },
    });
    assert.equal(
      (await request("/ai/chat", { method: "POST", cookie: a.cookie, body }))
        .status,
      409,
    );
    await db.chatTurn.delete({ where: { id: pending.id } });
  }
  if (
    aiStatus.configured &&
    (process.env.FINANCEFY_TEST_LIVE_AI === "1" ||
      process.env.NALA_TEST_LIVE_AI === "1")
  ) {
    const chat = await request("/ai/chat", {
      method: "POST",
      cookie: a.cookie,
      body,
    });
    assert.equal(chat.status, 200);
    const first = await chat.json();
    assert.equal(first.mode, "live");
    assert(!first.answer.includes("sk-"));
    const duplicate = await (
      await request("/ai/chat", { method: "POST", cookie: a.cookie, body })
    ).json();
    assert.equal(duplicate.turn.id, first.turn.id);
    assert.equal(duplicate.answer, first.answer);
    // Start a new HTTP request with only a follow-up: context comes from PostgreSQL.
    const followup = await request("/ai/chat", {
      method: "POST",
      cookie: a.cookie,
      body: {
        ...body,
        requestId: randomUUID(),
        message:
          "Qual é o nome da meta que acabei de mencionar? Responda apenas o nome.",
      },
    });
    assert.equal(followup.status, 200);
    const answer = await followup.json();
    assert.match(answer.answer, /Jardim Aurora/i);
    const restored = await (
      await request(conversationPath, { cookie: a.cookie })
    ).json();
    assert.equal(restored.turns.length, 2);
    assert(restored.turns.every((t) => t.status === "complete"));
    assert.equal(restored.turns[0].answer, first.answer);
    const verified = await (
      await request("/ai/status", { cookie: a.cookie })
    ).json();
    assert.equal(verified.connected, true);
    console.log(
      "IA real: contexto entre mensagens, persistência, resposta sem credencial e reenvio sem duplicação verificados.",
    );
  } else if (!aiStatus.configured) {
    const result = await request("/ai/chat", {
      method: "POST",
      cookie: a.cookie,
      body,
    });
    assert.equal(result.status, 503);
    assert.match((await result.json()).message, /não está configurada/);
    console.log("IA sem chave: erro explícito, sem resposta demonstrativa.");
  } else {
    console.log(
      "Consulta paga omitida; use FINANCEFY_TEST_LIVE_AI=1 para testar contexto com dados fictícios.",
    );
  }
  const stale = await db.chatTurn.create({
    data: {
      conversationId: conversation.id,
      requestId: randomUUID(),
      question: "Resposta interrompida",
      month,
      updatedAt: new Date(Date.now() - 120000),
    },
  });
  const interrupted = await (
    await request(conversationPath, { cookie: a.cookie })
  ).json();
  assert.equal(
    interrupted.turns.find((t) => t.id === stale.id).status,
    "failed",
  );
  console.log(
    "Conversas: autenticação, isolamento e recuperação após interrupção verificados.",
  );
  assert.equal(
    (
      await request("/auth/login", {
        method: "POST",
        body: { email: a.email, password: "senha-incorreta-2026" },
      })
    ).status,
    401,
  );
  assert.equal(
    (await request("/auth/logout", { method: "POST", cookie: a.cookie }))
      .status,
    200,
  );
  assert.equal((await request("/state", { cookie: a.cookie })).status, 401);
  const login = await request("/auth/login", {
    method: "POST",
    body: { email: a.email, password: "Financefy-QA-Temporary-2026" },
  });
  assert.equal(login.status, 200);
  const cookie = login.headers.get("set-cookie").split(";")[0];
  const rotate = () => request("/auth/password", { method: "POST", cookie,
    body: { current: "Financefy-QA-Temporary-2026", password: "Financefy-QA-Rotated-2026" } });
  const [firstRotation, secondRotation, simultaneousLogin] = await Promise.all([
    rotate(), rotate(), request("/auth/login", {
      method: "POST", body: { email: a.email, password: "Financefy-QA-Temporary-2026" },
    }),
  ]);
  const rotations = [firstRotation, secondRotation];
  assert.deepEqual(rotations.map(r => r.status).sort(), [200, 401]);
  assert([200, 401].includes(simultaneousLogin.status));
  if (simultaneousLogin.ok) {
    const oldLoginCookie = simultaneousLogin.headers.get("set-cookie").split(";")[0];
    assert.equal((await request("/state", { cookie: oldLoginCookie })).status, 401);
  }
  const currentCookie = rotations.find(r => r.ok).headers.get("set-cookie").split(";")[0];
  assert.equal((await request("/state", { cookie: currentCookie })).status, 200);
  assert.equal((await request("/state", { cookie })).status, 401);
  console.log(
    "API: autenticação, sessão, isolamento entre usuários, persistência, conflito de versão, validação, auditoria, origem, resumo financeiro e troca de senha verificados.",
  );
} finally {
  await db.user.deleteMany({ where: { id: { in: ids } } });
  if (process.env.NALA_REGISTRATION_TESTS === "1" && new URL(process.env.DATABASE_URL).pathname.endsWith("_test"))
    await db.registrationGrant.deleteMany({ where: { email: { endsWith: ".invalid" } } });
  await db.$disconnect();
}
