import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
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
