import { useState } from "react";
import { AIChat } from "../components/AIChat";
import {
  SlidersHorizontal,
  TrendingUp,
  Wallet,
  ArrowDownLeft,
  Download,
  CircleHelp,
} from "lucide-react";
import { useStore } from "../lib/store";
import {
  money,
  monthSummary,
  projection,
  categoryTotals,
  monthTransactions,
  transactionsCsv,
  exportFile,
  sum,
} from "../lib/finance";
import { Button, Empty, Metric, PageHeading, Panel } from "../components/ui";
import { CashChart, CategoryChart } from "../components/Charts";
export function CashFlow() {
  const { state, month } = useStore(),
    [period, setPeriod] = useState(6);
  const data = projection(state, month, period);
  return (
    <>
      <PageHeading
        title="Projeção de fluxo de caixa"
        description="Enxergue os próximos meses antes de fazer novos planos."
        action={
          <select
            aria-label="Horizonte da projeção"
            value={period}
            onChange={(e) => setPeriod(Number(e.target.value))}
          >
            <option value={3}>Próximos 3 meses</option>
            <option value={6}>Próximos 6 meses</option>
            <option value={12}>Próximos 12 meses</option>
          </select>
        }
      />
      <div className="metrics-grid three">
        <Metric
          label="Saldo ao fim do período"
          value={money(data.at(-1)?.balance || 0)}
          detail="Estimativa pelos compromissos cadastrados"
          icon={<Wallet size={18} />}
        />
        <Metric
          label="Receitas do período"
          value={money(sum(data, (d) => d.income))}
          detail="Inclui parcelas e recorrências"
          icon={<ArrowDownLeft size={18} />}
        />
        <Metric
          label="Menor saldo projetado"
          value={money(Math.min(...data.map((d) => d.balance)))}
          detail="Observe os meses que pedem atenção"
          icon={<TrendingUp size={18} />}
        />
      </div>
      <Panel
        title="Seu saldo ao longo do tempo"
        description="Saldos iniciais, movimentos confirmados e compromissos previstos."
      >
        <CashChart data={data} projected />
      </Panel>
      <Panel>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Mês</th>
                <th>Receitas</th>
                <th>Despesas</th>
                <th>Resultado</th>
                <th>Saldo projetado</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.month}>
                  <td className="capitalize">
                    {d.name} {d.month.slice(0, 4)}
                  </td>
                  <td>{money(d.income)}</td>
                  <td>{money(d.expense)}</td>
                  <td className={d.result < 0 ? "text-red" : "text-green"}>
                    {money(d.result)}
                  </td>
                  <td>
                    <strong>{money(d.balance)}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <div className="notice">
        <CircleHelp size={18} />
        As projeções usam os lançamentos cadastrados. Gastos variáveis não
        cadastrados e rendimentos futuros não são estimados. Compras no cartão
        entram no caixa pela fatura, sem duplicar pagamentos.
      </div>
    </>
  );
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
                `financefy-relatorio-${month}.csv`,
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
          value={money(summary.expense - summary.paidExpense)}
          detail="Compromissos ainda não confirmados"
          icon={<SlidersHorizontal size={18} />}
        />
      </div>
      <div className="dashboard-charts">
        <Panel
          title="Receitas e despesas projetadas"
          description="Próximos seis meses com os registros atuais."
        >
          <CashChart data={projection(state, month, 6)} />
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
                  <td>{money(c.value)}</td>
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
