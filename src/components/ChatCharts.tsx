import { useId } from "react";
import { chatChartPresentation, chatChartsSchema, type ChatChart } from "../lib/chat-charts";
import { BarComparison, DistributionPie, ProgressChart } from "./FinancialCharts";
import { money, monthLabel } from "../lib/finance";
import "./ChatCharts.css";

const colors = Array.from({ length: 6 }, (_, index) => `var(--expense-category-${index + 1})`);
const percent = (value: number, total: number) => {
  const percentage = total ? value / total * 100 : 0;
  return percentage > 0 && percentage < 0.1 ? "menos de 0,1%" : `${percentage.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
};
const titles = {
  expenses_by_category: "Onde estão seus gastos",
  income_expense: "Receitas e despesas",
  recurring_expenses: "Despesas recorrentes",
};

function GoalChart({ chart }: { chart: Extract<ChatChart, { source: "goals" }> }) {
  return <div className="chat-goal-list">
    {chart.goals.map((goal, index) => {
      const progress = Math.min(goal.saved / goal.target, 1);
      const remaining = Math.max(0, goal.target - goal.saved);
      return <div className="chat-goal" key={index}>
        <div className="chat-goal-heading">
          <strong>{goal.name}</strong>
          <span>{percent(Math.min(goal.saved, goal.target), goal.target)} concluído</span>
        </div>
        <div className="chat-goal-track" role="progressbar" aria-label={`Progresso de ${goal.name}`}
          aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress * 100}
          aria-valuetext={`${money(goal.saved)} guardados de ${money(goal.target)}`}>
          <ProgressChart value={progress * 100} label={`Progresso de ${goal.name}`} />
        </div>
        <dl className="chat-goal-values">
          <div><dt>Guardado</dt><dd>{money(goal.saved)}</dd></div>
          <div><dt>Falta</dt><dd>{money(remaining)}</dd></div>
          <div><dt>Objetivo</dt><dd>{money(goal.target)}</dd></div>
        </dl>
        <p className="chat-chart-hint">{remaining === 0 ? "Objetivo alcançado · " : ""}Prazo {goal.deadline.split("-").reverse().join("/")}</p>
      </div>;
    })}
    {chart.totalCount > chart.goals.length && <p className="chat-chart-hint">{chart.goals.length} de {chart.totalCount} metas exibidas nesta resposta.</p>}
  </div>;
}

function FinancialChart({ chart }: { chart: Exclude<ChatChart, { source: "goals" }> }) {
  const type = chatChartPresentation(chart.source, chart.items);
  const total = chart.items.reduce((sum, item) => sum + item.value, 0);
  const comparison = chart.source === "income_expense";
  const color = (index: number) => comparison ? index === 0 ? "var(--income)" : "var(--expense)" : colors[index];
  return <>
    <div className={`chat-chart-data${type === "pie" ? " chat-chart-data-pie" : ""}`} data-chart-kind={type}>
      {type === "pie" ? <><div className="chat-chart-pie">
        <DistributionPie items={chart.items} label={titles[chart.source]} />
        <span>Distribuição<br />dos gastos</span>
      </div>
      <dl className="chat-chart-series">
        {chart.items.map((item, index) => <div className="chat-chart-row" key={index}>
          <dt><i style={{ background: color(index) }} aria-hidden="true" />{item.label}</dt>
          <dd className="chat-chart-value sensitive"><strong>{money(item.value)}</strong></dd>
          <dd className="chat-chart-share">{percent(item.value, total)}</dd>
        </div>)}
        <div className="chat-chart-row chat-chart-total">
          <dt>Total</dt><dd className="chat-chart-value sensitive"><strong>{money(total)}</strong></dd>
        </div>
      </dl>
      </> : <BarComparison items={chart.items} label={titles[chart.source]} showShare={!comparison} showTotal={!comparison}
        colors={comparison ? (palette, index) => index === 0 ? palette.income : palette.expense : undefined} />}
    </div>
    <p className="chat-chart-hint">{chart.source === "recurring_expenses"
      ? "Regras mensais com início até o mês selecionado, agrupadas por categoria. Não somar aos lançamentos gerados."
      : "Valores previstos no mês: incluem registros confirmados e pendentes. Não representam saldo disponível."}</p>
  </>;
}

export function ChatCharts({ charts }: { charts: unknown }) {
  const id = useId();
  const result = chatChartsSchema.safeParse(charts);
  if (!result.success || !result.data.length) return null;
  return <div className="chat-charts">
    {result.data.map((chart, index) => <figure className="chat-chart" key={`${chart.source}-${chart.capturedAt}-${index}`}
      aria-labelledby={`${id}-${index}`}>
      <figcaption id={`${id}-${index}`}>
        <strong>{chart.source === "goals" ? "Progresso das metas" : titles[chart.source]}</strong>
        <span>{chart.source === "goals" ? "Metas financeiras" : monthLabel(chart.month)}</span>
      </figcaption>
      {chart.source === "goals" ? <GoalChart chart={chart} /> : <FinancialChart chart={chart} />}
      <p className="chat-chart-snapshot">Registros na resposta de {new Date(chart.capturedAt).toLocaleDateString("pt-BR")}</p>
    </figure>)}
  </div>;
}
