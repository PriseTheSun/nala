import { EChart } from "./EChart";
import { compactMoney, money } from "../lib/finance";
import type { ChartPalette } from "../lib/echarts";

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

export function BarComparison({ items, label, colors }: {
  items: ChartItem[]; label: string;
  colors?: (palette: ChartPalette, index: number) => string;
}) {
  return <EChart height={Math.max(90, items.length * 38 + 28)} label={`${label}. ${items.map(item => `${item.label}: ${money(item.value)}`).join(". ")}`}
    option={(palette, width) => ({
      tooltip: { trigger: "item", valueFormatter: value => money(Number(value)) },
      grid: { top: 4, bottom: 6, left: width < 400 ? 100 : 130, right: 62 },
      xAxis: { type: "value", min: 0, show: false },
      yAxis: { type: "category", inverse: true, data: items.map(item => item.label),
        axisLine: { show: false }, axisTick: { show: false },
        axisLabel: { color: palette.muted, width: width < 400 ? 90 : 120, overflow: "truncate", fontSize: 11 },
      },
      series: [{ type: "bar", barWidth: 12,
        data: items.map((item, index) => ({ value: item.value, itemStyle: { color: colors?.(palette, index) || palette.categories[index % palette.categories.length], borderRadius: 3 } })),
        label: { show: true, position: "right", color: palette.text, fontSize: 11, formatter: params => compactMoney(Number(params.value)) },
        emphasis: { disabled: true },
      }],
    })} />;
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
