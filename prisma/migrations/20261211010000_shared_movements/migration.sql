-- CreateTable
CREATE TABLE "SharedLedger" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "recipientId" TEXT,
    "invitedEmail" TEXT NOT NULL,
    "pairKey" TEXT,
    "status" TEXT NOT NULL DEFAULT 'sending',
    "tokenHash" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "acceptedAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SharedLedger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SharedTransaction" (
    "id" TEXT NOT NULL,
    "ledgerId" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "sourceTransactionId" TEXT,
    "data" JSONB NOT NULL,
    "month" TEXT NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SharedTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AppNotification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "eventKey" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "detail" TEXT NOT NULL,
    "route" TEXT NOT NULL,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AppNotification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SharedLedger_pairKey_key" ON "SharedLedger"("pairKey");

-- CreateIndex
CREATE UNIQUE INDEX "SharedLedger_tokenHash_key" ON "SharedLedger"("tokenHash");

-- CreateIndex
CREATE INDEX "SharedLedger_ownerId_createdAt_idx" ON "SharedLedger"("ownerId", "createdAt");

-- CreateIndex
CREATE INDEX "SharedLedger_invitedEmail_status_idx" ON "SharedLedger"("invitedEmail", "status");

-- CreateIndex
CREATE INDEX "SharedLedger_recipientId_status_idx" ON "SharedLedger"("recipientId", "status");

-- CreateIndex
CREATE INDEX "SharedTransaction_ledgerId_month_createdAt_id_idx" ON "SharedTransaction"("ledgerId", "month", "createdAt", "id");

-- CreateIndex
CREATE UNIQUE INDEX "SharedTransaction_ledgerId_creatorId_sourceTransactionId_key" ON "SharedTransaction"("ledgerId", "creatorId", "sourceTransactionId");

-- CreateIndex
CREATE INDEX "AppNotification_userId_createdAt_idx" ON "AppNotification"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "AppNotification_userId_eventKey_key" ON "AppNotification"("userId", "eventKey");

-- AddForeignKey
ALTER TABLE "SharedLedger" ADD CONSTRAINT "SharedLedger_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SharedLedger" ADD CONSTRAINT "SharedLedger_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SharedTransaction" ADD CONSTRAINT "SharedTransaction_ledgerId_fkey" FOREIGN KEY ("ledgerId") REFERENCES "SharedLedger"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SharedTransaction" ADD CONSTRAINT "SharedTransaction_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AppNotification" ADD CONSTRAINT "AppNotification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

