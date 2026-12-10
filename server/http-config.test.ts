import { describe, expect, it } from "vitest";
import { httpConfiguration } from "./http-config";

describe("Configuração HTTP de implantação", () => {
  it("mantém desenvolvimento restrito ao loopback", () => {
    const config = httpConfiguration({});
    expect(config.host).toBe("127.0.0.1");
    expect(config.proxyHops).toBe(0);
    expect(config.allowedOrigins.has("http://127.0.0.1:5180")).toBe(true);
  });
  it("aceita somente a origem HTTPS configurada em produção", () => {
    const config = httpConfiguration({ NODE_ENV: "production", APP_ORIGIN: "https://nala.logichouse.io", HOST: "0.0.0.0", TRUST_PROXY_HOPS: "1" });
    expect([...config.allowedOrigins]).toEqual(["https://nala.logichouse.io"]);
    expect(config.host).toBe("0.0.0.0");
    expect(config.proxyHops).toBe(1);
  });
  it.each([undefined, "http://nala.logichouse.io", "https://nala.logichouse.io/path", "https://nala.logichouse.io/"])("rejeita origem de produção inválida: %s", (APP_ORIGIN) => {
    expect(() => httpConfiguration({ NODE_ENV: "production", APP_ORIGIN })).toThrow();
  });
  it.each(["true", "-1", "1.5"])("não permite confiança irrestrita no proxy: %s", (TRUST_PROXY_HOPS) => {
    expect(() => httpConfiguration({ TRUST_PROXY_HOPS })).toThrow();
  });
});
