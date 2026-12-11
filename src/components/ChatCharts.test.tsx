import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ChatCharts } from "./ChatCharts";
import { money } from "../lib/finance";

const goalChart = {
  source: "goals", type: "bar", capturedAt: "2026-12-11T12:00:00.000Z", totalCount: 1,
  goals: [{ name: "Comprar casa", target: 45000000, saved: 0, deadline: "2034-12-01" }],
};
describe("Gráficos do chat", () => {
  it("mostra o progresso zero real com valores legíveis e descrição acessível", () => {
    const html = renderToStaticMarkup(<ChatCharts charts={[goalChart]} />);
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-valuenow="0"');
    expect(html).toContain('data-chart-library="apache-echarts"');
    expect(html).toContain("0% concluído");
    expect(html).toContain(money(45000000));
    expect(html).toContain("Guardado"); expect(html).toContain("Falta");
    expect(html).not.toMatch(/NaN|Infinity/);
  });
  it("limita a barra a 100% sem esconder o valor realmente guardado", () => {
    const html = renderToStaticMarkup(<ChatCharts charts={[{ ...goalChart, goals: [{ ...goalChart.goals[0], saved: 50000000 }] }]} />);
    expect(html).toContain('aria-valuenow="100"');
    expect(html).toContain(money(50000000));
    expect(html).toContain("Objetivo alcançado");
  });
  it("escapa nomes de registros e ignora snapshots inválidos sem comprometer a resposta", () => {
    const name = '<img src=x onerror="alert(1)">';
    const html = renderToStaticMarkup(<ChatCharts charts={[{ ...goalChart, goals: [{ ...goalChart.goals[0], name }] }]} />);
    expect(html).toContain("&lt;img");
    expect(html).not.toContain("<img");
    for (const charts of [undefined, null, [], [{ ...goalChart, url: "https://example.invalid" }], [{ ...goalChart, goals: [{ ...goalChart.goals[0], target: 0 }] }]])
      expect(renderToStaticMarkup(<ChatCharts charts={charts} />)).toBe("");
  });
  it("escolhe um único formato pelo conteúdo, inclusive no histórico, sem seletor", () => {
    const chart = { source: "expenses_by_category", type: "bar", month: "2026-12",
      capturedAt: goalChart.capturedAt, items: [{ label: "Moradia", value: 60000 }, { label: "Alimentação", value: 40000 }] };
    const pie = renderToStaticMarkup(<ChatCharts charts={[chart]} />);
    expect(pie).toContain('data-chart-kind="pie"');
    expect(pie.match(/data-chart-library=/g)).toHaveLength(1);
    expect(pie).not.toContain("<button");
    const bars = renderToStaticMarkup(<ChatCharts charts={[{ ...chart, source: "recurring_expenses", type: "pie" }]} />);
    expect(bars).toContain('data-chart-kind="bar"');
    expect(bars.match(/<dl/g)).toHaveLength(1);
    expect(bars).not.toContain('class="chat-chart-series"');
    expect(bars).not.toContain("<button");
  });
});
