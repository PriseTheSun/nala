import { describe, expect, it, vi } from "vitest";
import { captureRegistrationLink } from "./registration-link";

describe("Link de confirmação", () => {
  it("retira o token da URL preservando o estado do roteador", () => {
    const history = { state: { key: "page" }, replaceState: vi.fn() };
    const token = "a".repeat(64);
    expect(captureRegistrationLink({ pathname: "/cadastro/verificar", hash: `#token=${token}` }, history)).toBe(token);
    expect(history.replaceState).toHaveBeenCalledWith(history.state, "", "/cadastro/verificar");
  });
  it("rejeita links incompletos e limpa fragmentos malformados", () => {
    for (const hash of ["", "#token=abc", "#token=" + "a".repeat(65), "#token=<script>"]) {
      const history = { state: null, replaceState: vi.fn() };
      expect(captureRegistrationLink({ pathname: "/cadastro/verificar", hash }, history)).toBeNull();
      expect(history.replaceState).toHaveBeenCalled();
    }
  });
  it("não interpreta fragmentos em outras páginas", () => {
    const history = { state: null, replaceState: vi.fn() };
    expect(captureRegistrationLink({ pathname: "/", hash: "#token=" + "a".repeat(64) }, history)).toBeNull();
    expect(history.replaceState).not.toHaveBeenCalled();
  });
});
