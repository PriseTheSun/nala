import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { PrismaClient } from "@prisma/client";
import { randomBytes } from "node:crypto";
import { spawn, type ChildProcess } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { RegistrationService, tokenHash } from "./registration";

// Only an explicitly selected disposable database. No production test bypass.
const enabled = process.env.NALA_REGISTRATION_TESTS === "1";
describe.skipIf(!enabled)("Cadastro verificado com PostgreSQL e API reais", () => {
  const db = new PrismaClient();
  const send = vi.fn().mockResolvedValue(undefined);
  const service = new RegistrationService(db, send, () => ({ apiKey: "fixture", from: "noreply@nala.invalid", origin: "https://nala.invalid" }));
  const email = "registration@nala.invalid";
  const base = "http://127.0.0.1:3018/api";
  const origin = "http://localhost:5180";
  let server: ChildProcess | undefined;
  const post = (path: string, body: unknown, cookie = "", requestOrigin = origin) => fetch(base + path, {
    method: "POST", headers: { "Content-Type": "application/json", Origin: requestOrigin, Cookie: cookie }, body: JSON.stringify(body),
  });
  const cookieFrom = (response: Response, name: string) => response.headers.getSetCookie().find(value => value.startsWith(name + "="))?.split(";")[0] || "";
  async function challenge(address = email, expiresAt = new Date(Date.now() + 60000)) {
    const token = randomBytes(32).toString("hex");
    await db.registrationChallenge.create({ data: { email: address, tokenHash: tokenHash(token), expiresAt } });
    return token;
  }
  beforeAll(async () => {
    const url = new URL(process.env.DATABASE_URL || "");
    if (url.hostname !== "127.0.0.1" || !url.pathname.endsWith("_test")) throw new Error("Banco isolado de testes obrigatório.");
    server = spawn(process.execPath, ["node_modules/tsx/dist/cli.mjs", "--tsconfig", "server/tsconfig.json", "server/main.ts"], {
      env: { ...process.env, NODE_ENV: "test", PORT: "3018", HOST: "127.0.0.1", APP_ORIGIN: origin, RESEND_API_KEY: "", OPENAI_API_KEY: "" },
      stdio: "ignore",
    });
    let ready = false;
    for (let i = 0; i < 80; i++) {
      try { if ((await fetch(base + "/health")).ok) { ready = true; break; } } catch { /* startup */ }
      await delay(250);
    }
    if (!ready) throw new Error("A API isolada não iniciou.");
  }, 30000);
  beforeEach(async () => {
    send.mockClear();
    await db.registrationChallenge.deleteMany();
    await db.registrationGrant.deleteMany();
    await db.registrationSendLimit.deleteMany();
    await db.user.deleteMany({ where: { email: { endsWith: "@nala.invalid" } } });
  });
  afterAll(async () => {
    server?.kill("SIGTERM");
    await db.$disconnect();
  });
  it("persiste somente hashes, não cria conta e limita reenvios concorrentes", async () => {
    const responses = await Promise.all(Array.from({ length: 5 }, () => service.request(email)));
    expect(new Set(responses.map(value => JSON.stringify(value))).size).toBe(1);
    expect(send).toHaveBeenCalledTimes(1);
    const token = send.mock.calls[0][1];
    const stored = await db.registrationChallenge.findUniqueOrThrow({ where: { email } });
    expect(stored.tokenHash).toBe(tokenHash(token));
    expect(JSON.stringify(stored)).not.toContain(token);
    expect(await db.user.count()).toBe(0);
    expect(await db.registrationSendLimit.findUnique({ where: { key: "global" } })).toMatchObject({ count: 1 });
  });
  it("mantém limite global no banco e não envia acima da cota", async () => {
    await db.registrationSendLimit.create({ data: { key: "global", count: 90, resetAt: new Date(Date.now() + 60000) } });
    await service.request(email);
    expect(send).not.toHaveBeenCalled();
    expect(await db.registrationChallenge.count()).toBe(0);
  });
  it("aplica limite por endereço e reutiliza janelas expiradas", async () => {
    await db.registrationSendLimit.create({ data: { key: `hour:${tokenHash(email)}`, count: 3, resetAt: new Date(Date.now() + 60000) } });
    await service.request(email);
    expect(send).not.toHaveBeenCalled();
    await db.registrationSendLimit.updateMany({ data: { resetAt: new Date(0) } });
    await service.request(email);
    expect(send).toHaveBeenCalledTimes(1);
  });
  it("retira o link se o envio falhar e mantém o limite contra abuso", async () => {
    send.mockRejectedValueOnce(new Error("delivery failed"));
    await expect(service.request(email)).rejects.toThrow("delivery failed");
    expect(await db.registrationChallenge.count()).toBe(0);
    await service.request(email);
    expect(send).toHaveBeenCalledTimes(1);
  });
  it("usa o mesmo envio para conta existente e só informa existência após confirmar", async () => {
    await db.user.create({ data: { email, name: "Fixture", passwordHash: "unused" } });
    await service.request(email);
    expect(send).toHaveBeenCalledTimes(1);
    expect(await service.verify(send.mock.calls[0][1])).toMatchObject({ email, existingAccount: true });
    expect(await db.registrationGrant.count()).toBe(0);
  });
  it("não consome o link por GET e recusa confirmação de outra origem", async () => {
    const token = await challenge();
    expect((await fetch(base + "/auth/registration/verify?token=" + token)).status).toBe(404);
    expect((await post("/auth/registration/verify", { token }, "", "https://untrusted.invalid")).status).toBe(403);
    expect(await db.registrationChallenge.count()).toBe(1);
  });
  it("consome a confirmação exatamente uma vez sob concorrência", async () => {
    const token = await challenge();
    const outcomes = await Promise.allSettled([service.verify(token), service.verify(token)]);
    expect(outcomes.filter(value => value.status === "fulfilled")).toHaveLength(1);
    expect(await db.registrationGrant.count()).toBe(1);
    await expect(service.verify(token)).rejects.toThrow("expirou");
  });
  it("rejeita tokens expirados, desconhecidos e adulterados", async () => {
    const expired = await challenge(email, new Date(0));
    for (const token of [expired, "a".repeat(64), "malformed"]) await expect(service.verify(token)).rejects.toThrow("expirou");
    expect(await db.registrationGrant.count()).toBe(0);
  });
  it("não cria conta sem confirmação mesmo com campos de verificação forjados", async () => {
    const response = await post("/auth/register", { name: "Fixture", email, password: "fixture-password-2026", emailVerifiedAt: new Date(), verified: true });
    expect(response.status).toBe(400);
    expect((await response.json()).code).toBe("REGISTRATION_EXPIRED");
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(await db.user.count()).toBe(0);
  });
  it("vincula o cookie ao e-mail, cria conta/sessão atomicamente e recusa reutilização", async () => {
    const token = await challenge();
    const verified = await post("/auth/registration/verify", { token });
    expect(verified.status).toBe(200);
    expect(verified.headers.get("set-cookie")).toContain("HttpOnly");
    expect(verified.headers.get("set-cookie")).toContain("SameSite=Strict");
    const proof = cookieFrom(verified, "nala_registration");
    const result = await verified.json();
    expect(result.token).toBeUndefined();
    const body = { name: "Fixture", email, password: "fixture-password-2026" };
    expect((await post("/auth/register", { ...body, email: "other@nala.invalid" }, proof)).status).toBe(400);
    const requests = await Promise.all([post("/auth/register", body, proof), post("/auth/register", body, proof)]);
    expect(requests.map(response => response.status).sort()).toEqual([201, 400]);
    const created = requests.find(response => response.status === 201)!;
    const user = await created.json();
    const session = cookieFrom(created, "nala_session");
    const me = await fetch(base + "/auth/me", { headers: { Cookie: session } });
    expect((await me.json()).id).toBe(user.id);
    expect(await db.user.findUnique({ where: { email } })).toMatchObject({ emailVerifiedAt: expect.any(Date) });
    expect(await db.financeState.count()).toBe(1);
    expect(await db.session.count()).toBe(1);
    expect(await db.registrationGrant.count()).toBe(0);
    expect((await post("/auth/register", body, proof)).status).toBe(400);
  });
  it("recusa comprovante expirado e revoga quando o usuário troca de e-mail", async () => {
    const verified = await post("/auth/registration/verify", { token: await challenge() });
    const proof = cookieFrom(verified, "nala_registration");
    await db.registrationGrant.updateMany({ data: { expiresAt: new Date(0) } });
    expect((await fetch(base + "/auth/registration", { headers: { Cookie: proof } })).status).toBe(400);
    expect((await post("/auth/registration/cancel", {}, proof)).status).toBe(200);
    expect(await db.registrationGrant.count()).toBe(0);
  });
  it("falha de forma fechada sem serviço de envio", async () => {
    const response = await post("/auth/registration/request", { email });
    expect(response.status).toBe(503);
    expect(await db.registrationChallenge.count()).toBe(0);
  });
  it("serializa comprovantes distintos do mesmo endereço sem duplicação", async () => {
    const first = randomBytes(32).toString("hex"), second = randomBytes(32).toString("hex");
    await db.registrationGrant.createMany({ data: [first, second].map(value => ({
      tokenHash: tokenHash(value), email, verifiedAt: new Date(), expiresAt: new Date(Date.now() + 60000),
    })) });
    const body = { name: "Fixture", email, password: "fixture-password-2026" };
    const results = await Promise.all([first, second].map(value => post("/auth/register", body, `nala_registration=${value}`)));
    expect(results.map(result => result.status).sort()).toEqual([201, 400]);
    expect(await db.user.count()).toBe(1);
    expect(await db.registrationGrant.count()).toBe(0);
  });
});
