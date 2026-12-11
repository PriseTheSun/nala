ALTER TABLE "Session" ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
-- Existing sessions also receive the new limit, without extending shorter deadlines.
UPDATE "Session" SET "expiresAt" = LEAST("expiresAt", CURRENT_TIMESTAMP + INTERVAL '45 minutes');

ALTER TABLE "AppNotification"
  ADD COLUMN "emailStatus" TEXT,
  ADD COLUMN "emailAttempts" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "emailNextAttemptAt" TIMESTAMP(3),
  ADD COLUMN "emailSentAt" TIMESTAMP(3),
  ADD COLUMN "sharingLedgerId" TEXT;
CREATE INDEX "AppNotification_emailStatus_emailNextAttemptAt_idx" ON "AppNotification"("emailStatus", "emailNextAttemptAt");
