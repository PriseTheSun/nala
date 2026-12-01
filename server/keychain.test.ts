import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { spawnSync } from "node:child_process";
import { readOpenAIKeychain, saveOpenAIKeychain } from "./keychain.mjs";

vi.mock("node:child_process", () => ({ spawnSync: vi.fn() }));
const command = vi.mocked(spawnSync);
const platform = Object.getOwnPropertyDescriptor(process, "platform")!;
const secret = "sk-" + "x".repeat(60);
function result(status: number | null, stdout = "") {
  return { status, stdout, stderr: "", pid: 0, signal: null, output: [] };
}

beforeEach(() => {
  vi.clearAllMocks();
  Object.defineProperty(process, "platform", { value: "darwin" });
});
afterEach(() => Object.defineProperty(process, "platform", platform));

describe("Chaves do macOS", () => {
  it("salva via stdin sem colocar o segredo nos argumentos nem liberar acesso universal", () => {
    command.mockReturnValueOnce(result(0)).mockReturnValueOnce(result(0, secret));
    saveOpenAIKeychain(secret);
    const [binary, args, options] = command.mock.calls[0];
    expect(binary).toBe("/usr/bin/security");
    expect(args).toEqual(["-i"]);
    expect(options).toMatchObject({
      input: expect.stringContaining(secret),
      stdio: ["pipe", "ignore", "ignore"],
    });
    expect(String(options?.input)).not.toContain(" -A");
    expect(JSON.stringify(command.mock.calls.map((call) => call.slice(0, 2)))).not.toContain(secret);
  });
  it("recusa caracteres de comando antes de iniciar qualquer subprocesso", () => {
    expect(() => saveOpenAIKeychain(secret + '\"\nhelp')).toThrow(/inválida/);
    expect(command).not.toHaveBeenCalled();
  });
  it("verifica a leitura após salvar e não confia apenas no exit code", () => {
    command.mockReturnValueOnce(result(0)).mockReturnValueOnce(result(44));
    expect(() => saveOpenAIKeychain(secret)).toThrow(/Não foi possível salvar/);
  });
  it("não propaga exceções ou texto recebido do comando", () => {
    command.mockImplementation(() => { throw new Error(secret); });
    expect(readOpenAIKeychain()).toBe("");
    expect(() => saveOpenAIKeychain(secret)).toThrow(/Não foi possível salvar/);
  });
  it("não usa saída parcial em caso de falha ou expiração", () => {
    command.mockReturnValue(result(null, secret));
    expect(readOpenAIKeychain()).toBe("");
  });
});
