import { useId, useState } from "react";
import { money } from "../lib/finance";
import { monthlyGoalScenario, type MonthlyGoalPlan } from "../lib/monthly-analysis";

const percent = (value: number, target: number) => {
  const result = value / target * 100;
  return result > 0 && result < .01 ? "menos de 0,01%" : `${result.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;
};

export function MonthlyGoalCharts({ plan }: { plan: MonthlyGoalPlan }) {
  const id = useId();
  const [share, setShare] = useState(plan.planning?.sharePercent ?? 100);
  const planning = plan.planning;
  return <section className="monthly-goal-charts" aria-labelledby={`${id}-title`}>
    <h3 id={`${id}-title`}>Planeje uma parte para suas metas</h3>
    {planning ? <>
      <dl className="monthly-saving-summary">
        <div><dt>Restante previsto no mês</dt><dd>{money(planning.forecastAmount)}</dd></div>
        <div><dt>Receitas ainda a receber</dt><dd>{money(planning.pendingIncome)}</dd></div>
      </dl>
      <p className="monthly-saving-calculation">Receitas previstas {money(planning.income)} − despesas previstas {money(planning.expense)}{plan.recordedContributions > 0 ? ` − aportes já registrados ${money(plan.recordedContributions)}` : ""}. Valores negativos não geram uma sugestão de aporte.</p>
      {planning.pendingIncome > 0 && <p className="monthly-saving-condition">O planejamento abaixo depende da confirmação das receitas. Considerando apenas o que já foi recebido e todas as despesas registradas, a referência para poupar é {money(plan.referenceAmount)}.</p>}
      <div className="monthly-saving-control">
        <label htmlFor={`${id}-share`}>Percentual para simular <output htmlFor={`${id}-share`}>{share}%</output></label>
        <input id={`${id}-share`} type="range" min={0} max={100} step={1} value={share}
          disabled={!planning.forecastAmount} onChange={(event) => setShare(Number(event.target.value))}
          aria-describedby={`${id}-share-hint`} />
        <p id={`${id}-share-hint`}>O exemplo começa em {planning.sharePercent}%. Ajuste a parcela que deseja simular; isso não registra um aporte.</p>
      </div>
    </> : <p className="monthly-saving-condition">Esta versão considera apenas receitas recebidas. Use Atualizar análise para incluir um planejamento condicionado às receitas a receber.</p>}
    {plan.scenarios.map((goal, index) => {
      const scenario = monthlyGoalScenario(plan, goal, share);
      const scale = Math.max(goal.saved, scenario.after);
      return <figure key={goal.id} aria-labelledby={`${id}-${index}`}>
        <figcaption id={`${id}-${index}`}><strong>{goal.name}</strong><span>Objetivo {money(goal.target)}</span></figcaption>
        {scenario.contribution > 0 ? <div className="monthly-saving-suggestion" aria-live="polite">
          <p>{scenario.conditional ? "Se as receitas previstas se confirmarem, uma opção é separar " : "Após conferir suas demais obrigações, uma opção é separar "}<strong>{money(scenario.contribution)}</strong> para esta meta.</p>
          <p>Restariam <strong>{money(scenario.unallocated)}</strong> do resultado previsto fora da meta, para outras necessidades. É uma simulação, não saldo disponível.</p>
        </div> : <p className="monthly-saving-condition">{goal.remaining === 0 ? "O valor registrado já alcança esta meta. Nenhum novo aporte foi simulado." : planning && share === 0 ? "Você selecionou 0%: nenhum valor foi separado nesta simulação." : planning ? "As receitas previstas não superam as despesas e os aportes registrados. Revise os lançamentos antes de definir quanto poupar." : "Não havia margem com as receitas recebidas nesta versão. Atualize a análise para consultar o cenário previsto."}</p>}
        {scale > 0 ? <>
          <p className="monthly-goal-chart-scale">Comparação em reais · escala de {money(0)} a {money(scale)}</p>
          <dl className="monthly-goal-chart-series">
            <div className="monthly-goal-chart-row">
              <dt>Já reservado</dt><dd>{money(goal.saved)}</dd>
              <div className="monthly-goal-chart-track" aria-hidden="true"><span style={{ width: `${goal.saved / scale * 100}%` }} /></div>
            </div>
            <div className="monthly-goal-chart-row monthly-goal-chart-scenario">
              <dt>Após o aporte simulado</dt><dd>{money(scenario.after)}</dd>
              <div className="monthly-goal-chart-track" aria-hidden="true"><span style={{ width: `${scenario.after / scale * 100}%` }} /></div>
            </div>
          </dl>
        </> : <p className="monthly-goal-chart-empty">Ainda não há valor reservado ou aporte neste cenário para comparar.</p>}
        <dl className="monthly-goal-chart-progress">
          <div><dt>Progresso da meta</dt><dd>{percent(goal.saved, goal.target)} → <strong>{percent(scenario.after, goal.target)}</strong></dd></div>
          <div><dt>Faltaria após o aporte</dt><dd>{money(Math.max(0, goal.target - scenario.after))}</dd></div>
        </dl>
      </figure>;
    })}
    <div className="monthly-goal-chart-note">
      <p>As barras comparam valores em reais; o percentual abaixo mostra o avanço em relação ao objetivo completo. Sem juros ou previsão de rendimento.</p>
      {plan.scenarios.length > 1 && <p>Escolha entre os cenários: eles usam o mesmo restante previsto e não devem ser somados.</p>}
    </div>
  </section>;
}
