-- This capability only observes one signup attempt. It never authenticates.
CREATE TABLE "RegistrationWatch" (
  "tokenHash" TEXT PRIMARY KEY,
  "email" TEXT NOT NULL,
  "challengeHash" TEXT NOT NULL UNIQUE,
  "grantHash" TEXT UNIQUE,
  "state" TEXT NOT NULL DEFAULT 'pending' CHECK ("state" IN ('pending', 'verified', 'complete')),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "RegistrationWatch_expiresAt_idx" ON "RegistrationWatch"("expiresAt");
