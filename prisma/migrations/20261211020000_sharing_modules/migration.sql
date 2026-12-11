-- Existing invitations keep their original, selected-record consent.
-- Full-module sharing is enabled only by a new invitation accepted by its recipient.
ALTER TABLE "SharedLedger" ADD COLUMN "modules" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
