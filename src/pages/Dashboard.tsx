import { Link } from "react-router-dom";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bot,
  Plus,
  CalendarDays,
} from "lucide-react";
import { MonthPicker } from "../components/MonthPicker";
import { useStore } from "../lib/store";
import {
  money,
  monthSummary,
  shiftMonth,
  monthLabel,
  categoryTotals,
  monthTransactions,
  formatDate,
  today,
} from "../lib/finance";
import {
  Button,
  Panel,
  Metric,
  PageHeading,
  TransactionIcon,
  Amount,
  Badge,
  Empty,
} from "../components/ui";
import { CashChart, CategoryChart } from "../components/Charts";
export function Dashboard({ onNew }: { onNew: () => void }) {
  const { state, month } = useStore();
  const summary = monthSummary(state, month),
    categories = categoryTotals(state, month);
  const history = Array.from({ length: 6 }, (_, i) => {
    const m = shiftMonth(month, i - 5);
    return { name: monthLabel(m, true), ...monthSummary(state, m) };
  });
  const recent = monthTransactions(state, month)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);
  const next = state.transactions
    .filter(
      (t) =>
        t.status === "planned" &&
        t.kind === "expense" &&
        t.date >= today(),
    )
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 3);
  return (
    <div className="dashboard-page financial-page">
      <PageHeading
        title={`Seu dinheiro, com mais clareza.`}
        description={`Olá, ${state.profile.name.split(" ")[0]}. Vamos cuidar dos seus próximos passos?`}
        action={
          <div className="dashboard-actions">
            <MonthPicker />
            <Button onClick={onNew}>
              <Plus size={17} />
              Novo lançamento
            </Button>
          </div>
        }
      />
      <div className="section-title">
        <h2>Seu resumo financeiro</h2>
        <span>Um olhar para o que importa</span>
      </div>
      <div className="metrics-grid two">
        <Metric
          label="Receitas do mês"
          tone="metric-income"
          value={money(summary.income)}
          icon={<ArrowDownLeft size={18} />}
        >
          <span className="text-green">{money(summary.paidIncome)}</span>{" "}
          recebidos
        </Metric>
        <Metric
          label="Despesas do mês"
          tone="metric-expense"
          value={money(summary.expense)}
          icon={<ArrowUpRight size={18} />}
        >
          <span>{money(summary.expense - summary.paidExpense)}</span> a pagar
        </Metric>
      </div>
      <div className="dashboard-charts">
        <Panel
          title="Fluxo financeiro"
          description="Cada mês, um passo na sua jornada."
          action={
            <div className="chart-legend">
              <span>
                <i className="income-dot" />
                Receitas
              </span>
              <span>
                <i className="expense-dot" />
                Despesas
              </span>
            </div>
          }
        >
          <CashChart data={history} showLegend={false} />
        </Panel>
        <Panel
          title="Para onde vai seu dinheiro"
          description="Despesas por categoria neste mês."
        >
          <CategoryChart data={categories} />
          {!categories.length && (
            <p className="muted text-center">Nenhuma despesa neste período.</p>
          )}
        </Panel>
      </div>
      <div className="nala-insight">
        <div className="sparkle-box">
          <Bot size={23} />
        </div>
        <div>
          <div className="insight-title">
            Um olhar da Nala <Badge tone="green">Para você</Badge>
          </div>
          <p>
            {summary.result < 0
              ? `Seu mês prevê ${money(-summary.result)} a mais em despesas do que receitas. Vamos explorar caminhos para equilibrar?`
              : `Seu resultado previsto é de ${money(summary.result)}. Confira seus compromissos antes de planejar o próximo objetivo.`}
          </p>
        </div>
        <Link to="/orientacao-financeira" className="button button-outline">
          Conversar com a Nala
        </Link>
      </div>
      <div className="dashboard-recent">
        <Panel
          title="Últimas movimentações"
          description="Os pequenos movimentos fazem a diferença."
          action={
            <Link className="text-link" to="/movimentacoes">
              Ver todas
            </Link>
          }
        >
          <div className="recent-list">
            {recent.map((t) => (
              <div className="recent-row" key={t.id}>
                <TransactionIcon transaction={t} />
                <div className="recent-description">
                  <strong>{t.description}</strong>
                  <small>
                    {t.category}
                    {t.installment
                      ? ` · ${t.installment}/${t.installments}`
                      : ""}
                  </small>
                </div>
                <span className="recent-date">{formatDate(t.date)}</span>
                <Amount transaction={t} />
              </div>
            ))}
            {!recent.length && (
              <Empty
                action={
                  <Button onClick={onNew}>Criar primeiro lançamento</Button>
                }
              />
            )}
          </div>
        </Panel>
      </div>
      <Panel
        title="No seu radar"
        description="Próximos compromissos cadastrados."
        action={
          <Link className="text-link" to="/movimentacoes?view=year">
            Ver visão anual
          </Link>
        }
      >
        <div className="upcoming-grid">
          {next.map((t) => (
            <div key={t.id} className="upcoming-item">
              <span className="calendar-icon">
                <CalendarDays size={20} />
              </span>
              <div>
                <strong>{t.description}</strong>
                <small>{formatDate(t.date)}</small>
              </div>
              <b className="sensitive text-red">{money(t.amount)}</b>
            </div>
          ))}
          {!next.length && (
            <p className="muted">Nenhum pagamento futuro cadastrado.</p>
          )}
        </div>
      </Panel>
      <div className="page-footer">
        Um passo de cada vez. A Nala está com você.
      </div>
    </div>
  );
}
