import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from "@nestjs/common";
import { PrismaClient, type ChatTurn } from "@prisma/client";
import { type Message, redactSecrets } from "./openai";
import type { ChatDraft } from "../src/lib/chat-actions";

export const contextTurnLimit = 20;
const pendingTimeout = 90_000;

export async function editConversation(
  db: PrismaClient,
  userId: string,
  id: string,
  changes: { title?: string; favorite?: boolean },
) {
  return db.$transaction(async (tx) => {
    const owned = await tx.$queryRaw<
      { id: string }[]
    >`SELECT id FROM "Conversation" WHERE id = ${id} AND "userId" = ${userId} FOR UPDATE`;
    if (!owned.length) throw new NotFoundException("Conversa não encontrada.");
    return tx.conversation.update({
      where: { id },
      data: {
        ...changes,
        ...(changes.title !== undefined ? { titleCustomized: true } : {}),
      },
    });
  });
}

export async function deleteConversation(
  db: PrismaClient,
  userId: string,
  id: string,
) {
  return db.$transaction(async (tx) => {
    const owned = await tx.$queryRaw<
      { id: string }[]
    >`SELECT id FROM "Conversation" WHERE id = ${id} AND "userId" = ${userId} FOR UPDATE`;
    if (!owned.length) throw new NotFoundException("Conversa não encontrada.");
    const pending = await tx.chatTurn.count({
      where: {
        conversationId: id,
        status: "pending",
        updatedAt: { gte: new Date(Date.now() - pendingTimeout) },
      },
    });
    if (pending)
      throw new ConflictException(
        "Aguarde a resposta terminar antes de excluir esta conversa.",
      );
    await tx.conversation.delete({ where: { id } });
    return { deleted: true };
  });
}

export function conversationMessages(
  history: (Pick<ChatTurn, "question" | "answer" | "month"> &
    Partial<Pick<ChatTurn, "interaction">>)[],
): Message[] {
  return history.flatMap((turn) => {
    // Chart snapshots belong to the UI archive. The model receives fresh data
    // each turn, not old chart numbers or a second, incompatible chart schema.
    const interaction = turn.interaction && typeof turn.interaction === "object" && !Array.isArray(turn.interaction)
      ? Object.fromEntries(Object.entries(turn.interaction).filter(([key]) => key !== "charts"))
      : turn.interaction;
    return [
      {
        role: "user" as const,
        content: `[Período financeiro: ${turn.month}]\n${turn.question}`,
      },
      {
        role: "assistant" as const,
        content: interaction
          ? JSON.stringify({ answer: turn.answer, interaction })
          : turn.answer!,
      },
    ];
  });
}

export async function readConversation(
  db: PrismaClient,
  userId: string,
  id: string,
) {
  const conversation = await db.conversation.findFirst({
    where: { id, userId },
    include: { turns: { orderBy: [{ createdAt: "asc" }, { id: "asc" }] } },
  });
  if (!conversation) throw new NotFoundException("Conversa não encontrada.");
  return {
    ...conversation,
    turns: conversation.turns.map((turn) =>
      turn.status === "pending" &&
      Date.now() - turn.updatedAt.getTime() > pendingTimeout
        ? {
            ...turn,
            status: "failed" as const,
            error: "A resposta foi interrompida. Tente novamente.",
          }
        : turn,
    ),
  };
}

export async function beginTurn(
  db: PrismaClient,
  userId: string,
  input: {
    conversationId: string;
    requestId: string;
    message: string;
    month: string;
    editingDraft?: { turnId: string; draft: ChatDraft };
  },
  apiKey: string,
) {
  const question = redactSecrets(input.message, apiKey);
  return db.$transaction(async (tx) => {
    // Lock only while reserving the turn. No provider call inside a transaction.
    const owned = await tx.$queryRaw<
      { id: string; titleCustomized: boolean }[]
    >`
      SELECT id, "titleCustomized" FROM "Conversation" WHERE id = ${input.conversationId}
      AND "userId" = ${userId} FOR UPDATE`;
    if (!owned.length) throw new NotFoundException("Conversa não encontrada.");
    const previous = await tx.chatTurn.findUnique({
      where: {
        conversationId_requestId: {
          conversationId: input.conversationId,
          requestId: input.requestId,
        },
      },
    });
    if (
      previous &&
      (previous.question !== question || previous.month !== input.month)
    )
      throw new ConflictException(
        "Esta mensagem já foi usada. Envie uma nova mensagem.",
      );
    if (previous?.status === "complete") return previous;
    await tx.chatTurn.updateMany({
      where: {
        conversationId: input.conversationId,
        status: "pending",
        updatedAt: { lt: new Date(Date.now() - pendingTimeout) },
      },
      data: {
        status: "failed",
        error: "A resposta foi interrompida. Tente novamente.",
      },
    });
    if (
      await tx.chatTurn.count({
        where: { conversationId: input.conversationId, status: "pending" },
      })
    )
      throw new ConflictException(
        "A Nala ainda está respondendo nesta conversa.",
      );
    const latest = await tx.chatTurn.findFirst({
      where: { conversationId: input.conversationId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    });
    if (previous && latest?.id !== previous.id)
      throw new BadRequestException(
        "Envie essa pergunta novamente ao fim da conversa.",
      );
    const turn = previous
      ? await tx.chatTurn.update({
          where: { id: previous.id },
          data: { status: "pending", error: null },
        })
      : await tx.chatTurn.create({
          data: {
            conversationId: input.conversationId,
            requestId: input.requestId,
            question,
            month: input.month,
            ...(input.editingDraft
              ? {
                  interaction: JSON.parse(
                    redactSecrets(
                      JSON.stringify({ editingDraft: input.editingDraft }),
                      apiKey,
                    ),
                  ),
                }
              : {}),
          },
        });
    await tx.conversation.update({
      where: { id: input.conversationId },
      data: {
        updatedAt: new Date(),
        ...(!latest && !owned[0].titleCustomized
          ? { title: question.slice(0, 70) }
          : {}),
      },
    });
    return turn;
  });
}
