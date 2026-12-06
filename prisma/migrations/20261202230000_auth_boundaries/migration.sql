ALTER TABLE "User" ADD COLUMN "credentialVersion" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "Session" ADD COLUMN "credentialVersion" INTEGER NOT NULL DEFAULT 0;
CREATE TABLE "RegistrationInvite" (
    "tokenHash" TEXT PRIMARY KEY,
    "email" TEXT NOT NULL UNIQUE,
    "expiresAt" TIMESTAMP(3) NOT NULL
);
