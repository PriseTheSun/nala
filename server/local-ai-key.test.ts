import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Request } from 'express';
import { localAIEnabled, requestLocalAIConfiguration, requestLocalAIModelCredentials } from './local-ai-key';
const headers = { 'X-Nala-Local-AI-Key': 'AIza-fixture-key', 'X-Nala-Local-AI-Provider': 'gemini', 'X-Nala-Local-AI-Model': 'fixture-model' };
const request = (custom: Record<string,string> = headers, remoteAddress = '127.0.0.1', host = 'localhost:5180', origin = 'http://localhost:5180') => ({ socket: { remoteAddress }, get: (name: string) => ({ host, origin, ...custom }[name]) }) as unknown as Request;
afterEach(() => vi.unstubAllEnvs());
describe('Configuração de IA local sem retenção no servidor', () => {
  it('permite consultar modelos antes de escolher um, mantendo a exigência nas consultas de IA', () => {
    vi.stubEnv('NODE_ENV', 'test'); vi.stubEnv('HOST', '127.0.0.1'); vi.stubEnv('TRUST_PROXY_HOPS', '0');
    const req = request({ 'X-Nala-Local-AI-Key': 'fixture', 'X-Nala-Local-AI-Provider': 'gemini' });
    expect(requestLocalAIModelCredentials(req)).toMatchObject({ provider: 'gemini', apiKey: 'fixture' });
    expect(() => requestLocalAIConfiguration(req)).toThrow();
    expect(() => requestLocalAIModelCredentials(request({}))).toThrow();
    vi.stubEnv('NODE_ENV', 'production'); expect(() => requestLocalAIModelCredentials(req)).toThrow();
  });
  it('aceita tokens de outros provedores e usa apenas a requisição atual', () => {
    vi.stubEnv('NODE_ENV', 'test'); vi.stubEnv('HOST', '127.0.0.1'); vi.stubEnv('TRUST_PROXY_HOPS', '0');
    expect(requestLocalAIConfiguration(request())).toMatchObject({ provider: 'gemini', apiKey: headers['X-Nala-Local-AI-Key'], model: 'fixture-model' });
    expect(requestLocalAIConfiguration(request({}))).toBeUndefined();
    expect(localAIEnabled(request())).toBe(true);
  });
  it('bloqueia produção, exposição de rede, proxy e origem externa', () => {
    vi.stubEnv('NODE_ENV', 'production'); expect(() => requestLocalAIConfiguration(request())).toThrow();
    vi.stubEnv('NODE_ENV', 'test');
    for (const req of [request(headers, '192.168.1.2'), request(headers, '127.0.0.1', 'evil.example'), request(headers, '127.0.0.1', 'localhost:5180', 'https://evil.example')]) expect(() => requestLocalAIConfiguration(req)).toThrow();
    vi.stubEnv('HOST', '0.0.0.0'); expect(() => requestLocalAIConfiguration(request())).toThrow();
    vi.stubEnv('HOST', '127.0.0.1'); vi.stubEnv('TRUST_PROXY_HOPS', '1'); expect(() => requestLocalAIConfiguration(request())).toThrow();
  });
  it('rejeita configuração incompleta, redirecionamento de provedores e injeção de cabeçalho sem ecoar valores', () => {
    vi.stubEnv('NODE_ENV', 'test');
    for (const value of [ { 'X-Nala-Local-AI-Key': 'provider-secret' }, { ...headers, 'X-Nala-Local-AI-Provider': 'unknown' }, { ...headers, 'X-Nala-Local-AI-URL': 'https://other.invalid/v1' }, { ...headers, 'X-Nala-Local-AI-Key': 'secret\r\nHeader: value' }]) {
      expect(() => requestLocalAIConfiguration(request(value))).toThrow('Confira o provedor');
    }
  });
  it('permite IA no próprio computador sem chave, mas não usa essa exceção para um provedor remoto', () => {
    const value = { 'X-Nala-Local-AI-Provider': 'compatible', 'X-Nala-Local-AI-Model': 'local-model', 'X-Nala-Local-AI-URL': 'http://127.0.0.1:11434/v1' };
    expect(requestLocalAIConfiguration(request(value))?.apiKey).toBe('');
    expect(() => requestLocalAIConfiguration(request({ ...value, 'X-Nala-Local-AI-URL': 'https://example.com/v1' }))).toThrow();
  });
});
