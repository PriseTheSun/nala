import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Request } from 'express';
import { localAIEnabled, requestLocalAIKey } from './local-ai-key';
const secret = 'sk-' + 'fixture'.repeat(6);
const request = (key?: string, remoteAddress = '127.0.0.1', host = 'localhost:5180', origin = 'http://localhost:5180') => ({ socket: { remoteAddress }, get: (name: string) => ({ host, origin, 'X-Nala-Local-AI-Key': key }[name]) }) as unknown as Request;
afterEach(() => vi.unstubAllEnvs());
describe('Chave de IA local sem retenção no servidor', () => {
  it('usa apenas o cabeçalho da requisição atual', () => {
    vi.stubEnv('NODE_ENV', 'test'); vi.stubEnv('HOST', '127.0.0.1'); vi.stubEnv('TRUST_PROXY_HOPS', '0');
    expect(requestLocalAIKey(request(secret))).toBe(secret);
    expect(requestLocalAIKey(request())).toBeUndefined();
    expect(localAIEnabled(request())).toBe(true);
  });
  it('bloqueia produção, exposição de rede, proxy e origem externa', () => {
    vi.stubEnv('NODE_ENV', 'production'); expect(() => requestLocalAIKey(request(secret))).toThrow();
    vi.stubEnv('NODE_ENV', 'test');
    for (const req of [request(secret, '192.168.1.2'), request(secret, '127.0.0.1', 'evil.example'), request(secret, '127.0.0.1', 'localhost:5180', 'https://evil.example')]) expect(() => requestLocalAIKey(req)).toThrow();
    vi.stubEnv('HOST', '0.0.0.0'); expect(() => requestLocalAIKey(request(secret))).toThrow();
    vi.stubEnv('HOST', '127.0.0.1'); vi.stubEnv('TRUST_PROXY_HOPS', '1'); expect(() => requestLocalAIKey(request(secret))).toThrow();
  });
  it('rejeita valores inválidos sem ecoar o segredo', () => {
    vi.stubEnv('NODE_ENV', 'test');
    for (const key of ['', 'invalid-secret', secret + '\r\nAuthorization: other']) expect(() => requestLocalAIKey(request(key))).toThrow('Informe uma chave válida');
  });
});
