import { EChart } from "./EChart";
import { money } from "../lib/finance";
import type { ChartPalette } from "../lib/echarts";
import "./FinancialCharts.css";

export type ChartItem = { label: string; value: number };
type Color = "income" | "expense" | "warning" | "muted";

export function ProgressChart({ value, label, tone = "income", height = 10 }: {
  value: number; label: string; tone?: Color; height?: number | string;
}) {
  const percent = Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0;
  return <EChart label={label} decorative height={height} option={palette => ({
    tooltip: { show: false }, grid: { top: 0, bottom: 0, left: 0, right: 0 },
    xAxis: { type: "value", min: 0, max: 100, show: false },
    yAxis: { type: "category", data: [label], show: false },
    series: [{ type: "bar", data: [percent], barWidth: "100%", silent: true,
      showBackground: true, backgroundStyle: { color: palette.light, borderRadius: 4 },
      itemStyle: { color: palette[tone], borderRadius: 4 }, emphasis: { disabled: true },
    }],
  })} />;
}

export function BarComparison({ items, label, colors, showShare = false, showTotal = false }: {
  items: ChartItem[]; label: string; showShare?: boolean; showTotal?: boolean;
  colors?: (palette: ChartPalette, index: number) => string;
}) {
  const maximum = Math.max(1, ...items.map(item => item.value));
  const total = items.reduce((sum, item) => sum + item.value, 0);
  return <dl className={`comparison-bars${showShare ? " comparison-bars-with-share" : ""}`} aria-label={label}>
    {items.map((item, index) => {
      const share = total ? item.value / total * 100 : 0;
      return <div className="comparison-bar-row" key={index}>
        <dt>{item.label}</dt>
        <dd className="comparison-bar-value sensitive">{money(item.value)}</dd>
        {showShare && <dd className="comparison-bar-share">{share > 0 && share < 0.1 ? "<0,1%" : `${share.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`}</dd>}
        <dd className="comparison-bar-plot" aria-hidden="true">
          <EChart height={12} label={item.label} decorative option={palette => ({
            tooltip: { show: false }, grid: { top: 0, bottom: 0, left: 0, right: 0 },
            // Every row uses the same monetary scale, even when its label wraps.
            xAxis: { type: "value", min: 0, max: maximum, show: false },
            yAxis: { type: "category", data: [item.label], show: false },
            series: [{ type: "bar", data: [item.value], barWidth: 12, silent: true,
              itemStyle: { color: colors?.(palette, index) || palette.categories[index % palette.categories.length], borderRadius: 4 },
              emphasis: { disabled: true },
            }],
          })} />
        </dd>
      </div>;
    })}
    {showTotal && <div className="comparison-bar-row comparison-bar-total">
      <dt>Total</dt><dd className="comparison-bar-value sensitive">{money(total)}</dd>
    </div>}
  </dl>;
}

export function DistributionPie({ items, label, height = 180, colors }: {
  items: ChartItem[]; label: string; height?: number;
  colors?: (palette: ChartPalette, index: number) => string;
}) {
  return <EChart height={height} label={`${label}. ${items.map(item => `${item.label}: ${money(item.value)}`).join(". ")}`}
    option={palette => ({
      tooltip: { trigger: "item", valueFormatter: value => money(Number(value)) },
      series: [{ type: "pie", radius: ["60%", "88%"], center: ["50%", "50%"],
        stillShowZeroSum: false, label: { show: false }, labelLine: { show: false },
        selectedMode: false, emphasis: { scale: false },
        data: items.map((item, index) => ({ name: item.label, value: item.value,
          itemStyle: { color: colors?.(palette, index) || palette.categories[index % palette.categories.length], borderColor: palette.surface, borderWidth: 2 },
        })),
      }],
    })} />;
}
