import { BadRequestException, NotFoundException } from "@nestjs/common";
import type { Request } from "express";
const loopback = new Set(["localhost", "127.0.0.1", "::1", "[::1]", "::ffff:127.0.0.1"]);
export function localAIEnabled(req: Request, env: NodeJS.ProcessEnv = process.env) {
  if (env.NODE_ENV === "production" || !loopback.has(env.HOST || "127.0.0.1") ||
      Number(env.TRUST_PROXY_HOPS || 0) !== 0 || !loopback.has(req.socket.remoteAddress || "")) return false;
  try {
    return loopback.has(new URL(`http://${req.get("host")}`).hostname) &&
      loopback.has(new URL(req.get("origin") || `http://${req.get("host")}`).hostname);
  } catch { return false; }
}
// Request-scoped only: no map, file, database, cookie or response retains the key.
export function requestLocalAIKey(req: Request) {
  const key = req.get("X-Nala-Local-AI-Key");
  if (key === undefined) return undefined;
  if (!localAIEnabled(req)) throw new NotFoundException();
  if (!/^sk-[A-Za-z0-9_-]{20,250}$/.test(key))
    throw new BadRequestException("Informe uma chave válida da OpenAI.");
  return key;
}
