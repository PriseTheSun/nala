import { useState } from "react";
import { Link } from "react-router-dom";
import { AIChat } from "../components/AIChat";
import {
  SlidersHorizontal,
  TrendingUp,
  Wallet,
  ArrowDownLeft,
  Download,
  CircleHelp,
  ArrowUpRight,
} from "lucide-react";
import { useStore } from "../lib/store";
import {
  money,
  monthSummary,
  movementProjection,
  monthLabel,
  categoryTotals,
  monthTransactions,
  transactionsCsv,
  exportFile,
  sum,
} from "../lib/finance";
import { Button, Empty, Metric, PageHeading, Panel } from "../components/ui";
import { CashChart, CategoryChart } from "../components/Charts";
export function CashFlow() {
  const { state, month, setMonth } = useStore();
  const [period, setPeriod] = useState(1);
  const data = movementProjection(state, month, period);
  const income = sum(data, (d) => d.income), expense = sum(data, (d) => d.expense);
  const count = sum(data, (d) => d.transactionCount);
  return <>
    <PageHeading title="Fluxo de caixa" description={`Movimentações a partir de ${monthLabel(month)}, organizadas pelo vencimento.`}
      action={<select className="cashflow-period" aria-label="Período do fluxo de caixa" value={period} onChange={(e) => setPeriod(Number(e.target.value))}>
        <option value={1}>Mês selecionado</option><option value={3}>3 meses</option><option value={6}>6 meses</option><option value={12}>12 meses</option>
      </select>} />
    <div className="metrics-grid three">
      <Metric label="Entradas do período" value={money(income)} tone="metric-income" detail={`${money(sum(data, (d) => d.paidIncome))} recebidos · ${money(sum(data, (d) => d.pendingIncome))} a receber`} icon={<ArrowDownLeft size={18} />} />
      <Metric label="Saídas do período" value={money(expense)} tone="metric-expense" detail={`${money(sum(data, (d) => d.paidExpense))} pagos · ${money(sum(data, (d) => d.pendingExpense))} a pagar`} icon={<ArrowUpRight size={18} />} />
      <Metric label="Resultado do período" value={money(income - expense)} tone={income < expense ? "metric-expense" : income > expense ? "metric-income" : ""} detail={`${count} lançamentos registrados`} icon={<TrendingUp size={18} />} />
    </div>
    <Panel title="Entradas e saídas registradas" description="Os mesmos valores de Movimentações, agrupados por mês.">
      {count ? <CashChart data={data} /> : <Empty title="Nenhuma movimentação neste período" description="Cadastre receitas e despesas para acompanhar o fluxo." action={<Link to="/movimentacoes" className="button button-outline">Abrir Movimentações</Link>} />}
    </Panel>
    <Panel title="Conferência por mês" description="Abra os lançamentos de cada mês para consultar ou ajustar os registros.">
      <div className="table-scroll"><table><thead><tr><th>Mês</th><th>Receitas</th><th>Despesas</th><th>Resultado confirmado</th><th>Resultado previsto</th><th>Acumulado no período</th><th><span className="sr-only">Lançamentos</span></th></tr></thead>
        <tbody>{data.map((d) => <tr key={d.month}>
          <td className="capitalize">{monthLabel(d.month)}</td>
          <td className="text-green">{money(d.income)}</td><td className="text-red">{money(d.expense)}</td>
          <td className={d.confirmedResult < 0 ? "text-red" : "text-green"}>{money(d.confirmedResult)}</td>
          <td className={d.result < 0 ? "text-red" : "text-green"}>{money(d.result)}</td>
          <td className={d.balance < 0 ? "text-red" : "text-green"}>{money(d.balance)}</td>
          <td><Link className="text-link" to="/movimentacoes" onClick={() => setMonth(d.month)} aria-label={`Ver lançamentos de ${monthLabel(d.month)}`}>{d.transactionCount} lançamentos</Link></td>
        </tr>)}</tbody></table></div>
    </Panel>
    <div className="notice"><CircleHelp size={18} /><span>Resultado confirmado considera receitas recebidas e despesas pagas do mês de vencimento. O previsto inclui os lançamentos pendentes. O acumulado começa em zero no início deste período e não representa saldo bancário. Cancelamentos, transferências e pagamentos de faturas antigas não duplicam receitas ou despesas. Meses sem lançamentos têm valor zero.</span></div>
  </>;
}
export function Reports() {
  const { state, month } = useStore(),
    summary = monthSummary(state, month),
    categories = categoryTotals(state, month);
  return (
    <>
      <PageHeading
        title="Relatórios financeiros"
        description="Transforme seus movimentos em uma visão mais clara."
        action={
          <Button
            variant="outline"
            onClick={() =>
              exportFile(
                `nala-relatorio-${month}.csv`,
                transactionsCsv(monthTransactions(state, month)),
                "text/csv;charset=utf-8",
              )
            }
          >
            <Download size={17} />
            Exportar período
          </Button>
        }
      />
      <div className="metrics-grid three">
        <Metric
          label="Resultado do mês"
          tone={
            summary.result < 0
              ? "metric-expense"
              : summary.result > 0
                ? "metric-income"
                : ""
          }
          value={money(summary.result)}
          detail="Resultado por competência"
          icon={<Wallet size={18} />}
        />
        <Metric
          label="Taxa de sobra prevista"
          value={
            summary.income
              ? `${((summary.result / summary.income) * 100).toFixed(1)}%`
              : "—"
          }
          detail="Resultado em relação às receitas"
          icon={<TrendingUp size={18} />}
        />
        <Metric
          label="Despesas pendentes"
          tone="metric-expense"
          value={money(summary.expense - summary.paidExpense)}
          detail="Compromissos ainda não confirmados"
          icon={<SlidersHorizontal size={18} />}
        />
      </div>
      <div className="dashboard-charts">
        <Panel
          title="Receitas e despesas registradas"
          description="Seis meses a partir do período selecionado, com os lançamentos atuais."
        >
          <CashChart data={movementProjection(state, month, 6)} />
        </Panel>
        <Panel
          title="Distribuição das despesas"
          description="Participação de cada categoria."
        >
          <CategoryChart data={categories} />
        </Panel>
      </div>
      <Panel title="Detalhamento por categoria">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Categoria</th>
                <th>Valor comprometido</th>
                <th>Participação nas despesas</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.name}>
                  <td>{c.name}</td>
                  <td className="text-red">{money(c.value)}</td>
                  <td>
                    {((c.value / Math.max(1, summary.expense)) * 100).toFixed(
                      1,
                    )}
                    %
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!categories.length && <Empty title="Sem despesas neste período" />}
        </div>
      </Panel>
    </>
  );
}
export function Guidance() {
  return <AIChat />;
}
