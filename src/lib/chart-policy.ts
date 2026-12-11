/** Pies work for a few meaningful parts of a total; bars compare the rest. */
export function distributionChartType(items: readonly { value: number }[]): "bar" | "pie" {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  return items.length >= 2 && items.length <= 5 && total > 0 &&
    items.every(item => Number.isFinite(item.value) && item.value / total >= 0.05)
    ? "pie" : "bar";
}
