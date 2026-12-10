import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { chmodSync, linkSync, mkdtempSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readOpenAISecretFile } from "./secret-file.mjs";

const key = "sk-" + "x".repeat(60);
let directory: string;
let file: string;
beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), "nala-secret-"));
  file = join(directory, "api_key");
  writeFileSync(file, key + "\n", { mode: 0o440 });
});
afterEach(() => rmSync(directory, { force: true, recursive: true }));

describe("Arquivo de segredo da IA", () => {
  it("lê o arquivo protegido e acompanha uma rotação atômica", () => {
    expect(readOpenAISecretFile(file)).toBe(key);
    const replacement = "sk-" + "y".repeat(60);
    writeFileSync(join(directory, "replacement"), replacement, { mode: 0o440 });
    renameSync(join(directory, "replacement"), file);
    expect(readOpenAISecretFile(file)).toBe(replacement);
  });
  it("recusa arquivo público ou gravável pelo grupo", () => {
    for (const mode of [0o644, 0o660]) {
      chmodSync(file, mode);
      expect(readOpenAISecretFile(file)).toBe("");
    }
  });
  it("recusa links simbólicos, hard links, diretórios e arquivos ausentes", () => {
    symlinkSync(file, join(directory, "symlink"));
    expect(readOpenAISecretFile(join(directory, "symlink"))).toBe("");
    linkSync(file, join(directory, "hardlink"));
    expect(readOpenAISecretFile(file)).toBe("");
    expect(readOpenAISecretFile(directory)).toBe("");
    expect(readOpenAISecretFile(join(directory, "missing"))).toBe("");
  });
  it("recusa conteúdo inválido ou grande sem revelar o valor", () => {
    chmodSync(file, 0o600);
    for (const value of ["", key + "\nextra", "sk-" + "x".repeat(5000)]) {
      writeFileSync(file, value);
      expect(readOpenAISecretFile(file)).toBe("");
    }
  });
});
