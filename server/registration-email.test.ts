import { describe, expect, it, vi } from "vitest";
import { registrationEmailConfiguration, sendRegistrationEmail } from "./registration-email";

const key = "re_" + "x".repeat(40);
const env = { NODE_ENV: "production", APP_ORIGIN: "https://nala.example", RESEND_API_KEY: key, REGISTRATION_EMAIL_FROM: "noreply@nala.example" };
describe("Envio da confirmação de e-mail", () => {
  it("exige provedor, remetente válido e origem HTTPS fixa em produção", () => {
    for (const override of [{ RESEND_API_KEY: "" }, { REGISTRATION_EMAIL_FROM: "x\r\nBcc: victim@example.com" },
      { APP_ORIGIN: "http://nala.example" }, { APP_ORIGIN: "https://nala.example/path" },
      { APP_ORIGIN: "https://user:password@nala.example" }, { APP_ORIGIN: "" }]) {
      expect(() => registrationEmailConfiguration({ ...env, ...override })).toThrow("Não foi possível enviar");
    }
    expect(registrationEmailConfiguration(env).origin).toBe("https://nala.example");
  });
  it("restringe HTTP de desenvolvimento a loopback", () => {
    expect(registrationEmailConfiguration({ ...env, NODE_ENV: "test", APP_ORIGIN: "http://127.0.0.1:5180" }).origin).toBe("http://127.0.0.1:5180");
    expect(() => registrationEmailConfiguration({ ...env, NODE_ENV: "test", APP_ORIGIN: "http://untrusted.example" })).toThrow();
  });
  it("envia o segredo apenas ao provedor fixo, sem redirecionamentos, e usa fragmento no link", async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ id: "test" }));
    const token = "a".repeat(64);
    await sendRegistrationEmail(" Test@EXAMPLE.com ", token, registrationEmailConfiguration(env), request);
    const [url, options] = request.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(options?.redirect).toBe("error");
    expect(options?.signal).toBeInstanceOf(AbortSignal);
    expect(options?.headers).toMatchObject({ Authorization: `Bearer ${key}` });
    const body = JSON.parse(String(options?.body));
    expect(body.to).toEqual(["test@example.com"]);
    expect(body.text).toContain(`https://nala.example/cadastro/verificar#token=${token}`);
    expect(body.html).toContain(`#token=${token}`);
    expect(String(options?.body)).not.toContain(key);
    expect(String(options?.body)).not.toContain("?token=");
  });
  it("não revela dados recebidos do provedor nem exceções de rede", async () => {
    for (const request of [vi.fn<typeof fetch>().mockResolvedValue(Response.json({ message: key }, { status: 401 })),
      vi.fn<typeof fetch>().mockRejectedValue(new Error(`secret ${key}`))]) {
      await expect(sendRegistrationEmail("test@example.com", "a".repeat(64), registrationEmailConfiguration(env), request))
        .rejects.toMatchObject({ message: "Não foi possível enviar o e-mail agora. Tente novamente mais tarde." });
    }
  });
});
