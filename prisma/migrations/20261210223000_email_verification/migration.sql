-- Legacy accounts remain usable; do not claim their addresses were verified.
ALTER TABLE "User" ADD COLUMN "emailVerifiedAt" TIMESTAMP(3);
CREATE TABLE "RegistrationChallenge" (
  "tokenHash" TEXT PRIMARY KEY,
  "email" TEXT NOT NULL UNIQUE,
  "expiresAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "RegistrationChallenge_expiresAt_idx" ON "RegistrationChallenge"("expiresAt");
CREATE TABLE "RegistrationGrant" (
  "tokenHash" TEXT PRIMARY KEY,
  "email" TEXT NOT NULL,
  "verifiedAt" TIMESTAMP(3) NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "RegistrationGrant_email_idx" ON "RegistrationGrant"("email");
CREATE INDEX "RegistrationGrant_expiresAt_idx" ON "RegistrationGrant"("expiresAt");
CREATE TABLE "RegistrationSendLimit" (
  "key" TEXT PRIMARY KEY,
  "count" INTEGER NOT NULL,
  "resetAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "RegistrationSendLimit_resetAt_idx" ON "RegistrationSendLimit"("resetAt");
