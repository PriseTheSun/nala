import { describe, expect, it, vi } from 'vitest';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { aiProviders, detectAIProvider, localAICredentialsSchema, type LocalAICredentials } from '../src/lib/ai-providers';
import { availableLocalModels } from './local-ai-models';
const credentials = (provider: LocalAICredentials['provider']): LocalAICredentials => ({ provider, apiKey: 'provider-fixture-key', baseUrl: provider === 'compatible' ? 'http://127.0.0.1:11434/v1' : '', format: 'json' });

describe('Catálogo de modelos da chave local', () => {
  it.each([200, 401])('consulta apenas DeepSeek após identificar o token, mesmo com HTTP %s', async status => {
    const apiKey = 'sk-' + 'fixture9'.repeat(4);
    const config = localAICredentialsSchema.parse({ provider: detectAIProvider(apiKey), apiKey });
    const request = vi.fn<typeof fetch>().mockResolvedValue(Response.json(status === 200
      ? { data: [{ id: 'deepseek-fixture', name: 'Modelo DeepSeek' }] }
      : { error: 'invalid key' }, { status }));
    if (status === 200) expect(await availableLocalModels(config, request)).toEqual({ models: [{ id: 'deepseek-fixture', name: 'Modelo DeepSeek' }] });
    else await expect(availableLocalModels(config, request)).rejects.toThrow('Confira a chave');
    expect(request).toHaveBeenCalledOnce();
    expect(request.mock.calls[0][0]).toBe('https://api.deepseek.com/models');
    expect(new Headers(request.mock.calls[0][1]?.headers).get('Authorization')).toBe(`Bearer ${apiKey}`);
  });
  it('preserva a chave Google AQ e consulta apenas o catálogo Gemini', async () => {
    const apiKey = 'AQ.fixture_2026.signature';
    const request = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ data: [{ id: 'gemini-fixture' }] }));
    expect(await availableLocalModels({ ...credentials('gemini'), apiKey }, request)).toEqual({ models: [{ id: 'gemini-fixture', name: 'gemini-fixture' }] });
    expect(request).toHaveBeenCalledOnce();
    expect(request.mock.calls[0][0]).toBe('https://generativelanguage.googleapis.com/v1beta/openai/models');
    expect(new Headers(request.mock.calls[0][1]?.headers).get('Authorization')).toBe(`Bearer ${apiKey}`);
  });
  it.each(aiProviders.map(item => item.id))('consulta o destino de %s sem enviar dados financeiros', async provider => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ data: [{ id: 'gpt-fixture', display_name: 'Modelo Teste' }, { id: 'text-embedding-fixture' }] }));
    expect(await availableLocalModels(credentials(provider), request)).toEqual({ models: [{ id: 'gpt-fixture', name: 'Modelo Teste' }] });
    const [url, options] = request.mock.calls[0];
    const base = provider === 'compatible' ? 'http://127.0.0.1:11434/v1' : aiProviders.find(p => p.id === provider)!.baseUrl;
    expect(url).toBe(base + '/models' + (provider === 'openrouter' ? '/user' : provider === 'anthropic' ? '?limit=1000' : ''));
    expect(options).toMatchObject({ method: 'GET', redirect: 'error', cache: 'no-store' });
    expect(options?.body).toBeUndefined();
    const headers = new Headers(options?.headers);
    expect(headers.get(provider === 'anthropic' ? 'x-api-key' : 'Authorization')).toBe(provider === 'anthropic' ? 'provider-fixture-key' : 'Bearer provider-fixture-key');
    expect(headers.has('cookie')).toBe(false);
  });
  it('mantém modelos instruct de chat, elimina duplicatas e modalidades incompatíveis', async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ data: [
      { id: 'llama/Instruct', name: 'Llama' }, { id: 'llama/Instruct', name: 'Llama' },
      { id: 'inactive', active: false }, { id: 'retired', lifecycle: 'retired' }, { id: 'other', architecture: { output_modalities: ['image'] } }, { id: 'bad id' },
    ] }));
    expect(await availableLocalModels(credentials('openrouter'), request)).toEqual({ models: [{ id: 'llama/Instruct', name: 'Llama' }] });
  });
  it('percorre a paginação do Claude sem aceitar URLs de redirecionamento do catálogo', async () => {
    const request = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ data: [{ id: 'claude-a' }], has_more: true, last_id: 'claude-a', next: 'https://evil.invalid' }))
      .mockResolvedValueOnce(Response.json({ data: [{ id: 'claude-b' }], has_more: false }));
    expect((await availableLocalModels(credentials('anthropic'), request)).models).toHaveLength(2);
    expect(request.mock.calls[1][0]).toBe('https://api.anthropic.com/v1/models?limit=1000&after_id=claude-a');
  });
  it.each([401, 403, 429, 500])('retorna erro seguro para HTTP %s, sem fallback', async status => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ error: 'provider-fixture-key private detail' }, { status }));
    await expect(availableLocalModels(credentials('gemini'), request)).rejects.toThrow(status === 401 || status === 403 ? 'Confira a chave' : 'Não foi possível carregar');
    expect(request).toHaveBeenCalledOnce();
  });
  it('não inventa modelos quando o catálogo está vazio ou malformado', async () => {
    for (const data of [{ data: [] }, { data: [{ id: 'text-embedding-fixture' }] }, { unexpected: true }]) {
      const request = vi.fn<typeof fetch>().mockResolvedValue(Response.json(data));
      await expect(availableLocalModels(credentials('openai'), request)).rejects.toThrow();
    }
  });
  it('consulta uma IA local sem chave usando GET e sem cookies', async () => {
    let received = false;
    const server = createServer((req, res) => {
      expect(req.method).toBe('GET'); expect(req.url).toBe('/v1/models');
      expect(req.headers.authorization).toBeUndefined(); expect(req.headers.cookie).toBeUndefined();
      received = true; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ data: [{ id: 'local-model' }] }));
    });
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    try {
      const config = { ...credentials('compatible'), apiKey: '', baseUrl: `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1` };
      expect(await availableLocalModels(config)).toEqual({ models: [{ id: 'local-model', name: 'local-model' }] });
      expect(received).toBe(true);
    } finally { await new Promise<void>(resolve => server.close(() => resolve())); }
  });
});
