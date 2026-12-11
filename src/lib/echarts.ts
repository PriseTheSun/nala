import { init, use, type ComposeOption } from "echarts/core";
import { BarChart, LineChart, PieChart, type BarSeriesOption, type LineSeriesOption, type PieSeriesOption } from "echarts/charts";
import { AriaComponent, GridComponent, TooltipComponent, type AriaComponentOption, type GridComponentOption, type TooltipComponentOption } from "echarts/components";
import { SVGRenderer } from "echarts/renderers";

// The only chart engine in the app. No runtime scripts, remote assets or plugins.
use([BarChart, LineChart, PieChart, GridComponent, TooltipComponent, AriaComponent, SVGRenderer]);
export { init };
export type ChartOption = ComposeOption<BarSeriesOption | LineSeriesOption | PieSeriesOption | GridComponentOption | TooltipComponentOption | AriaComponentOption>;
export type ChartPalette = {
  text: string; muted: string; border: string; surface: string; light: string;
  income: string; expense: string; warning: string; categories: string[];
};
export function chartPalette(): ChartPalette {
  const styles = getComputedStyle(document.documentElement);
  const color = (name: string) => styles.getPropertyValue(`--${name}`).trim();
  return { text: color("text"), muted: color("muted"), border: color("border"),
    surface: color("surface"), light: color("light"), income: color("income"),
    expense: color("expense"), warning: color("warning"),
    categories: Array.from({ length: 9 }, (_, index) => color(`expense-category-${index + 1}`)),
  };
}

/** Options are authored in code; financial records supply only labels/numbers. */
export function safeChartOption(option: ChartOption, palette: ChartPalette, description: string): ChartOption {
  const tooltip = Array.isArray(option.tooltip) ? option.tooltip[0] : option.tooltip;
  return {
    ...option,
    animation: false,
    textStyle: { fontFamily: "Montserrat, sans-serif", color: palette.text, fontSize: 12 },
    aria: { enabled: true, label: { enabled: true, description } },
    tooltip: {
      backgroundColor: palette.surface, borderColor: palette.border, borderWidth: 1,
      textStyle: { color: palette.text, fontFamily: "Montserrat, sans-serif", fontSize: 12 },
      ...tooltip,
      // Never render names/categories as HTML, including on touch tooltips.
      renderMode: "richText", confine: true,
    },
  };
}
