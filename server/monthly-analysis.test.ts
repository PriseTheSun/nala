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
      content: JSON.stringify({ summary: "Resumo de teste", observations: ["Observação"], nextSteps: ["Próximo passo"], goalIds: [] }),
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
  it("atende ao pedido de gráficos com metas autenticadas e valores calculados, relendo a instrução", async () => {
    const state = createSeed();
    state.transactions = [
      { id: "income", description: "Receita", kind: "income", amount: 500000, category: "Salário", date: "2026-12-01", status: "paid" },
      { id: "expense", description: "Despesa", kind: "expense", amount: 200000, category: "Moradia", date: "2026-12-01", status: "planned" },
    ];
    state.goals = [{ id: "goal", name: "Minha meta", target: 500000, saved: 100000,
      deadline: "2027-06-01", icon: "target", color: "#205d48", contributions: [] }];
    state.guardrails = [{ ...monthlyAnalysisGuardrail, content: "Mostre gráficos e sugira poupar para minha meta." }];
    const request = vi.fn<typeof fetch>().mockImplementation(async () => new Response(JSON.stringify({ choices: [{ message: {
      content: JSON.stringify({ summary: "Resumo", observations: [], nextSteps: ["Conferir as obrigações antes de poupar."], goalIds: ["goal"] }),
    } }] }), { status: 200 }));
    const result = await analyzeMonth(state, "2026-12", "test-key", request, "2026-12-01");
    const context = JSON.parse(JSON.parse(String(request.mock.calls[0][1]?.body)).messages[1].content);
    expect(context.financialData.goalContext.goals[0]).toMatchObject({ id: "goal", saved: 100000, target: 500000 });
    expect(context.featureInstruction.text).toMatch(/Mostre gráficos/);
    expect(result.goalPlan).toMatchObject({ referenceAmount: 300000,
      planning: { forecastAmount: 300000, sharePercent: 10 },
      scenarios: [{ id: "goal", possibleContribution: 30000, possibleSaved: 130000 }] });
    state.guardrails[0].content = "Minha instrução revisada.";
    await analyzeMonth(state, "2026-12", "test-key", request);
    const updated = JSON.parse(JSON.parse(String(request.mock.calls[1][1]?.body)).messages[1].content);
    expect(updated.featureInstruction.text).toBe("Minha instrução revisada.");
  });
  it.each([["foreign-goal"], ["emergency", "emergency"]])("rejeita metas inventadas ou duplicadas: %j", async (...ids) => {
    const state = createSeed();
    state.transactions = [{ id: "1", description: "Receita", kind: "income", amount: 10000,
      category: "Salário", date: "2026-12-01", status: "paid" }];
    const request = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ choices: [{ message: {
      content: JSON.stringify({ summary: "Resumo", observations: [], nextSteps: [], goalIds: ids }),
    } }] }), { status: 200 }));
    await expect(analyzeMonth(state, "2026-12", "test-key", request)).rejects.toThrow(/inválida|não faz parte/);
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
