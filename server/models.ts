import { createHash } from "node:crypto";
import { aiModels } from "../src/lib/ai-settings";
import { AIProviderError } from "./openai";

let cache: { keyHash: string; until: number; ids: Set<string> } | undefined;
export async function availableModels(apiKey: string, request: typeof fetch = fetch) {
  if (!apiKey) return { models: aiModels, verified: false };
  const keyHash = createHash("sha256").update(apiKey).digest("hex");
  if (cache?.keyHash === keyHash && cache.until > Date.now())
    return { models: aiModels.filter((item) => cache!.ids.has(item.id)), verified: true };
  try {
    const response = await request("https://api.openai.com/v1/models", {
      headers: { Authorization: `Bearer ${apiKey}` },
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error("Model catalog unavailable");
    const body = await response.json() as { data?: { id?: string }[] };
    if (!Array.isArray(body.data)) throw new Error("Invalid model catalog");
    const ids = new Set(body.data.map((item) => item.id).filter((id): id is string => typeof id === "string"));
    cache = { keyHash, ids, until: Date.now() + 5 * 60 * 1000 };
    return { models: aiModels.filter((item) => ids.has(item.id)), verified: true };
  } catch {
    throw new AIProviderError("Não foi possível consultar os modelos disponíveis. Tente atualizar a lista.", 503);
  }
}
