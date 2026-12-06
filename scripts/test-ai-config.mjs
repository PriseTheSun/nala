import { testFetch } from "./test-client.mjs";
import "dotenv/config";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { PrismaClient } from "@prisma/client";

// Isolated API process: no edits to the real .env and no provider calls.
const reservation = createServer();
await new Promise((resolve) => reservation.listen(0, "127.0.0.1", resolve));
const port = reservation.address().port;
await new Promise((resolve) => reservation.close(resolve));
const { NALA_TEST_OPERATOR_URL: _operator, ...apiEnvironment } = process.env;
const child = spawn(
  process.execPath,
  ["--import", "tsx/esm", "server/main.ts"],
  {
    detached: true,
    stdio: "ignore",
    env: {
      ...apiEnvironment,
      NODE_ENV: "production",
      TSX_TSCONFIG_PATH: "server/tsconfig.json",
      PORT: String(port),
      OPENAI_API_KEY: "",
    },
  },
);
const db = new PrismaClient();
let userId;
const base = `http://127.0.0.1:${port}/api`;
try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    if (child.exitCode !== null) throw new Error("A API isolada não iniciou.");
    ready = await testFetch(base + "/health")
      .then((r) => r.ok)
      .catch(() => false);
    if (ready) break;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  assert(ready, "A API isolada não ficou disponível.");
  const headers = {
    "Content-Type": "application/json",
    Origin: "http://localhost:5180",
  };
  const signup = await testFetch(base + "/auth/register", {
    method: "POST",
    headers,
    body: JSON.stringify({
      name: "Teste sem chave",
      email: `qa-config-${Date.now()}@financefy.invalid`,
      password: "Temporary-Financefy-Config-2026",
    }),
  });
  assert.equal(signup.status, 201);
  userId = (await signup.json()).id;
  headers.Cookie = signup.headers.get("set-cookie").split(";")[0];
  const status = await (await testFetch(base + "/ai/status", { headers })).json();
  assert.equal(status.configured, false);
  assert.equal(status.connected, false);
  const response = await testFetch(base + "/ai/chat", {
    method: "POST",
    headers,
    body: JSON.stringify({ message: "Olá", month: "2026-11" }),
  });
  assert.equal(response.status, 503);
  const result = await response.json();
  assert.match(result.message, /não está configurada/);
  assert.equal(result.answer, undefined);
  assert.equal(result.mode, undefined);
  console.log(
    "Sem chave: API retorna erro explícito, sem resposta fixa. Configuração real preservada.",
  );
} finally {
  try {
    process.kill(-child.pid, "SIGTERM");
  } catch {
    /* Already exited. */
  }
  if (userId) await db.user.deleteMany({ where: { id: userId } });
  await db.$disconnect();
}
