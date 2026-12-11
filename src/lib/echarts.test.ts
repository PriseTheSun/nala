import { describe, expect, it } from "vitest";
import { init, safeChartOption, type ChartPalette } from "./echarts";

const palette: ChartPalette = { text: "#222222", muted: "#666666", border: "#dddddd", surface: "#ffffff",
  light: "#eeeeee", income: "#205d48", expense: "#a51d36", warning: "#946a20", categories: ["#a51d36", "#b55d26"] };

describe("Motor global Apache ECharts", () => {
  it("força tooltips sem HTML, descrição acessível e gráficos sem animação", () => {
    const option = safeChartOption({ animation: true, tooltip: { renderMode: "html", confine: false } }, palette, "Descrição do gráfico");
    expect(option.animation).toBe(false);
    expect(option.tooltip).toMatchObject({ renderMode: "richText", confine: true });
    expect(option.aria).toMatchObject({ enabled: true, label: { description: "Descrição do gráfico" } });
  });
  it("renderiza dados e rótulos como SVG sem interpretar HTML de registros", () => {
    const chart = init(null, undefined, { renderer: "svg", ssr: true, width: 320, height: 180 });
    try {
      chart.setOption(safeChartOption({ series: [{ type: "pie", radius: "50%",
        label: { show: true, position: "inside" },
        data: [{ name: '<img src=x onerror="alert(1)">', value: 75 }, { name: "Saúde", value: 25 }],
      }] }, palette, "Despesas por categoria"));
      const svg = chart.renderToSVGString();
      expect(svg).toContain("<svg");
      expect(svg).toContain("&lt;img");
      expect(svg).not.toMatch(/<img|<script|<foreignObject|NaN|Infinity/);
    } finally { chart.dispose(); }
  });
});
