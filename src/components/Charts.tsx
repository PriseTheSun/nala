import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { money, compactMoney } from "../lib/finance";
import { categoryColors } from "../lib/model";
const tooltip = {
  borderRadius: 10,
  border: "1px solid var(--border)",
  background: "var(--surface)",
  color: "var(--text)",
  fontSize: 12,
  boxShadow: "0 6px 24px #173d3010",
};
export function CashChart({
  data,
  projected = false,
  showLegend = true,
}: {
  data: { name: string; income?: number; expense?: number; balance?: number }[];
  projected?: boolean;
  showLegend?: boolean;
}) {
  return (
    <>
      {!projected && showLegend && (
        <div
          className="chart-legend chart-series-legend"
          aria-label="Legenda do gráfico"
        >
          <span>
            <i className="income-dot" />
            Receitas
          </span>
          <span>
            <i className="expense-dot" />
            Despesas
          </span>
        </div>
      )}
      <div
        className="chart"
        role="img"
        aria-label={
          projected ? "Projeção do saldo mensal" : "Receitas e despesas mensais"
        }
      >
        <ResponsiveContainer width="100%" height="100%">
          {projected ? (
            <AreaChart
              data={data}
              margin={{ top: 15, right: 8, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="green-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor="var(--income)"
                    stopOpacity={0.22}
                  />
                  <stop
                    offset="100%"
                    stopColor="var(--income)"
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid
                vertical={false}
                stroke="var(--border)"
                strokeDasharray="4 4"
              />
              <XAxis
                dataKey="name"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: "var(--muted)" }}
                dy={10}
              />
              <YAxis
                tickFormatter={compactMoney}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "var(--muted)" }}
                width={48}
              />
              <Tooltip
                formatter={(v) => money(Number(v))}
                contentStyle={tooltip}
              />
              <Area
                isAnimationActive={false}
                name="Saldo projetado"
                type="monotone"
                dataKey="balance"
                stroke="var(--income)"
                strokeWidth={2.5}
                fill="url(#green-fill)"
              />
            </AreaChart>
          ) : (
            <BarChart
              data={data}
              barGap={5}
              margin={{ top: 15, right: 8, left: 0, bottom: 0 }}
            >
              <CartesianGrid
                vertical={false}
                stroke="var(--border)"
                strokeDasharray="4 4"
              />
              <XAxis
                dataKey="name"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: "var(--muted)" }}
                dy={10}
              />
              <YAxis
                tickFormatter={compactMoney}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "var(--muted)" }}
                width={48}
              />
              <Tooltip
                cursor={{ fill: "var(--light)" }}
                formatter={(v) => money(Number(v))}
                contentStyle={tooltip}
              />
              <Bar
                isAnimationActive={false}
                dataKey="income"
                name="Receitas"
                fill="var(--income)"
                radius={[4, 4, 0, 0]}
                maxBarSize={22}
              />
              <Bar
                isAnimationActive={false}
                dataKey="expense"
                name="Despesas"
                fill="var(--expense)"
                radius={[4, 4, 0, 0]}
                maxBarSize={22}
              />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </>
  );
}
export function CategoryChart({
  data,
}: {
  data: { name: string; value: number }[];
}) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <>
      <div className="donut-wrap">
        <div className="donut-center">
          <small>Despesas do mês</small>
          <b className="sensitive text-red">{money(total)}</b>
        </div>
        <ResponsiveContainer width="100%" height={180}>
          <PieChart>
            <Pie
              isAnimationActive={false}
              data={data.length ? data : [{ name: "Sem despesas", value: 1 }]}
              innerRadius={66}
              outerRadius={82}
              paddingAngle={2}
              dataKey="value"
              stroke="none"
            >
              {(data.length ? data : [{ name: "Outros", value: 1 }]).map(
                (d) => (
                  <Cell
                    key={d.name}
                    fill={
                      data.length
                        ? categoryColors[d.name] || "var(--expense-category-9)"
                        : "var(--border)"
                    }
                  />
                ),
              )}
            </Pie>
            <Tooltip
              formatter={(v) => money(Number(v))}
              contentStyle={tooltip}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="category-legend">
        {data.slice(0, 4).map((c) => (
          <div key={c.name}>
            <span>
              <i
                style={{
                  background:
                    categoryColors[c.name] || "var(--expense-category-9)",
                }}
              />
              {c.name}
            </span>
            <b>{total ? Math.round((c.value / total) * 100) : 0}%</b>
          </div>
        ))}
      </div>
    </>
  );
}
