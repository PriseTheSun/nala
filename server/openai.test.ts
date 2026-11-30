import { describe, expect, it, vi } from "vitest";
import { completeWithOpenAI, redactSecrets } from "./openai";
import { conversationMessages } from "./chat";

const secret = "sk-" + "x".repeat(60);
const input = {
  apiKey: secret,
  model: "test-model",
  messages: [{ role: "user" as const, content: `Olá ${secret}` }],
};
describe("Proteção da integração OpenAI", () => {
  it("envia cada pergunta e resposta anterior com seu papel e período", async () => {
    const history = conversationMessages([
      {
        question: "Minha meta é Jardim Aurora",
        answer: "Vamos planejar Jardim Aurora.",
        month: "2026-11",
      },
      {
        question: "Vamos mudar o prazo",
        answer: "Qual prazo você prefere?",
        month: "2026-12",
      },
    ]);
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        Response.json({ choices: [{ message: { content: "Jardim Aurora" } }] }),
      );
    await completeWithOpenAI(
      {
        ...input,
        messages: [
          { role: "system", content: "Regras protegidas" },
          ...history,
          { role: "user", content: "Qual é a meta?" },
        ],
      },
      request,
    );
    const messages = JSON.parse(
      String(request.mock.calls[0][1]?.body),
    ).messages;
    expect(messages.map((m: { role: string }) => m.role)).toEqual([
      "system",
      "user",
      "assistant",
      "user",
      "assistant",
      "user",
    ]);
    expect(messages[1].content).toContain("2026-11");
    expect(messages[3].content).toContain("2026-12");
    expect(messages[5].content).toBe("Qual é a meta?");
  });
  it("recusa uma resposta vazia em vez de substituir por um diagnóstico fixo", async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        Response.json({ choices: [{ message: { content: "" } }] }),
      );
    await expect(completeWithOpenAI(input, request)).rejects.toMatchObject({
      status: 502,
      message: expect.stringContaining("resposta utilizável"),
    });
  });
  it("envia a chave somente no cabeçalho para o endpoint oficial", async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({
        choices: [{ message: { content: "Resposta de teste" } }],
      }),
    );
    expect(await completeWithOpenAI(input, request)).toBe("Resposta de teste");
    const [url, options] = request.mock.calls[0];
    expect(url).toBe("https://api.openai.com/v1/chat/completions");
    expect(options?.redirect).toBe("error");
    expect(options?.headers).toMatchObject({
      Authorization: `Bearer ${secret}`,
    });
    expect(String(options?.body)).not.toContain(secret);
    expect(JSON.parse(String(options?.body)).store).toBe(false);
  });
  it("não propaga texto do erro do provedor contendo credenciais", async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        Response.json(
          { error: { message: `Incorrect API key: ${secret}` } },
          { status: 401 },
        ),
      );
    await expect(completeWithOpenAI(input, request)).rejects.toMatchObject({
      status: 503,
      message:
        "A OpenAI recusou a credencial ou suas permissões. Revise a chave no servidor.",
    });
  });
  it("não propaga exceções de rede que contenham cabeçalhos", async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockRejectedValue(new Error(`Authorization: Bearer ${secret}`));
    await expect(completeWithOpenAI(input, request)).rejects.toMatchObject({
      status: 502,
      message:
        "Não foi possível consultar a OpenAI. Tente novamente em instantes.",
    });
  });
  it("remove credenciais repetidas tanto de entrada quanto de saída", async () => {
    expect(redactSecrets(`${secret} ${secret}`, secret)).toBe(
      "[segredo removido] [segredo removido]",
    );
    const request = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({
        choices: [{ message: { content: `Não compartilhe ${secret}` } }],
      }),
    );
    expect(await completeWithOpenAI(input, request)).not.toContain(secret);
  });
  it("distingue falta de cota sem expor o corpo recebido", async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        Response.json(
          { error: { code: "insufficient_quota", message: secret } },
          { status: 429 },
        ),
      );
    await expect(completeWithOpenAI(input, request)).rejects.toMatchObject({
      status: 503,
      message: expect.stringContaining("sem cota"),
    });
  });
});
