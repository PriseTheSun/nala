import { createHash, randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

const identities = new Map();

// Test accounts require the same operator-issued, email-bound invitation as the UI.
export async function testInvite(email) {
  if (!/@(?:nala|financefy)\.invalid$/.test(email)) throw new Error("Use um endereço fictício de teste.");
  if (!process.env.NALA_TEST_OPERATOR_URL) {
    const output = execFileSync(process.execPath, ["scripts/local-db.mjs", "invite", email], { encoding: "utf8" });
    return output.trim().split("\n").at(-1);
  }
  const db = new PrismaClient({ datasourceUrl: process.env.NALA_TEST_OPERATOR_URL });
  const token = randomBytes(32).toString("hex");
  try {
    await db.registrationInvite.create({ data: { email, tokenHash: createHash("sha256").update(token).digest("hex"), expiresAt: new Date(Date.now() + 60000) } });
    return token;
  } finally { await db.$disconnect(); }
}
export async function testFetch(url, options = {}) {
  const path = new URL(url).pathname;
  const headers = new Headers(options.headers);
  const cookie = headers.get("Cookie");
  if (identities.has(cookie) && !headers.has("X-Nala-User")) headers.set("X-Nala-User", identities.get(cookie));
  let body = options.body;
  if (path === "/api/auth/register" && body) {
    const input = JSON.parse(body);
    if (input.invite === undefined) body = JSON.stringify({ ...input, invite: await testInvite(input.email) });
  }
  const response = await fetch(url, { ...options, headers, body });
  if (response.ok && ["/api/auth/register", "/api/auth/login", "/api/auth/password"].includes(path)) {
    const updated = response.headers.get("set-cookie")?.split(";")[0];
    const owner = path.endsWith("/password") ? identities.get(cookie) : (await response.clone().json()).id;
    if (updated && owner) identities.set(updated, owner);
  }
  return response;
}
