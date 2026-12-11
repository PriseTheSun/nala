import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearLocalAIKey, localAIKeyForRequest, localAIKeyStatus, setLocalAIKey } from './local-ai-key';
const key = 'sk-' + 'fixture'.repeat(6);
afterEach(() => { clearLocalAIKey(); vi.unstubAllGlobals(); vi.useRealTimers(); });
describe('Credencial temporária da aba', () => {
  it('não toca em armazenamento persistente e restringe as rotas e métodos', () => {
    const storage = { setItem: vi.fn(), getItem: vi.fn() };
    vi.stubGlobal('localStorage', storage); vi.stubGlobal('sessionStorage', storage);
    vi.stubGlobal('location', { hostname: 'localhost' });
    setLocalAIKey(key);
    expect(localAIKeyForRequest('/ai/chat', 'POST')).toBe(key);
    expect(localAIKeyForRequest('/ai/models')).toBe(key);
    for (const path of ['/state', '/notifications', '/ai/conversations', '/ai/local-key', '/ai/monthly-analysis/2026-12', 'https://other.invalid/ai/chat']) expect(localAIKeyForRequest(path)).toBeUndefined();
    expect(localAIKeyForRequest('/ai/chat', 'GET')).toBeUndefined();
    expect(JSON.stringify(localAIKeyStatus())).not.toContain(key);
    expect(storage.setItem).not.toHaveBeenCalled(); expect(storage.getItem).not.toHaveBeenCalled();
    vi.stubGlobal('location', { hostname: 'nala.example' });
    expect(localAIKeyForRequest('/ai/chat', 'POST')).toBeUndefined();
  });
  it('expira em 45 minutos e permite remoção antecipada', () => {
    vi.useFakeTimers(); vi.stubGlobal('location', { hostname: '127.0.0.1' });
    setLocalAIKey(key); vi.advanceTimersByTime(45 * 60000 - 1);
    expect(localAIKeyStatus().configured).toBe(true);
    vi.advanceTimersByTime(1); expect(localAIKeyStatus().configured).toBe(false);
    setLocalAIKey(key); clearLocalAIKey(); expect(localAIKeyForRequest('/ai/chat', 'POST')).toBeUndefined();
  });
});

it('guarda provedor/modelo só na aba e permite tokens sem prefixo OpenAI', () => {
  vi.stubGlobal('location', { hostname: 'localhost' });
  const apiKey = 'AIza-provider-fixture';
  setLocalAIKey({ provider: 'gemini', apiKey, model: 'gemini-fixture', baseUrl: '', format: 'json' });
  expect(localAIKeyStatus()).toMatchObject({ provider: 'gemini', model: 'gemini-fixture', configured: true });
  expect(JSON.stringify(localAIKeyStatus())).not.toContain(apiKey);
  expect(localAIKeyForRequest('/ai/chat', 'POST')).toBe(apiKey);
});

it('troca o modelo sem persistir nem renovar o prazo da chave e remove o catálogo ao expirar', async () => {
  vi.useFakeTimers(); vi.stubGlobal('location', { hostname: 'localhost' });
  const { localAIModels, selectLocalAIModel } = await import('./local-ai-key');
  setLocalAIKey({ provider: 'gemini', apiKey: key, model: 'gemini-a', baseUrl: '', format: 'json' }, [{ id: 'gemini-a', name: 'A' }, { id: 'gemini-b', name: 'B' }]);
  const deadline = localAIKeyStatus().expiresAt;
  vi.advanceTimersByTime(44 * 60000);
  selectLocalAIModel('gemini-b');
  expect(localAIKeyStatus()).toMatchObject({ model: 'gemini-b', expiresAt: deadline });
  expect(localAIKeyForRequest('/ai/chat', 'POST')).toBe(key);
  expect(() => selectLocalAIModel('unavailable')).toThrow();
  localAIModels()[0].id = 'mutated'; expect(localAIModels()[0].id).toBe('gemini-a');
  vi.advanceTimersByTime(60000);
  expect(localAIModels()).toEqual([]); expect(localAIKeyStatus().configured).toBe(false);
});
