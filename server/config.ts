import { config, parse } from "dotenv";
import { readFileSync } from "node:fs";
import { readOpenAIKeychain } from "./keychain.mjs";

const envFile = new URL("../.env", import.meta.url);
// Production credentials must be supplied by the deployment environment.
if (process.env.NODE_ENV !== "production")
  config({ path: envFile, quiet: true });

export function aiConfiguration() {
  // Local key changes take effect without restarting the API. Production uses
  // injected environment variables. Never return this object to the browser.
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
  return {
    // Fail closed if the configured Keychain is locked/missing. In particular,
    // never fall back to a stale plaintext credential loaded before rotation.
    apiKey: useKeychain
      ? readOpenAIKeychain()
      : (local.OPENAI_API_KEY ?? process.env.OPENAI_API_KEY ?? "").trim(),
    model: (
      local.OPENAI_MODEL ??
      process.env.OPENAI_MODEL ??
      "gpt-4.1-mini"
    ).trim(),
  };
}
