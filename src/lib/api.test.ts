import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
  vi.useRealTimers();
});

it("encerra a aba no prazo absoluto da sessão mesmo sem novas requisições", async () => {
  vi.useFakeTimers();
  const reload = vi.fn(), style = { visibility: 'visible' };
  vi.stubGlobal('document', { documentElement: { style } });
  vi.stubGlobal('location', { hostname: 'localhost', reload });
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({}, { headers: { 'X-Nala-Session-Expires': new Date(Date.now() + 45 * 60000).toISOString() } })));
  const { api, bindDocumentUser } = await import('./api');
  const { setLocalAIKey, localAIKeyStatus } = await import('./local-ai-key');
  bindDocumentUser('pessoa-a'); setLocalAIKey('sk-' + 'fixture'.repeat(6));
  await api('/state');
  vi.advanceTimersByTime(45 * 60000 - 1); expect(reload).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1); expect(reload).toHaveBeenCalledOnce();
  expect(style.visibility).toBe('hidden'); expect(localAIKeyStatus().configured).toBe(false);
});

it("bloqueia o documento quando o cookie muda de titular durante uma requisição", async () => {
  const reload = vi.fn();
  const style = { visibility: "visible" };
  vi.stubGlobal("document", { documentElement: { style } });
  vi.stubGlobal("location", { reload });
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(Response.json({}, { status: 412 }));
  vi.stubGlobal("fetch", fetchMock);
  const { api, bindDocumentUser } = await import("./api");
  bindDocumentUser("pessoa-a");
  await expect(api("/state")).rejects.toThrow();
  const request = fetchMock.mock.calls[0][1]!;
  expect(new Headers(request.headers).get("X-Nala-User")).toBe("pessoa-a");
  expect(request.signal?.aborted).toBe(true);
  expect(style.visibility).toBe("hidden");
  expect(reload).toHaveBeenCalledOnce();
});

it('envia a configuração local completa apenas às consultas de IA, inclusive sem chave no localhost', async () => {
  vi.stubGlobal('location', { hostname: 'localhost' });
  const fetchMock = vi.fn<typeof fetch>().mockImplementation(async () => Response.json({}));
  vi.stubGlobal('fetch', fetchMock);
  const { api } = await import('./api');
  const { setLocalAIKey } = await import('./local-ai-key');
  setLocalAIKey({ provider: 'compatible', apiKey: '', model: 'local-model', baseUrl: 'http://localhost:11434/v1', format: 'prompt' });
  await api('/ai/chat', { method: 'POST', body: '{}' });
  const local = new Headers(fetchMock.mock.calls[0][1]?.headers);
  expect(local.get('X-Nala-Local-AI-Provider')).toBe('compatible');
  expect(local.get('X-Nala-Local-AI-Model')).toBe('local-model');
  expect(local.get('X-Nala-Local-AI-URL')).toBe('http://localhost:11434/v1');
  expect(local.get('X-Nala-Local-AI-Format')).toBe('prompt');
  expect(local.has('X-Nala-Local-AI-Key')).toBe(false);
  await api('/state', { headers: { 'X-Nala-Local-AI-Key': 'unwanted-key', 'X-Nala-Local-AI-Provider': 'gemini' } });
  const plain = new Headers(fetchMock.mock.calls[1][1]?.headers);
  expect([...plain.keys()].some(name => name.startsWith('x-nala-local-ai-'))).toBe(false);
  const { clearLocalAIKey } = await import('./local-ai-key'); clearLocalAIKey();
});

it('restringe a chave de descoberta ao catálogo local, sem ativá-la ou colocá-la no corpo', async () => {
  vi.stubGlobal('location', { hostname: 'localhost' });
  const fetchMock = vi.fn<typeof fetch>().mockImplementation(async () => Response.json({ models: [] }));
  vi.stubGlobal('fetch', fetchMock);
  const { api } = await import('./api');
  const { localAIKeyStatus } = await import('./local-ai-key');
  const localAICredentials = { provider: 'gemini' as const, apiKey: 'provider-fixture-key', baseUrl: '', format: 'json' as const };
  await api('/ai/local-models', { localAICredentials });
  const options = fetchMock.mock.calls[0][1]!;
  expect(options).not.toHaveProperty('localAICredentials'); expect(options.body).toBeUndefined();
  const headers = new Headers(options.headers);
  expect(headers.get('X-Nala-Local-AI-Key')).toBe(localAICredentials.apiKey);
  expect(headers.has('X-Nala-Local-AI-Model')).toBe(false);
  expect(localAIKeyStatus().configured).toBe(false);
  await expect(api('/state', { localAICredentials })).rejects.toThrow();
  await expect(api('/ai/local-models', { method: 'POST', localAICredentials })).rejects.toThrow();
  vi.stubGlobal('location', { hostname: 'nala.example' });
  await expect(api('/ai/local-models', { localAICredentials })).rejects.toThrow();
  expect(fetchMock).toHaveBeenCalledOnce();
});
