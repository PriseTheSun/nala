CREATE TABLE "MonthlyAnalysis" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "content" JSONB NOT NULL,
    "model" TEXT NOT NULL,
    "transactionCount" INTEGER NOT NULL,
    "sourceHash" TEXT NOT NULL,
    "generatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "MonthlyAnalysis_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "MonthlyAnalysis_userId_requestId_key" ON "MonthlyAnalysis"("userId", "requestId");
CREATE INDEX "MonthlyAnalysis_userId_month_generatedAt_id_idx" ON "MonthlyAnalysis"("userId", "month", "generatedAt", "id");
ALTER TABLE "MonthlyAnalysis" ADD CONSTRAINT "MonthlyAnalysis_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
