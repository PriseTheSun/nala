import { NotFoundException, BadRequestException } from "@nestjs/common";
import { createHash } from "node:crypto";
import type { Request } from "express";

const loopback = new Set(["localhost", "127.0.0.1", "::1", "[::1]", "::ffff:127.0.0.1"]);
const lifetime = 8 * 60 * 60 * 1000;
// Development credentials never enter the financial document, database, logs or responses.
export class LocalAIKeys {
  private keys = new Map<string, { key: string; expiresAt: number }>();
  enabled(req: Request, env: NodeJS.ProcessEnv = process.env) {
    if (env.NODE_ENV === "production" || !loopback.has(env.HOST || "127.0.0.1") ||
        Number(env.TRUST_PROXY_HOPS || 0) !== 0 || !loopback.has(req.socket.remoteAddress || "")) return false;
    try {
      const host = new URL(`http://${req.get("host")}`).hostname;
      const origin = new URL(req.get("origin") || `http://${req.get("host")}`).hostname;
      return loopback.has(host) && loopback.has(origin);
    } catch { return false; }
  }
  private id(req: Request) {
    const token = req.cookies?.nala_session;
    if (typeof token !== "string" || !token) throw new NotFoundException();
    return createHash("sha256").update(token).digest("hex");
  }
  get(req: Request) {
    for (const [id, value] of this.keys) if (value.expiresAt <= Date.now()) this.keys.delete(id);
    if (!this.enabled(req)) return undefined;
    return this.keys.get(this.id(req));
  }
  status(req: Request) {
    const value = this.get(req);
    return { enabled: this.enabled(req), configured: Boolean(value), expiresAt: value ? new Date(value.expiresAt).toISOString() : null };
  }
  set(req: Request, key: unknown) {
    if (!this.enabled(req)) throw new NotFoundException();
    if (typeof key !== "string" || !/^sk-[A-Za-z0-9_-]{20,250}$/.test(key.trim()))
      throw new BadRequestException("Informe uma chave válida da OpenAI.");
    this.get(req);
    if (this.keys.size >= 100 && !this.keys.has(this.id(req))) throw new BadRequestException("Remova uma chave local antes de adicionar outra.");
    this.keys.set(this.id(req), { key: key.trim(), expiresAt: Date.now() + lifetime });
    return this.status(req);
  }
  remove(req: Request) { this.keys.delete(this.id(req)); }
}
