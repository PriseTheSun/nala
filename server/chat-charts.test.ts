import { describe, expect, it } from "vitest";
import { buildChatCharts } from "./chat-charts";
import { parseChatResponse } from "./chat-actions";
import { conversationMessages } from "./chat";
import { createSeed } from "../src/lib/seed";
import type { ChatChartRequest } from "../src/lib/chat-charts";

const month = "2026-12";
const capturedAt = "2026-12-11T12:00:00.000Z";
const request = (source: ChatChartRequest["source"], type: ChatChartRequest["type"] = "bar", goalNames: string[] = []) => ({ source, type, goalNames });
function fixture() {
  const state = createSeed();
  state.transactions = [{ id: "private-tx", kind: "expense", description: "Mercado", category: "Alimentação", amount: 20000, date: "2026-12-01", status: "paid" }];
  state.recurrences = [{ id: "private-rule", kind: "expense", description: "Aluguel", category: "Moradia", amount: 100000, firstDate: "2026-01-01" }];
  state.goals = [{ id: "private-goal", name: "Comprar casa", target: 45000000, saved: 0, deadline: "2034-12-01", color: "#205d48", icon: "Home", contributions: [] }];
  return state;
}

describe("Gráficos confiáveis nas respostas do chat", () => {
  it("calcula metas exclusivamente a partir dos registros, incluindo progresso zero", () => {
    const state = fixture();
    const before = structuredClone(state);
    const charts = buildChatCharts(state, month, [request("goals", "bar", ["Comprar casa"])], true, "", capturedAt);
    expect(charts).toEqual([{ source: "goals", type: "bar", capturedAt, totalCount: 1,
      goals: [{ name: "Comprar casa", target: 45000000, saved: 0, deadline: "2034-12-01" }],
    }]);
    expect(state).toEqual(before);
    state.goals[0].saved = 100000;
    expect(charts[0]).toMatchObject({ goals: [{ saved: 0 }] });
    expect(buildChatCharts(state, month, [request("goals")])[0]).toMatchObject({ goals: [{ saved: 100000 }] });
  });

  it("não resolve nomes de outras contas, limita metas e não duplica gráficos", () => {
    const state = fixture();
    expect(buildChatCharts(state, month, [request("goals", "bar", ["Meta de outra pessoa"])])).toEqual([]);
    state.goals = Array.from({ length: 5 }, (_, index) => ({ ...state.goals[0], id: `g-${index}`, name: `Meta ${index}` }));
    const charts = buildChatCharts(state, month, [request("goals"), request("goals")]);
    expect(charts).toHaveLength(1);
    expect(charts[0]).toMatchObject({ totalCount: 5, goals: [{ name: "Meta 0" }, { name: "Meta 1" }, { name: "Meta 2" }] });
  });

  it("agrupa todas as despesas ativas do mês sem perder valores nas fatias menores", () => {
    const state = fixture();
    const sample = state.transactions[0];
    state.transactions = Array.from({ length: 8 }, (_, index) => ({ ...sample, id: `tx-${index}`, category: `Categoria ${index}`, amount: (index + 1) * 1000 }));
    state.transactions.push(
      { ...sample, id: "canceled", status: "canceled", amount: 900000 },
      { ...sample, id: "other-month", date: "2027-01-01", amount: 900000 },
      { ...sample, id: "income", kind: "income", amount: 900000 },
      { ...sample, id: "invoice", kind: "invoice_payment", amount: 900000 },
      { ...sample, id: "transfer", kind: "transfer", amount: 900000 },
    );
    const chart = buildChatCharts(state, month, [request("expenses_by_category", "pie")])[0];
    if (chart.source === "goals") throw new Error("Fonte incorreta");
    expect(chart.items).toHaveLength(6);
    expect(chart.items[0]).toEqual({ label: "Categoria 7", value: 8000 });
    expect(chart.items.at(-1)).toEqual({ label: "Demais categorias", value: 6000 });
    expect(chart.items.reduce((total, item) => total + item.value, 0)).toBe(36000);
    expect(chart.month).toBe(month);
    expect(chart.type).toBe("bar");
  });

  it("aceita apenas a fonte da IA e escolhe pizza para poucas partes relevantes", () => {
    const state = fixture();
    state.transactions.push({ ...state.transactions[0], id: "second", category: "Saúde", amount: 10000 });
    const parsed = parseChatResponse(JSON.stringify({ answer: "Confira", draft: null, suggestions: [],
      charts: [{ source: "expenses_by_category", goalNames: [] }] }));
    expect(buildChatCharts(state, month, parsed.charts)[0]).toMatchObject({ type: "pie" });
    expect(buildChatCharts(state, month, [request("expenses_by_category", "bar")])[0]).toMatchObject({ type: "pie" });
  });

  it("compara receitas e despesas em barras, preservando o zero e sem chamar a soma de saldo", () => {
    const chart = buildChatCharts(fixture(), month, [request("income_expense", "pie")])[0];
    expect(chart).toMatchObject({ type: "bar", items: [{ label: "Receitas", value: 0 }, { label: "Despesas", value: 20000 }] });
  });

  it("usa regras de despesas recorrentes iniciadas no mês, sem duplicar lançamentos ou somar receitas", () => {
    const state = fixture();
    state.recurrences.push(
      { ...state.recurrences[0], id: "future", firstDate: "2027-01-01" },
      { ...state.recurrences[0], id: "income", kind: "income", amount: 500000 },
    );
    expect(buildChatCharts(state, month, [request("recurring_expenses")])[0])
      .toMatchObject({ items: [{ label: "Moradia", value: 100000 }] });
  });

  it("omite gráficos quando faltam registros ou os detalhes foram recusados", () => {
    const state = fixture();
    expect(buildChatCharts(state, month, [request("goals"), request("income_expense")], false)).toEqual([]);
    state.transactions = []; state.recurrences = []; state.goals = [];
    for (const source of ["goals", "expenses_by_category", "income_expense", "recurring_expenses"] as const)
      expect(buildChatCharts(state, month, [request(source)])).toEqual([]);
  });

  it("remove credenciais e identificadores dos retratos gerados pelo servidor", () => {
    const state = fixture();
    const secret = "fixture-provider-key";
    state.goals[0].name = `Reserva ${secret}`;
    state.transactions[0].category = `Categoria ${secret}`;
    const charts = buildChatCharts(state, month, [request("goals"), request("expenses_by_category")], true, secret);
    expect(JSON.stringify(charts)).toContain("[segredo removido]");
    expect(JSON.stringify(charts)).not.toContain(secret);
    expect(JSON.stringify(charts)).not.toContain("private-");
  });

  it("trata nomes de categorias como dados, sem usar o protótipo de objetos", () => {
    const state = fixture();
    state.transactions[0].category = "__proto__";
    expect(buildChatCharts(state, month, [request("expenses_by_category")])[0])
      .toMatchObject({ items: [{ label: "__proto__", value: 20000 }] });
  });

  it("rejeita números, URLs, código, fontes arbitrárias e listas excessivas vindas do modelo", () => {
    const valid = request("goals");
    for (const charts of [
      [{ ...valid, values: [999999] }], [{ ...valid, url: "https://example.invalid/chart" }],
      [{ ...valid, html: "<svg onload=alert(1)>" }], [{ ...valid, source: "sql" }],
      [{ ...valid, goalNames: Array(4).fill("Meta") }], Array(3).fill(valid),
    ]) expect(() => parseChatResponse(JSON.stringify({ answer: "Confira", draft: null, suggestions: [], charts }))).toThrow();
    expect(parseChatResponse(JSON.stringify({ answer: "Resposta antiga", draft: null, suggestions: [] })).charts).toEqual([]);
  });

  it("mantém os gráficos no histórico salvo sem reenviar os números antigos à IA", () => {
    const charts = buildChatCharts(fixture(), month, [request("goals")]);
    const turn = { question: "Minhas metas", answer: "Confira seu progresso", month,
      interaction: { charts, draft: null, suggestions: [], applied: { recordId: "receipt", route: "/metas", at: capturedAt } },
    };
    const messages = conversationMessages([turn]);
    expect(JSON.parse(messages[1].content).interaction).toEqual({ draft: null, suggestions: [], applied: turn.interaction.applied });
    expect(messages[1].content).not.toContain("45000000");
    expect(turn.interaction.charts).toEqual(charts);
  });
});
