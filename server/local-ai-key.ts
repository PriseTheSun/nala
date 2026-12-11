import { BadRequestException, NotFoundException } from "@nestjs/common";
import type { Request } from "express";
import { localAIConfigSchema, localAICredentialsSchema, localAIHeaders } from '../src/lib/ai-providers';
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
export function requestLocalAIConfiguration(req: Request) {
  if (!localAIHeaders.some(header => req.get(header) !== undefined)) return undefined;
  if (!localAIEnabled(req)) throw new NotFoundException();
  const parsed = localAIConfigSchema.safeParse({ provider: req.get('X-Nala-Local-AI-Provider'), apiKey: req.get('X-Nala-Local-AI-Key') || '',
    model: req.get('X-Nala-Local-AI-Model'), baseUrl: req.get('X-Nala-Local-AI-URL') || '', format: req.get('X-Nala-Local-AI-Format') || 'json' });
  if (!parsed.success) throw new BadRequestException('Confira o provedor, o modelo, a URL e a chave de IA local.');
  return parsed.data;
}
export function requestLocalAIModelCredentials(req: Request) {
  if (!localAIEnabled(req)) throw new NotFoundException();
  const parsed = localAICredentialsSchema.safeParse({ provider: req.get('X-Nala-Local-AI-Provider'), apiKey: req.get('X-Nala-Local-AI-Key') || '',
    baseUrl: req.get('X-Nala-Local-AI-URL') || '', format: req.get('X-Nala-Local-AI-Format') || 'json' });
  if (!parsed.success) throw new BadRequestException('Confira o provedor, a URL e a chave de IA local.');
  return parsed.data;
}
