import { useEffect, useRef } from "react";
import { chartPalette, init, safeChartOption, type ChartOption, type ChartPalette } from "../lib/echarts";

export function EChart({ option, label, height = "100%", className = "", decorative = false }: {
  option: (palette: ChartPalette, width: number) => ChartOption;
  label: string;
  height?: number | string;
  className?: string;
  decorative?: boolean;
}) {
  const element = useRef<HTMLDivElement>(null);
  const current = useRef({ option, label });
  current.current = { option, label };
  const refresh = useRef<() => void>(() => {});

  useEffect(() => {
    const node = element.current!;
    let chart: ReturnType<typeof init> | undefined;
    let frame = 0, disposed = false;
    const render = () => {
      if (disposed || !node.clientWidth || !node.clientHeight) return;
      const palette = chartPalette();
      chart ??= init(node, undefined, { renderer: "svg" });
      chart.resize();
      chart.setOption(safeChartOption(current.current.option(palette, node.clientWidth), palette, current.current.label), { notMerge: true });
      node.dataset.chartReady = "true";
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(render);
    };
    refresh.current = schedule;
    const observer = new ResizeObserver(schedule);
    observer.observe(node);
    const theme = new MutationObserver(schedule);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    void document.fonts.ready.then(() => { if (!disposed) schedule(); });
    schedule();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect(); theme.disconnect();
      chart?.dispose();
      delete node.dataset.chartReady;
    };
  }, []);
  useEffect(() => refresh.current(), [option, label]);

  return <div ref={element} className={`echart sensitive ${className}`} data-chart-library="apache-echarts"
    role={decorative ? undefined : "img"} aria-label={decorative ? undefined : label} aria-hidden={decorative || undefined}
    style={{ width: "100%", minWidth: 0, height }} />;
}
