import { AIChat } from "../components/AIChat";
import {
  SlidersHorizontal,
  TrendingUp,
  Wallet,
  Download,
} from "lucide-react";
import { useStore } from "../lib/store";
import { useSharedModule } from "../lib/use-shared-module";
import { combineReports, sharedReportCsv } from "../lib/sharing";
import {
  money,
  monthSummary,
  movementProjection,
  categoryTotals,
  monthTransactions,
  transactionsCsv,
  exportFile,
} from "../lib/finance";
import { Button, Empty, Metric, PageHeading, Panel } from "../components/ui";
import { CashChart, CategoryChart } from "../components/Charts";
import { MonthPicker } from "../components/MonthPicker";
export function Reports() {
  const { state, month } = useStore();
  const shared = useSharedModule('reports');
  const report = combineReports({ summary: monthSummary(state, month), categories: categoryTotals(state, month), projection: movementProjection(state, month, 6) }, shared.data);
  const { summary, categories } = report;
  const aggregateExport = !!(shared.data?.participants.length || shared.data?.projection.some(item => item.transactionCount));
  return (
    <div className="reports-page financial-page">
      <PageHeading
        title="Relatórios financeiros"
        description="Transforme seus movimentos em uma visão mais clara."
        action={
          <div className="dashboard-actions">
            <MonthPicker />
            <Button
              variant="outline"
              onClick={() =>
                exportFile(
                  `nala-relatorio-${month}.csv`,
                  aggregateExport ? sharedReportCsv(report) : transactionsCsv(monthTransactions(state, month)),
                  "text/csv;charset=utf-8",
                )
              }
            >
              <Download size={17} />
              {aggregateExport ? 'Exportar resumo' : 'Exportar período'}
            </Button>
          </div>
        }
      />
      {shared.error && <p className="sharing-feedback" role="alert">Não foi possível atualizar os relatórios compartilhados. Os valores abaixo consideram somente seus registros. <Button variant="ghost" onClick={() => void shared.refresh()}>Tentar novamente</Button></p>}
      {!!shared.data?.participants.length && <p className="sharing-feedback">Relatório com seus dados e os de {shared.data.participants.map(person => person.name).join(', ')}. O resumo e a exportação combinam totais e categorias, sem expor os lançamentos individuais deste módulo.</p>}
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
          <CashChart data={report.projection} />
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
          <table className="mobile-stacked-table" role="table" aria-label="Detalhamento por categoria">
            <thead>
              <tr>
                <th scope="col">Categoria</th>
                <th scope="col">Valor comprometido</th>
                <th scope="col">Participação nas despesas</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.name}>
                  <th scope="row">{c.name}</th>
                  <td className="text-red">
                    <span className="mobile-cell-label" aria-hidden="true">Valor comprometido</span>
                    <div className="mobile-cell-content">
                      <span className="report-value-tag sensitive">{money(c.value)}</span>
                    </div>
                  </td>
                  <td>
                    <span className="mobile-cell-label" aria-hidden="true">Participação nas despesas</span>
                    <div className="mobile-cell-content">
                      <span className="report-value-tag sensitive">
                        {((c.value / Math.max(1, summary.expense)) * 100).toFixed(1)}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!categories.length && <Empty title="Sem despesas neste período" />}
        </div>
      </Panel>
    </div>
  );
}
export function Guidance() {
  return <AIChat />;
}
