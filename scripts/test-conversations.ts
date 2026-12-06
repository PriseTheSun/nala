import { testFetch } from "./test-client.mjs";
import "dotenv/config";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { beginTurn } from "../server/chat";
const db = new PrismaClient();
const base = "http://127.0.0.1:3010/api";
const users: string[] = [];
async function request(
  path: string,
  method = "GET",
  cookie = "",
  body?: unknown,
) {
  return testFetch(base + path, {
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
  const response = await request("/auth/register", "POST", "", {
    name: "QA Conversas",
    email: `qa-conversations-${randomUUID()}@nala.invalid`,
    password: randomUUID(),
  });
  assert.equal(response.status, 201);
  const user = await response.json();
  users.push(user.id);
  return { ...user, cookie: response.headers.get("set-cookie")!.split(";")[0] };
}
try {
  const a = await signup(),
    b = await signup();
  const created = await request("/ai/conversations", "POST", a.cookie);
  assert.equal(created.status, 201);
  const first = await created.json();
  const second = await (
    await request("/ai/conversations", "POST", a.cookie)
  ).json();
  const path = `/ai/conversations/${first.id}`;
  assert.equal(
    (await request(path, "PATCH", "", { title: "Título" })).status,
    401,
  );
  assert.equal(
    (await request(path, "PATCH", b.cookie, { title: "Não permitido" })).status,
    404,
  );
  assert.equal((await request(path, "DELETE", b.cookie)).status, 404);
  for (const body of [
    { title: " " },
    { title: "x".repeat(101) },
    { favorite: "yes" },
    {},
    { title: "válido", userId: b.id },
  ])
    assert.equal((await request(path, "PATCH", a.cookie, body)).status, 400);
  assert.equal(
    (
      await request(path, "PATCH", a.cookie, {
        title: "  Minha reserva  ",
        favorite: true,
      })
    ).status,
    200,
  );
  const listed = await (
    await request("/ai/conversations", "GET", a.cookie)
  ).json();
  assert.equal(listed[0].id, first.id);
  assert.equal(listed[0].title, "Minha reserva");
  assert.equal(listed[0].favorite, true);
  const turn = await beginTurn(
    db,
    a.id,
    {
      conversationId: first.id,
      requestId: randomUUID(),
      message: "Texto de teste",
      month: "2026-11",
    },
    "",
  );
  assert.equal(
    (await db.conversation.findUniqueOrThrow({ where: { id: first.id } }))
      .title,
    "Minha reserva",
  );
  assert.equal((await request(path, "DELETE", a.cookie)).status, 409);
  await db.chatTurn.update({
    where: { id: turn.id },
    data: { status: "complete", answer: "Resposta sintética." },
  });
  assert.equal(
    (await request(path, "PATCH", a.cookie, { favorite: false })).status,
    200,
  );
  assert.equal(
    (await (await request(path, "GET", a.cookie)).json()).favorite,
    false,
  );
  assert.equal((await request(path, "DELETE", a.cookie)).status, 200);
  assert.equal((await request(path, "GET", a.cookie)).status, 404);
  assert.equal(
    await db.chatTurn.count({ where: { conversationId: first.id } }),
    0,
  );
  assert.equal(
    (await request(`/ai/conversations/${second.id}`, "GET", a.cookie)).status,
    200,
  );
  console.log(
    "Renomeação, favoritos, exclusão, validação, isolamento e proteção de resposta em andamento aprovados. Sem chamadas à IA.",
  );
} finally {
  await db.user.deleteMany({ where: { id: { in: users } } });
  await db.$disconnect();
}
