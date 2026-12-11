import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Request } from 'express';
import { LocalAIKeys } from './local-ai-key';
const request = (session = 'session-a', remoteAddress = '127.0.0.1', host = 'localhost:5180', origin = 'http://localhost:5180') => ({ socket: { remoteAddress }, cookies: { nala_session: session }, get: (name: string) => ({ host, origin }[name]) }) as unknown as Request;
const secret = 'sk-' + 'fixture'.repeat(6);
afterEach(() => { vi.unstubAllEnvs(); vi.useRealTimers(); });
describe('Chave de IA restrita ao desenvolvimento local', () => {
  it('isola sessões, não devolve a chave e permite remoção', () => {
    vi.stubEnv('NODE_ENV', 'test'); vi.stubEnv('HOST', '127.0.0.1'); vi.stubEnv('TRUST_PROXY_HOPS', '0');
    const keys = new LocalAIKeys();
    expect(keys.set(request(), secret)).toMatchObject({ enabled: true, configured: true });
    expect(keys.get(request())?.key).toBe(secret);
    expect(keys.get(request('other'))).toBeUndefined();
    expect(JSON.stringify(keys.status(request()))).not.toContain(secret);
    keys.remove(request()); expect(keys.status(request()).configured).toBe(false);
  });
  it('expira após oito horas e perde as chaves ao reiniciar', () => {
    vi.stubEnv('NODE_ENV', 'test'); vi.useFakeTimers();
    const keys = new LocalAIKeys(); keys.set(request(), secret);
    expect(new LocalAIKeys().get(request())).toBeUndefined();
    vi.advanceTimersByTime(8 * 3600000); expect(keys.get(request())).toBeUndefined();
  });
  it('bloqueia produção, exposição de rede, proxy e origem externa', () => {
    const keys = new LocalAIKeys();
    vi.stubEnv('NODE_ENV', 'production'); expect(() => keys.set(request(), secret)).toThrow();
    vi.stubEnv('NODE_ENV', 'test');
    for (const req of [request('a','192.168.1.2'), request('a','127.0.0.1','evil.example'), request('a','127.0.0.1','localhost:5180','https://evil.example')]) expect(() => keys.set(req, secret)).toThrow();
    vi.stubEnv('HOST', '0.0.0.0'); expect(() => keys.set(request(), secret)).toThrow();
    vi.stubEnv('HOST', '127.0.0.1'); vi.stubEnv('TRUST_PROXY_HOPS', '1'); expect(() => keys.set(request(), secret)).toThrow();
  });
  it('rejeita valores inválidos sem ecoar o segredo', () => {
    vi.stubEnv('NODE_ENV', 'test'); const keys = new LocalAIKeys();
    for (const key of ['', 'invalid-secret', secret + '\r\nAuthorization: other']) expect(() => keys.set(request(), key)).toThrow('Informe uma chave válida');
  });
});
