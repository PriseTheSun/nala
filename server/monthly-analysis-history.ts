import { BadRequestException, NotFoundException } from "@nestjs/common";
import { Prisma, type PrismaClient, type MonthlyAnalysis as StoredAnalysis } from "@prisma/client";
import { createHash } from "node:crypto";
import type { State } from "../src/lib/model";
import { today } from "../src/lib/finance";
import { monthlyAnalysisSchema, monthlyAnalysisSignature, type SavedMonthlyAnalysis } from "../src/lib/monthly-analysis";
import { analyzeMonth } from "./monthly-analysis";
import type { AIConnection } from '../src/lib/ai-providers';

export const analysisSourceHash = (state: State, month: string, asOf = today()) =>
  createHash("sha256").update(monthlyAnalysisSignature(state, month, asOf)).digest("hex");

export function presentAnalysis(row: StoredAnalysis, currentHash: string): SavedMonthlyAnalysis {
  return {
    ...monthlyAnalysisSchema.parse(row.content), id: row.id, month: row.month,
    model: row.model, transactionCount: row.transactionCount,
    generatedAt: row.generatedAt.toISOString(), outdated: row.sourceHash !== currentHash,
  };
}

export async function readAnalysisHistory(db: PrismaClient, userId: string, state: State, month: string, cursor?: string) {
  const previous = cursor ? await db.monthlyAnalysis.findFirst({ where: { id: cursor, userId, month } }) : null;
  if (cursor && !previous) throw new NotFoundException("Análise não encontrada nesta conta e mês.");
  const rows = await db.monthlyAnalysis.findMany({
    where: { userId, month, ...(previous ? { OR: [
      { generatedAt: { lt: previous.generatedAt } },
      { generatedAt: previous.generatedAt, id: { lt: previous.id } },
    ] } : {}) },
    orderBy: [{ generatedAt: "desc" }, { id: "desc" }], take: 21,
  });
  const hash = analysisSourceHash(state, month);
  return { items: rows.slice(0, 20).map((row) => presentAnalysis(row, hash)),
    nextCursor: rows.length > 20 ? rows[19].id : null };
}

// Save on the server even if the browser closes while the provider is responding.
// Completed requests are idempotent; each deliberate refresh uses a new requestId.
export async function generateAndSaveAnalysis(
  db: PrismaClient, userId: string, state: State, month: string, requestId: string,
  connection: string | AIConnection, request: typeof fetch = fetch,
) {
  const key = { userId_requestId: { userId, requestId } };
  const existing = await db.monthlyAnalysis.findUnique({ where: key });
  if (existing) {
    if (existing.month !== month) throw new BadRequestException("Esta solicitação pertence a outro mês.");
    return existing;
  }
  const asOf = today(), sourceHash = analysisSourceHash(state, month, asOf);
  const result = await analyzeMonth(state, month, connection, request, asOf);
  try {
    return await db.$transaction(async (tx) => {
      const row = await tx.monthlyAnalysis.create({ data: {
        userId, requestId, month, sourceHash, model: result.model,
        generatedAt: new Date(result.generatedAt), transactionCount: result.transactionCount,
        content: { summary: result.summary, observations: result.observations, nextSteps: result.nextSteps,
          ...(result.goalPlan ? { goalPlan: result.goalPlan } : {}) },
      } });
      await tx.auditLog.create({ data: { userId, action: "Análise mensal salva", detail: `${month} · ${result.model}` } });
      return row;
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const saved = await db.monthlyAnalysis.findUnique({ where: key });
      if (saved?.month === month) return saved;
    }
    throw error;
  }
}
