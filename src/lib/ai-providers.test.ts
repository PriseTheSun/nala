import { describe, expect, it, vi, afterEach } from 'vitest';
import { detectAIProvider, localAICredentialsSchema } from './ai-providers';

afterEach(() => vi.unstubAllGlobals());
describe('Identificação local do provedor pelo token', () => {
  it.each(['0123456789abcdef'.repeat(2), 'fixture9'.repeat(4)])('reconhece o formato DeepSeek sem consultar serviços ou persistir a chave', token => {
    const request = vi.fn(); const storage = { setItem: vi.fn(), getItem: vi.fn() };
    vi.stubGlobal('fetch', request); vi.stubGlobal('localStorage', storage); vi.stubGlobal('sessionStorage', storage);
    const apiKey = 'sk-' + token;
    const provider = detectAIProvider(`  ${apiKey}\n`);
    expect(provider).toBe('deepseek');
    expect(localAICredentialsSchema.parse({ provider, apiKey }).apiKey).toBe(apiKey);
    expect(request).not.toHaveBeenCalled(); expect(storage.setItem).not.toHaveBeenCalled(); expect(storage.getItem).not.toHaveBeenCalled();
  });
  it.each(['a'.repeat(31), 'a'.repeat(33), 'a'.repeat(48), 'A'.repeat(32), 'a'.repeat(31) + '_', 'a'.repeat(31) + '-', 'a'.repeat(31) + ' ', 'a'.repeat(32) + '\r\nHeader:value'])('não classifica qualquer chave sk- como DeepSeek', token => {
    expect(detectAIProvider('sk-' + token)).toBeUndefined();
  });
  it.each(['AQ.fixture_2026-abc', 'AQ.fixture_2026.signature', 'AIzaFixture_legacy'])('reconhece os formatos Google e preserva o token completo: %s', apiKey => {
    const provider = detectAIProvider(apiKey);
    expect(provider).toBe('gemini');
    expect(localAICredentialsSchema.parse({ provider, apiKey }).apiKey).toBe(apiKey);
  });
  it.each(['AQ', 'AQ.', 'AQtoken', 'AQ..fixture', 'AQ.fixture space', 'AQ.fixture\r\nHeader:value'])('não adivinha um token Google incompleto ou malformado', apiKey => {
    expect(detectAIProvider(apiKey)).toBeUndefined();
  });
  it.each([
    ['sk-proj-', 'openai'], ['sk-svcacct-', 'openai'], ['sk-ant-api03-', 'anthropic'],
    ['sk-or-v1-', 'openrouter'], ['gsk_', 'groq'], ['AIza', 'gemini'],
  ])('reconhece %s sem consultar serviços ou persistir a chave', (prefix, provider) => {
    const request = vi.fn(); const storage = { setItem: vi.fn(), getItem: vi.fn() };
    vi.stubGlobal('fetch', request); vi.stubGlobal('localStorage', storage); vi.stubGlobal('sessionStorage', storage);
    expect(detectAIProvider(`  ${prefix}fixture  `)).toBe(provider);
    expect(request).not.toHaveBeenCalled(); expect(storage.setItem).not.toHaveBeenCalled(); expect(storage.getItem).not.toHaveBeenCalled();
  });
  it.each(['sk-', 'sk-proj-', 'sk-' + 'b'.repeat(48), 'provider-fixture', 'Bearer sk-proj-fixture', 'sk-ant-admin01-fixture', 'sk-ant-oat01-fixture', 'sk-or-v2-fixture', 'sk-proj-fixture\r\nHeader:value', 'sk-proj-fixture more', ''])('exige escolha manual para um formato ambíguo, incompleto ou não suportado', key => {
    expect(detectAIProvider(key)).toBeUndefined();
  });
  it('não reconhece conteúdo parcial dentro de textos ou valores acima do limite', () => {
    expect(detectAIProvider(JSON.stringify({ apiKey: 'sk-proj-fixture' }))).toBeUndefined();
    expect(detectAIProvider('gsk_' + 'a'.repeat(4096))).toBeUndefined();
  });
  it('reconhece a assinatura específica de chaves OpenAI antigas sem adivinhar por comprimento', () => {
    expect(detectAIProvider('sk-' + 'a'.repeat(20) + 'T3BlbkFJ' + 'b'.repeat(20))).toBe('openai');
    expect(detectAIProvider('sk-' + 'a'.repeat(48))).toBeUndefined();
  });
});
