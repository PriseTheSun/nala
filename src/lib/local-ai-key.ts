const lifetime = 45 * 60 * 1000;
let credential: { key: string; expiresAt: number } | undefined;
let expiration: ReturnType<typeof setTimeout> | undefined;
const changed = () => { if (typeof window !== "undefined") window.dispatchEvent(new Event("nala-ai-key-change")); };
export function clearLocalAIKey() {
  credential = undefined;
  clearTimeout(expiration);
  changed();
}
export function localAIKeyStatus() {
  if (credential && credential.expiresAt <= Date.now()) clearLocalAIKey();
  return { configured: !!credential, expiresAt: credential ? new Date(credential.expiresAt).toISOString() : null };
}
export function setLocalAIKey(raw: string) {
  const key = raw.trim();
  if (!/^sk-[A-Za-z0-9_-]{20,250}$/.test(key)) throw new Error("Informe uma chave válida da OpenAI.");
  clearTimeout(expiration);
  credential = { key, expiresAt: Date.now() + lifetime };
  expiration = setTimeout(clearLocalAIKey, lifetime);
  changed();
}
export function localAIKeyForRequest(path: string, method = "GET") {
  localAIKeyStatus();
  if (typeof location === "undefined" || !["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) return undefined;
  const eligible = (method === "GET" && ["/ai/status", "/ai/models"].includes(path)) ||
    (method === "POST" && ["/ai/chat", "/ai/monthly-analysis"].includes(path));
  return eligible ? credential?.key : undefined;
}
if (typeof window !== "undefined") window.addEventListener("pagehide", clearLocalAIKey);
