import { describe, expect, it, vi } from "vitest";
import { createSeed } from "../src/lib/seed";
import { monthlyAnalysisGuardrail } from "../src/lib/ai-settings";
import { analyzeMonth } from "./monthly-analysis";

describe("Análise mensal no servidor", () => {
  it("envia o mês, o modelo e as instruções atuais, sem dados bancários", async () => {
    const state = createSeed();
    state.transactions = [{ id: "1", description: "Privado", kind: "income", amount: 123456,
      category: "Salário", date: "2026-12-01", status: "paid" }];
    state.guardrails = [{ ...monthlyAnalysisGuardrail, content: "Instrução personalizada atual." }];
    state.ai.model = "gpt-4.1";
    const request = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ choices: [{ message: {
      content: JSON.stringify({ summary: "Resumo de teste", observations: ["Observação"], nextSteps: ["Próximo passo"] }),
    } }] }), { status: 200 }));
    const result = await analyzeMonth(state, "2026-12", "test-key", request);
    const body = JSON.parse(String(request.mock.calls[0][1]?.body));
    const context = JSON.parse(body.messages[1].content);
    expect(body.model).toBe("gpt-4.1");
    expect(context.financialData.totals.income).toBe(123456);
    expect(context.featureInstruction.text).toBe("Instrução personalizada atual.");
    expect(JSON.stringify(context)).not.toContain('"accounts"');
    expect(JSON.stringify(context)).not.toContain('"cards"');
    expect(result).toMatchObject({ month: "2026-12", transactionCount: 1, summary: "Resumo de teste" });
  });
  it("não consulta a IA para um mês vazio e não apresenta respostas inválidas como análise", async () => {
    const state = createSeed(); state.transactions = [];
    const request = vi.fn<typeof fetch>();
    await expect(analyzeMonth(state, "2026-12", "test-key", request)).rejects.toThrow(/Cadastre/);
    expect(request).not.toHaveBeenCalled();
    state.transactions = [{ id: "1", description: "Teste", kind: "expense", amount: 1,
      category: "Impostos", date: "2026-12-01", status: "planned" }];
    request.mockResolvedValue(new Response(JSON.stringify({ choices: [{ message: { content: "Não é JSON" } }] }), { status: 200 }));
    await expect(analyzeMonth(state, "2026-12", "test-key", request)).rejects.toThrow(/inválida/);
  });
});
