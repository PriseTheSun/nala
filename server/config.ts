import { config, parse } from "dotenv";
import { readFileSync } from "node:fs";

const envFile = new URL("../.env", import.meta.url);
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
  return {
    apiKey: (local.OPENAI_API_KEY ?? process.env.OPENAI_API_KEY ?? "").trim(),
    model: (
      local.OPENAI_MODEL ??
      process.env.OPENAI_MODEL ??
      "gpt-4.1-mini"
    ).trim(),
  };
}
