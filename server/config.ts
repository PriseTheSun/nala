import { config, parse } from "dotenv";
import { readFileSync } from "node:fs";
import { readOpenAIKeychain } from "./keychain.mjs";
import { readOpenAISecretFile } from "./secret-file.mjs";

const envFile = new URL("../.env", import.meta.url);
// Production credentials must be supplied by the deployment environment.
if (process.env.NODE_ENV !== "production")
  config({ path: envFile, quiet: true });

export function aiConfiguration() {
  // Re-read secrets on every request so atomic rotations need no restart.
  // Never return this object to the browser.
  let local: Record<string, string> = {};
  if (process.env.NODE_ENV !== "production") {
    try {
      local = parse(readFileSync(envFile));
    } catch {
      /* Use environment. */
    }
  }
  const useKeychain =
    process.env.NODE_ENV !== "production" &&
    (local.OPENAI_API_KEY_SOURCE ?? process.env.OPENAI_API_KEY_SOURCE) ===
      "keychain";
  const secretFile = (local.OPENAI_API_KEY_FILE ?? process.env.OPENAI_API_KEY_FILE)?.trim();
  return {
    // Fail closed if the configured Keychain is locked/missing. In particular,
    // never fall back to a stale plaintext credential loaded before rotation.
    apiKey: secretFile
      ? readOpenAISecretFile(secretFile)
      : useKeychain
      ? readOpenAIKeychain()
      : (local.OPENAI_API_KEY ?? process.env.OPENAI_API_KEY ?? "").trim(),
    model: (
      local.OPENAI_MODEL ??
      process.env.OPENAI_MODEL ??
      "gpt-4.1-mini"
    ).trim(),
  };
}
