export type Message = {
  role: "system" | "user" | "assistant";
  content: string;
};

export class AIProviderError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "AIProviderError";
  }
}

export function redactSecrets(value: string, apiKey: string) {
  const redacted = apiKey
    ? value.split(apiKey).join("[segredo removido]")
    : value;
  return redacted.replace(/\bsk-[A-Za-z0-9_-]{20,}\b/g, "[segredo removido]");
}

export async function completeWithOpenAI(
  input: {
    apiKey: string;
    model: string;
    messages: Message[];
    responseFormat?: unknown;
  },
  request: typeof fetch = fetch,
) {
  let response: Response;
  try {
    response = await request("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(45000),
      headers: {
        Authorization: `Bearer ${input.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: input.model,
        max_completion_tokens: input.responseFormat ? 2200 : 900,
        ...(input.responseFormat
          ? { response_format: input.responseFormat }
          : {}),
        ...(input.model.startsWith("gpt-5.4")
          ? { reasoning_effort: "none" }
          : {}),
        store: false,
        messages: input.messages.map((message) => ({
          ...message,
          content: redactSecrets(message.content, input.apiKey),
        })),
      }),
    });
  } catch {
    // Never expose a request object, authorization header, exception cause or
    // provider response in client errors or server logs.
    throw new AIProviderError(
      "Não foi possível consultar a OpenAI. Tente novamente em instantes.",
      502,
    );
  }
  const output = (await response.json().catch(() => null)) as {
    error?: { code?: string };
    choices?: { message?: { content?: string } }[];
  } | null;
  if (!response.ok) {
    if (output?.error?.code === "insufficient_quota")
      throw new AIProviderError(
        "O projeto da OpenAI está sem cota disponível. Verifique os créditos e limites no painel do provedor.",
        503,
      );
    if (response.status === 401 || response.status === 403)
      throw new AIProviderError(
        "A OpenAI recusou a credencial ou suas permissões. Revise a chave no servidor.",
        503,
      );
    if (response.status === 429)
      throw new AIProviderError(
        "O limite temporário da OpenAI foi atingido. Tente novamente em instantes.",
        503,
      );
    throw new AIProviderError(
      "O provedor de IA está indisponível. Verifique a configuração e tente novamente.",
      502,
    );
  }
  const answer = output?.choices?.[0]?.message?.content;
  if (typeof answer !== "string" || !answer.trim())
    throw new AIProviderError(
      "A OpenAI não retornou uma resposta utilizável. Tente novamente.",
      502,
    );
  return redactSecrets(answer, input.apiKey);
}
