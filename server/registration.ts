import { BadRequestException } from "@nestjs/common";
import type { Prisma, PrismaClient } from "@prisma/client";
import { createHash, randomBytes } from "node:crypto";
import { emailAddress, registrationEmailConfiguration, sendRegistrationEmail, verificationToken } from "./registration-email";

export const registrationLifetimeMs = 15 * 60 * 1000;
export const registrationCookie = process.env.NODE_ENV === "production" ? "__Host-nala_registration" : "nala_registration";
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

  async request(address: string) {
    const email = emailAddress.parse(address);
    const configuration = this.configuration(); // Missing provider must fail closed.
    const token = randomBytes(32).toString("hex");
    const hash = tokenHash(token);
    const now = new Date();
    try {
      await this.db.$transaction(async tx => {
        // Reserve in a fixed order. A rejected request rolls all reservations back.
        await reserve(tx, "global", 90, 24 * 60 * 60 * 1000, now);
        await reserve(tx, `hour:${tokenHash(email)}`, 3, 60 * 60 * 1000, now);
        await reserve(tx, `minute:${tokenHash(email)}`, 1, 60 * 1000, now);
        await tx.registrationChallenge.deleteMany({ where: { expiresAt: { lte: now } } });
        await tx.registrationGrant.deleteMany({ where: { expiresAt: { lte: now } } });
        await tx.registrationSendLimit.deleteMany({ where: { resetAt: { lte: now } } });
        await tx.registrationChallenge.upsert({
          where: { email },
          create: { email, tokenHash: hash, expiresAt: new Date(now.getTime() + registrationLifetimeMs) },
          update: { tokenHash: hash, expiresAt: new Date(now.getTime() + registrationLifetimeMs) },
        });
      });
    } catch (error) {
      if (error instanceof SendLimitReached) return registrationAccepted;
      throw error;
    }
    try {
      // Same path for existing/nonexisting accounts, including provider latency.
      await this.send(email, token, configuration);
    } catch (error) {
      // Do not invalidate a newer request if this delivery failed after a resend.
      await this.db.registrationChallenge.deleteMany({ where: { tokenHash: hash } });
      throw error;
    }
    return registrationAccepted;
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
      if (existing) return { email: challenge.email, existingAccount: true as const };
      const expiresAt = new Date(now.getTime() + registrationLifetimeMs);
      await tx.registrationGrant.create({ data: { tokenHash: tokenHash(token), email: challenge.email, verifiedAt: now, expiresAt } });
      return { email: challenge.email, existingAccount: false as const, token, expiresAt };
    });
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
