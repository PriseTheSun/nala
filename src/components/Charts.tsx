import { money, compactMoney, monthLabel } from "../lib/finance";
import { categoryColors } from "../lib/model";
import { distributionChartType } from "../lib/chart-policy";
import type { ChartPalette } from "../lib/echarts";
import { EChart } from "./EChart";
import { BarComparison, DistributionPie } from "./FinancialCharts";

const categoryColor = (name: string) => Object.hasOwn(categoryColors, name) ? categoryColors[name] : "var(--expense-category-9)";

type TimelinePoint = { name: string; month?: string; income?: number | null; expense?: number | null; balance?: number | null };

export function TimelineChart({ data, mode = "bar", label }: {
  data: TimelinePoint[]; mode?: "bar" | "line" | "area"; label: string;
}) {
  const series = mode === "area" ? [{ key: "balance" as const, name: "Saldo projetado", tone: "income" as const }]
    : [{ key: "income" as const, name: "Receitas", tone: "income" as const }, { key: "expense" as const, name: "Despesas", tone: "expense" as const }];
  const description = `${label}. ${data.map(row => `${row.month ? monthLabel(row.month) : row.name}: ${series.map(item => `${item.name} ${row[item.key] == null ? "sem registros" : money(row[item.key]!)}`).join(", ")}`).join(". ")}`;
  return <EChart label={description} option={(palette, width) => ({
    grid: { top: 16, right: 12, bottom: 32, left: width < 400 ? 48 : 58 },
    tooltip: { trigger: "axis", valueFormatter: value => value == null ? "Sem registros" : money(Number(value)) },
    xAxis: { type: "category", data: data.map(row => row.month ? monthLabel(row.month) : row.name),
      boundaryGap: mode === "bar", axisLine: { show: false }, axisTick: { show: false },
      axisLabel: { color: palette.muted, fontSize: 11, hideOverlap: true, showMinLabel: true, showMaxLabel: true, formatter: (_, index) => data[index].name },
    },
    yAxis: { type: "value", min: mode === "area" ? undefined : 0, splitNumber: 4,
      axisLabel: { color: palette.muted, fontSize: 11, formatter: compactMoney },
      splitLine: { lineStyle: { color: palette.border, type: "dashed" } },
    },
    series: series.map(item => mode === "bar" ? {
      type: "bar", name: item.name, data: data.map(row => row[item.key] ?? null), barMaxWidth: 22,
      itemStyle: { color: palette[item.tone], borderRadius: [4, 4, 0, 0] },
    } : {
      type: "line", name: item.name, data: data.map(row => row[item.key] ?? null),
      connectNulls: false, smooth: false, symbol: "circle", symbolSize: mode === "line" ? 7 : 4,
      itemStyle: { color: palette[item.tone] },
      lineStyle: { color: palette[item.tone], width: 2.5, type: item.key === "expense" ? "dashed" : "solid" },
      ...(mode === "area" ? { areaStyle: { color: palette.income, opacity: 0.12 } } : {}),
    }),
  })} />;
}

export function CashChart({ data, projected = false, showLegend = true }: {
  data: TimelinePoint[]; projected?: boolean; showLegend?: boolean;
}) {
  return <>
    {!projected && showLegend && <div className="chart-legend chart-series-legend" aria-label="Legenda do gráfico">
      <span><i className="income-dot" />Receitas</span><span><i className="expense-dot" />Despesas</span>
    </div>}
    <div className="chart"><TimelineChart data={data} mode={projected ? "area" : "bar"}
      label={projected ? "Projeção do saldo mensal" : "Receitas e despesas mensais"} /></div>
  </>;
}

export function CategoryChart({ data }: { data: { name: string; value: number }[] }) {
  const items = data.filter(item => item.value > 0).map(item => ({ label: item.name, value: item.value }));
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const type = distributionChartType(items);
  const color = (palette: ChartPalette, index: number) => {
    const token = categoryColor(items[index].label);
    if (token === "var(--expense)") return palette.expense;
    const match = token?.match(/category-(\d+)/);
    return palette.categories[match ? Number(match[1]) - 1 : 8];
  };
  if (!items.length) return <div className="empty"><p>Sem despesas registradas neste mês.</p></div>;
  return <>
    {type === "pie" ? <div className="donut-wrap">
      <DistributionPie items={items} label="Despesas por categoria" colors={color} />
      <div className="donut-center"><small>Despesas do mês</small><b className="sensitive text-red">{money(total)}</b></div>
    </div> : <BarComparison items={items} label="Despesas por categoria" colors={color} showShare />}
    {type === "pie" && <div className="category-legend">
      {items.map(item => <div key={item.label}>
        <span><i style={{ background: categoryColor(item.label) }} />{item.label}</span>
        <b>{Math.round(item.value / total * 100)}%</b>
      </div>)}
    </div>}
  </>;
}
