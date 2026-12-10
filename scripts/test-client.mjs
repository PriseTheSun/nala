import { createHash, randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const identities = new Map();

// Test fixtures never enable a runtime bypass or send real email. These scripts
// must target an explicitly selected, disposable loopback database ending _test.
async function registrationFixture(email) {
  const database = new URL(process.env.DATABASE_URL || "");
  if (process.env.NALA_REGISTRATION_TESTS !== "1" || database.hostname !== "127.0.0.1" || !database.pathname.endsWith("_test"))
    throw new Error("Execute os testes de API em um banco descartável _test com NALA_REGISTRATION_TESTS=1.");
  const token = randomBytes(32).toString("hex");
  const db = new PrismaClient();
  try {
    await db.registrationGrant.create({ data: {
      email: String(email).trim().toLowerCase(), tokenHash: createHash("sha256").update(token).digest("hex"),
      verifiedAt: new Date(), expiresAt: new Date(Date.now() + 60000),
    } });
  } finally { await db.$disconnect(); }
  return `nala_registration=${token}`;
}

export async function testFetch(url, options = {}) {
  const path = new URL(url).pathname;
  const headers = new Headers(options.headers);
  if (path === "/api/auth/register" && options.body && !headers.has("Cookie")) {
    if (new URL(url).hostname !== "127.0.0.1") throw new Error("Use somente a API isolada em loopback.");
    headers.set("Cookie", await registrationFixture(JSON.parse(options.body).email));
  }
  const cookie = headers.get("Cookie");
  if (identities.has(cookie) && !headers.has("X-Nala-User")) headers.set("X-Nala-User", identities.get(cookie));
  const response = await fetch(url, { ...options, headers });
  if (response.ok && ["/api/auth/register", "/api/auth/login", "/api/auth/password"].includes(path)) {
    const updated = response.headers.getSetCookie().find(value => value.startsWith("nala_session="))?.split(";")[0];
    const owner = path.endsWith("/password") ? identities.get(cookie) : (await response.clone().json()).id;
    if (updated && owner) identities.set(updated, owner);
  }
  return response;
}
