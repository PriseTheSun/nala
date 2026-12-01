import { spawnSync } from "node:child_process";

const service = "com.financefy.local.openai-api-key";
const account = "api-key";
const validSecret = /^sk-[A-Za-z0-9_-]{20,2045}$/;

export function readOpenAIKeychain() {
  if (process.platform !== "darwin") return "";
  try {
    const result = spawnSync(
      "/usr/bin/security",
      ["find-generic-password", "-s", service, "-a", account, "-w"],
      {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
        timeout: 5000,
        maxBuffer: 8192,
      },
    );
    const secret = result.stdout?.trim() ?? "";
    return result.status === 0 && validSecret.test(secret) ? secret : "";
  } catch {
    // A locked or unavailable Keychain must never expose command output.
    return "";
  }
}

export function saveOpenAIKeychain(secret) {
  if (process.platform !== "darwin" || !validSecret.test(secret))
    throw new Error("Credencial inválida para o Chaves do macOS.");
  try {
    // The restricted alphabet above is essential: security -i parses commands.
    // Supply the secret through stdin, never shell commands or process argv.
    // Do not use -A (access for every application), and discard all CLI output.
    const result = spawnSync("/usr/bin/security", ["-i"], {
      input: `add-generic-password -U -s "${service}" -a "${account}" -w "${secret}"\n`,
      stdio: ["pipe", "ignore", "ignore"],
      timeout: 15000,
    });
    // Interactive security can exit successfully even if a subcommand failed.
    if (result.status !== 0 || readOpenAIKeychain() !== secret)
      throw new Error("Keychain write failed");
  } catch {
    throw new Error(
      "Não foi possível salvar a chave no Chaves do macOS. Desbloqueie o chaveiro e tente novamente.",
    );
  }
}
