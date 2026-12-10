import { BadRequestException } from "@nestjs/common";
import type { Prisma, PrismaClient } from "@prisma/client";
import { createHash, randomBytes } from "node:crypto";
import { emailAddress, registrationEmailConfiguration, sendRegistrationEmail, verificationToken } from "./registration-email";

export const registrationLifetimeMs = 15 * 60 * 1000;
export const registrationCookie = process.env.NODE_ENV === "production" ? "__Host-nala_registration" : "nala_registration";
export const registrationWatchCookie = process.env.NODE_ENV === "production" ? "__Host-nala_registration_watch" : "nala_registration_watch";
export const registrationCookieOptions = {
  httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict" as const, path: "/",
};
export const registrationAccepted = {
  message: "Se o endereço puder receber mensagens e o limite de envios não tiver sido atingido, você receberá um link para continuar. Confira também o spam.",
};
export const tokenHash = (value: string) => createHash("sha256").update(value).digest("hex");
export const registrationExpired = () => new BadRequestException({
  code: "REGISTRATION_EXPIRED", message: "Este link ou cadastro expirou ou já foi utilizado. Solicite um novo e-mail.",
});
class SendLimitReached extends Error {}
type Grant = { tokenHash: string; email: string; expiresAt: Date; verifiedAt: Date };

// Durable, atomic limits survive process restarts and concurrent requests.
async function reserve(tx: Prisma.TransactionClient, key: string, limit: number, windowMs: number, now: Date) {
  const resetAt = new Date(now.getTime() + windowMs);
  const rows = await tx.$queryRaw<{ key: string }[]>`
    INSERT INTO "RegistrationSendLimit" ("key", "count", "resetAt") VALUES (${key}, 1, ${resetAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RegistrationSendLimit"."resetAt" <= ${now} THEN 1 ELSE "RegistrationSendLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RegistrationSendLimit"."resetAt" <= ${now} THEN ${resetAt} ELSE "RegistrationSendLimit"."resetAt" END
    WHERE "RegistrationSendLimit"."resetAt" <= ${now} OR "RegistrationSendLimit"."count" < ${limit}
    RETURNING "key"`;
  if (!rows.length) throw new SendLimitReached();
}

export class RegistrationService {
  constructor(private readonly db: PrismaClient,
    private readonly send = sendRegistrationEmail,
    private readonly configuration = registrationEmailConfiguration) {}

  async request(address: string, previousWatch?: unknown) {
    const email = emailAddress.parse(address);
    const configuration = this.configuration(); // Missing provider must fail closed.
    const token = randomBytes(32).toString("hex");
    const hash = tokenHash(token);
    const now = new Date();
    const watchToken = randomBytes(32).toString("hex");
    const watchExpiresAt = new Date(now.getTime() + 2 * registrationLifetimeMs);
    const previous = verificationToken.safeParse(previousWatch);
    try {
      await this.db.$transaction(async tx => {
        // Reserve in a fixed order. A rejected request rolls all reservations back.
        await reserve(tx, "global", 90, 24 * 60 * 60 * 1000, now);
        await reserve(tx, `hour:${tokenHash(email)}`, 3, 60 * 60 * 1000, now);
        await reserve(tx, `minute:${tokenHash(email)}`, 1, 60 * 1000, now);
        await tx.registrationChallenge.deleteMany({ where: { expiresAt: { lte: now } } });
        await tx.registrationGrant.deleteMany({ where: { expiresAt: { lte: now } } });
        await tx.registrationSendLimit.deleteMany({ where: { resetAt: { lte: now } } });
        await tx.registrationWatch.deleteMany({ where: { expiresAt: { lte: now } } });
        await tx.registrationChallenge.upsert({
          where: { email },
          create: { email, tokenHash: hash, expiresAt: new Date(now.getTime() + registrationLifetimeMs) },
          update: { tokenHash: hash, expiresAt: new Date(now.getTime() + registrationLifetimeMs) },
        });
        // Never attach a different browser to an existing challenge by email.
        if (previous.success) await tx.registrationWatch.deleteMany({ where: { tokenHash: tokenHash(previous.data) } });
        await tx.registrationWatch.create({ data: {
          tokenHash: tokenHash(watchToken), email, challengeHash: hash, createdAt: now, expiresAt: watchExpiresAt,
        } });
      });
    } catch (error) {
      if (error instanceof SendLimitReached) {
        const retained = previous.success ? await this.db.registrationWatch.findUnique({ where: { tokenHash: tokenHash(previous.data) } }) : null;
        if (retained && retained.email !== email) await this.db.registrationWatch.deleteMany({ where: { tokenHash: retained.tokenHash } });
        return { ...registrationAccepted, watch: previous.success && retained && retained.email === email && retained.expiresAt > now
          ? { token: previous.data, expiresAt: retained.expiresAt } : null };
      }
      throw error;
    }
    try {
      // Same path for existing/nonexisting accounts, including provider latency.
      await this.send(email, token, configuration);
    } catch (error) {
      // Do not invalidate a newer request if this delivery failed after a resend.
      await this.db.registrationChallenge.deleteMany({ where: { tokenHash: hash } });
      await this.db.registrationWatch.deleteMany({ where: { tokenHash: tokenHash(watchToken) } });
      throw error;
    }
    return { ...registrationAccepted, watch: { token: watchToken, expiresAt: watchExpiresAt } };
  }

  async verify(value: unknown) {
    const parsed = verificationToken.safeParse(value);
    if (!parsed.success) throw registrationExpired();
    const hash = tokenHash(parsed.data);
    const now = new Date();
    const token = randomBytes(32).toString("hex");
    return this.db.$transaction(async tx => {
      const challenge = await tx.registrationChallenge.findUnique({ where: { tokenHash: hash } });
      if (!challenge || challenge.expiresAt <= now) throw registrationExpired();
      const consumed = await tx.registrationChallenge.deleteMany({ where: { tokenHash: hash, expiresAt: { gt: now } } });
      if (consumed.count !== 1) throw registrationExpired();
      const existing = await tx.user.findUnique({ where: { email: challenge.email }, select: { id: true } });
      // Only someone who proved mailbox ownership can learn that an account exists.
      if (existing) {
        await tx.registrationWatch.updateMany({ where: { challengeHash: hash }, data: { state: "complete" } });
        return { email: challenge.email, existingAccount: true as const };
      }
      const expiresAt = new Date(now.getTime() + registrationLifetimeMs);
      await tx.registrationGrant.create({ data: { tokenHash: tokenHash(token), email: challenge.email, verifiedAt: now, expiresAt } });
      await tx.registrationWatch.updateMany({ where: { challengeHash: hash }, data: { state: "verified", grantHash: tokenHash(token) } });
      return { email: challenge.email, existingAccount: false as const, token, expiresAt };
    });
  }

  async progress(value: unknown) {
    const parsed = verificationToken.safeParse(value);
    if (!parsed.success) return { status: "none" as const };
    // A consistent snapshot prevents a concurrent confirmation from looking
    // expired between reading its watch and its consumed challenge/grant.
    return this.db.$transaction(async tx => {
      const watch = await tx.registrationWatch.findUnique({ where: { tokenHash: tokenHash(parsed.data) } });
      if (!watch) return { status: "none" as const };
      const now = new Date();
      const details = { email: watch.email, expiresAt: watch.expiresAt, watchExpiresAt: watch.expiresAt, retryAt: new Date(watch.createdAt.getTime() + 60000) };
      if (watch.expiresAt <= now) return { ...details, status: "expired" as const };
      if (watch.state === "complete") return { ...details, status: "complete" as const };
      if (watch.state === "pending") {
        const challenge = await tx.registrationChallenge.findUnique({ where: { tokenHash: watch.challengeHash }, select: { expiresAt: true } });
        if (challenge && challenge.expiresAt > now) return { ...details, expiresAt: challenge.expiresAt, status: "pending" as const };
      }
      if (watch.state === "verified" && watch.grantHash) {
        const grant = await tx.registrationGrant.findUnique({ where: { tokenHash: watch.grantHash }, select: { expiresAt: true } });
        if (grant && grant.expiresAt > now) return { ...details, expiresAt: grant.expiresAt, status: "verified" as const };
      }
      return { ...details, status: "expired" as const };
    }, { isolationLevel: "RepeatableRead" });
  }

  async complete(tx: Prisma.TransactionClient, grantHash: string) {
    await tx.registrationWatch.updateMany({ where: { grantHash, state: "verified" }, data: { state: "complete" } });
  }

  async cancelWatch(value: unknown) {
    const parsed = verificationToken.safeParse(value);
    if (parsed.success) await this.db.registrationWatch.deleteMany({ where: { tokenHash: tokenHash(parsed.data) } });
  }

  async read(value: unknown): Promise<Grant> {
    const parsed = verificationToken.safeParse(value);
    if (!parsed.success) throw registrationExpired();
    const grant = await this.db.registrationGrant.findUnique({ where: { tokenHash: tokenHash(parsed.data) } });
    if (!grant || grant.expiresAt <= new Date()) throw registrationExpired();
    return grant;
  }

  async consume(tx: Prisma.TransactionClient, value: unknown, email: string) {
    const parsed = verificationToken.safeParse(value);
    if (!parsed.success) throw registrationExpired();
    // Serialize separate verified grants for one address before locking rows.
    await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtextextended(${email}, 147203818))`;
    const hash = tokenHash(parsed.data);
    const grant = await tx.registrationGrant.findUnique({ where: { tokenHash: hash } });
    if (!grant || grant.email !== email || grant.expiresAt <= new Date()) throw registrationExpired();
    const consumed = await tx.registrationGrant.deleteMany({ where: { tokenHash: hash, email, expiresAt: { gt: new Date() } } });
    if (consumed.count !== 1) throw registrationExpired();
    return grant;
  }

  async cancel(value: unknown) {
    const parsed = verificationToken.safeParse(value);
    if (parsed.success) await this.db.registrationGrant.deleteMany({ where: { tokenHash: tokenHash(parsed.data) } });
  }
}
