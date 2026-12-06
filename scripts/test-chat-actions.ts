import { testFetch } from "./test-client.mjs";
import "dotenv/config";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { PrismaClient, Prisma } from "@prisma/client";
import { beginTurn } from "../server/chat";
import type { ChatDraft } from "../src/lib/chat-actions";

const db = new PrismaClient();
const users: string[] = [];
async function request(
  path: string,
  method = "GET",
  cookie = "",
  body?: unknown,
) {
  return testFetch(`http://127.0.0.1:3010/api${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Origin: "http://localhost:5180",
      ...(cookie ? { Cookie: cookie } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}
async function signup() {
  const res = await request("/auth/register", "POST", "", {
    name: "QA Chat ativo",
    email: `qa-active-${randomUUID()}@nala.invalid`,
    password: randomUUID(),
  });
  assert.equal(res.status, 201);
  const user = await res.json();
  users.push(user.id);
  return { ...user, cookie: res.headers.get("set-cookie")!.split(";")[0] };
}
const draft: ChatDraft = {
  kind: "transaction",
  fields: Object.entries({
    description: "Despesa pelo chat",
    kind: "expense",
    amount: "12345",
    category: "Impostos",
    date: "2026-12-01",
    status: "planned",
  }).map(([name, value]) => ({ name, value })),
};
try {
  const a = await signup(),
    b = await signup();
  const conversation = await (
    await request("/ai/conversations", "POST", a.cookie)
  ).json();
  const turn = await db.chatTurn.create({
    data: {
      conversationId: conversation.id,
      requestId: randomUUID(),
      question: "Criar despesa",
      answer: "Revise",
      month: "2026-12",
      status: "complete",
      interaction: {
        draft,
        suggestions: [],
      } as unknown as Prisma.InputJsonValue,
    },
  });
  const path = `/ai/conversations/${conversation.id}/turns/${turn.id}/apply`;
  assert.equal((await request(path, "POST", "", draft)).status, 401);
  assert.equal((await request(path, "POST", b.cookie, draft)).status, 404);
  assert.equal(
    (await request(path, "POST", a.cookie, { ...draft, kind: "goal" })).status,
    400,
  );
  assert.equal(
    (
      await request(path, "POST", a.cookie, {
        ...draft,
        fields: draft.fields.slice(0, 1),
      })
    ).status,
    400,
  );
  const before = await (await request("/state", "GET", a.cookie)).json();
  const saved = await Promise.all([
    request(path, "POST", a.cookie, draft),
    request(path, "POST", a.cookie, draft),
  ]);
  for (const response of saved)
    if (!response.ok) console.error(await response.clone().json());
  assert.deepEqual(
    saved.map((s) => s.status),
    [200, 200],
  );
  const [first, second] = await Promise.all(saved.map((s) => s.json()));
  assert.equal(
    first.turn.interaction.applied.recordId,
    second.turn.interaction.applied.recordId,
  );
  const after = await (await request("/state", "GET", a.cookie)).json();
  assert.equal(after.data.transactions.length, before.data.transactions.length + 1);
  assert.equal(after.revision, before.revision + 1);
  assert.equal(after.data.transactions.at(-1).amount, 12345);
  assert.equal(
    after.data.audit.filter(
      (a: { action: string }) => a.action === "Novo lançamento pelo chat",
    ).length,
    1,
  );
  assert.equal(
    (
      await request("/state", "PUT", a.cookie, {
        ...before,
        action: "Conflito",
        detail: "Teste",
      })
    ).status,
    409,
  );

  const old = await db.chatTurn.create({
    data: {
      conversationId: conversation.id,
      requestId: randomUUID(),
      question: "Outra despesa",
      answer: "Revise",
      month: "2026-12",
      status: "complete",
      interaction: {
        draft,
        suggestions: [],
      } as unknown as Prisma.InputJsonValue,
    },
  });
  const retryInput = {
    conversationId: conversation.id,
    requestId: randomUUID(),
    message: "Mudei de ideia",
    month: "2026-12",
  };
  const edited = { turnId: old.id, draft };
  const pending = await beginTurn(
    db,
    a.id,
    { ...retryInput, editingDraft: edited },
    "",
  );
  assert.equal(
    (
      await request(
        `/ai/conversations/${conversation.id}/turns/${old.id}/apply`,
        "POST",
        a.cookie,
        draft,
      )
    ).status,
    409,
  );
  // A receipt is still idempotent after the conversation advances.
  assert.equal((await request(path, "POST", a.cookie, draft)).status, 200);
  await db.chatTurn.update({
    where: { id: pending.id },
    data: { status: "failed" },
  });
  const retried = await beginTurn(db, a.id, retryInput, "");
  assert.deepEqual(retried.interaction, { editingDraft: edited });
  assert.equal(
    (await (await request("/state", "GET", b.cookie)).json()).data.transactions
      .length,
    0,
  );
  console.log(
    "Chat ativo: autenticação, isolamento, campos obrigatórios, criação, auditoria, idempotência concorrente, revisão e rascunho substituído aprovados.",
  );
} finally {
  await db.user.deleteMany({ where: { id: { in: users } } });
  await db.$disconnect();
}
