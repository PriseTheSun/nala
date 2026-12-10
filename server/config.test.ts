import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { config, parse } from "dotenv";
import { readOpenAIKeychain } from "./keychain.mjs";
import { readOpenAISecretFile } from "./secret-file.mjs";

vi.mock("dotenv", () => ({ config: vi.fn(), parse: vi.fn() }));
vi.mock("node:fs", () => ({ readFileSync: vi.fn(() => "") }));
vi.mock("./keychain.mjs", () => ({ readOpenAIKeychain: vi.fn() }));
vi.mock("./secret-file.mjs", () => ({ readOpenAISecretFile: vi.fn() }));
const current = "sk-" + "x".repeat(60);
const stale = "sk-" + "y".repeat(60);

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("OPENAI_API_KEY", stale);
  vi.stubEnv("OPENAI_API_KEY_SOURCE", "");
  vi.stubEnv("OPENAI_API_KEY_FILE", "");
  vi.mocked(parse).mockReturnValue({ OPENAI_API_KEY_SOURCE: "keychain" });
  vi.mocked(readOpenAIKeychain).mockReturnValue(current);
});
afterEach(() => vi.unstubAllEnvs());

describe("Origem da credencial", () => {
  it("relê o Chaves na próxima solicitação após uma troca", async () => {
    const { aiConfiguration } = await import("./config");
    expect(aiConfiguration().apiKey).toBe(current);
    vi.mocked(readOpenAIKeychain).mockReturnValue("sk-" + "z".repeat(60));
    expect(aiConfiguration().apiKey).not.toBe(current);
  });
  it("não reutiliza uma chave antiga se o Chaves estiver indisponível", async () => {
    vi.mocked(readOpenAIKeychain).mockReturnValue("");
    const { aiConfiguration } = await import("./config");
    expect(aiConfiguration().apiKey).toBe("");
  });
  it("usa somente ambiente injetado em produção, sem .env nem Chaves", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("OPENAI_API_KEY", current);
    vi.stubEnv("OPENAI_API_KEY_SOURCE", "keychain");
    const { aiConfiguration } = await import("./config");
    expect(aiConfiguration().apiKey).toBe(current);
    expect(config).not.toHaveBeenCalled();
    expect(parse).not.toHaveBeenCalled();
    expect(readOpenAIKeychain).not.toHaveBeenCalled();
  });
  it("relê o arquivo de segredo e nunca usa a chave antiga do ambiente", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("OPENAI_API_KEY_FILE", "/run/secrets/nala-openai/api_key");
    vi.mocked(readOpenAISecretFile).mockReturnValue(current);
    const { aiConfiguration } = await import("./config");
    expect(aiConfiguration().apiKey).toBe(current);
    expect(readOpenAISecretFile).toHaveBeenCalledWith("/run/secrets/nala-openai/api_key");
    vi.mocked(readOpenAISecretFile).mockReturnValue("");
    expect(aiConfiguration().apiKey).toBe("");
    expect(config).not.toHaveBeenCalled();
    expect(parse).not.toHaveBeenCalled();
    expect(readOpenAIKeychain).not.toHaveBeenCalled();
  });
});
