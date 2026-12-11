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
