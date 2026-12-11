import { describe, expect, it } from "vitest";
import { conversationSuggestions } from "./chat-suggestions";
import type { ChatInteraction } from "./chat-actions";

const suggestion = {
  label: "Definir prazo",
  message: "Me ajude a escolher um prazo para minha meta.",
};
const complete = (suggestions: unknown = [suggestion]) => ({
  status: "complete" as const,
  interaction: { draft: null, suggestions } as ChatInteraction,
});

describe("Sugestões da IA no chat", () => {
  it("usa as mensagens da última resposta, sem substituir pelo estado financeiro", () => {
    expect(conversationSuggestions(complete())).toEqual([suggestion]);
    const next = { label: "Revisar valor", message: "Como avaliar esse valor?" };
    expect(conversationSuggestions(complete([next]))).toEqual([next]);
  });

  it("não inventa sugestões quando não há conversa ou a resposta não as contém", () => {
    for (const latest of [undefined, { status: "complete" as const }, complete([])])
      expect(conversationSuggestions(latest)).toEqual([]);
  });

  it("não reaproveita sugestões de uma resposta pendente, falha ou já aplicada", () => {
    for (const status of ["pending", "failed"] as const)
      expect(conversationSuggestions({ ...complete(), status })).toEqual([]);
    expect(conversationSuggestions({
      ...complete(),
      interaction: {
        ...complete().interaction,
        applied: { recordId: "saved", route: "/metas", at: "2026-12-11" },
      },
    })).toEqual([]);
  });

  it("revalida sugestões armazenadas e rejeita campos de comando e mensagens inválidas", () => {
    for (const suggestions of [
      null,
      "not-an-array",
      [null],
      [{ ...suggestion, action: "save" }],
      [{ ...suggestion, url: "https://example.invalid" }],
      [{ ...suggestion, message: " " }],
      [{ ...suggestion, message: "x".repeat(501) }],
      [{ ...suggestion, label: " " }],
      [{ ...suggestion, label: "x".repeat(65) }],
      Array(4).fill(suggestion),
    ]) expect(conversationSuggestions(complete(suggestions))).toEqual([]);
  });

  it("remove mensagens duplicadas e preserva o texto a ser enviado", () => {
    expect(conversationSuggestions(complete([
      { label: " Definir prazo ", message: ` ${suggestion.message} ` },
      { ...suggestion, label: "Escolher prazo" },
    ]))).toEqual([suggestion]);
  });
});
