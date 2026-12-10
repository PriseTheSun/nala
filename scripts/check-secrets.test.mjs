import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { checkSecrets } from "./check-secrets.mjs";

let root;
const secret = "sk-" + "x".repeat(60);
beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), "financefy-secrets-"));
  spawnSync("git", ["init", "--quiet", root]);
  writeFileSync(path.join(root, ".gitignore"), ".env*\n!.env.example\n");
  writeFileSync(path.join(root, ".env"), "OPENAI_API_KEY_SOURCE=keychain\n", { mode: 0o600 });
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe("Verificação de segredos", () => {
  it("detecta chave Resend sem revelá-la no resultado", () => {
    const key = "re_" + "x".repeat(40);
    writeFileSync(path.join(root, "leaked.js"), key);
    const failures = checkSecrets(root);
    expect(failures).toEqual([expect.stringContaining("leaked.js")]);
    expect(failures.join()).not.toContain(key);
  });
  it("detecta vazamento no build mesmo sem uma chave no .env", () => {
    mkdirSync(path.join(root, "dist"));
    writeFileSync(path.join(root, "dist", "app.js"), `const leaked = '${secret}';`);
    const failures = checkSecrets(root);
    expect(failures).toEqual([expect.stringContaining("dist/app.js")]);
    expect(failures.join()).not.toContain(secret);
  });
  it("detecta .env já rastreado apesar do gitignore", () => {
    spawnSync("git", ["add", "--force", ".env"], { cwd: root });
    expect(checkSecrets(root)).toContainEqual(expect.stringContaining("rastreado"));
  });
  it("detecta metadados de desenvolvimento com o caminho local no pacote web", () => {
    mkdirSync(path.join(root, "dist"));
    const source = path.resolve(root).split(path.sep).join("/") + "/src/App.tsx";
    writeFileSync(path.join(root, "dist", "app.js"), JSON.stringify({ fileName: source }));
    expect(checkSecrets(root)).toContainEqual(expect.stringContaining("Caminho local"));
  });
  it("detecta cópia em texto junto à configuração do Chaves", () => {
    writeFileSync(path.join(root, ".env"), `OPENAI_API_KEY_SOURCE=keychain\nOPENAI_API_KEY=${secret}\n`);
    expect(checkSecrets(root)).toContainEqual(expect.stringContaining("cópia"));
  });
  it("aceita referência sem segredo e arquivo restrito", () => {
    expect(checkSecrets(root)).toEqual([]);
  });
});
