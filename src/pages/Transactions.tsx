import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { annualMovements, type AnnualBasis } from "../lib/annual-movements";
import { monthlyMovements } from "../lib/monthly-movements";
import { AnnualMovements, YearPicker } from "../components/AnnualMovements";
import {
  Plus,
  Search,
  Download,
  Repeat2,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useStore } from "../lib/store";
import type { Transaction } from "../lib/model";
import {
  active,
  money,
  monthLabel,
  formatDate,
  today,
  exportFile,
  transactionsCsv,
  transactionStatus,
  transactionStatusLabel,
  setTransactionStatus,
} from "../lib/finance";
import { useToday } from "../lib/use-today";
import {
  Amount,
  Badge,
  Button,
  Empty,
  Field,
  Input,
  Metric,
  Modal,
  PageHeading,
  Panel,
  TransactionIcon,
} from "../components/ui";
import { TransactionForm } from "../components/TransactionForm";
import { MonthPicker } from "../components/MonthPicker";
import { MonthlyAnalysis } from "../components/MonthlyAnalysis";
import { SharedMovements } from "../components/SharedMovements";
import { TransactionActions } from "../components/TransactionActions";
const PAGE_SIZE = 12;
export function Transactions({ onNew }: { onNew: () => void }) {
  const { state, month, setMonth, update, saving } = useStore();
  const referenceDate = useToday();
  const [query, setQuery] = useState(""),
    [kind, setKind] = useState("all"),
    [status, setStatus] = useState("all");
  const [editing, setEditing] = useState<Transaction>(),
    [deleting, setDeleting] = useState<Transaction>(),
    [scope, setScope] = useState("one");
  const [params, setParams] = useSearchParams();
  const tab = params.get("view") === "shared" ? "shared" : params.get("view") === "year" ? "year" : params.get("view") === "recurring" ? "recurring" : "transactions";
  const setTab = (value: string) => setParams((previous) => {
    const next = new URLSearchParams(previous);
    if (value === "transactions") next.delete("view");
    else next.set("view", value);
    return next;
  });
  const [basis, setBasis] = useState<AnnualBasis>("forecast");
  const year = month.slice(0, 4);
  const annual = annualMovements(state, year, basis);
  const isAnnual = tab === "year";
  const monthly = monthlyMovements(state, month, referenceDate);
  const monthlyIds = new Set(monthly.transactions.map((t) => t.id));
  const carriedIds = new Set(monthly.carried.map((t) => t.id));
  const summary = isAnnual ? annual : monthly.totals;
  const confirmed = isAnnual && basis === "confirmed";
  const filtered = state.transactions.filter(
    (t) =>
      active(t) &&
      (kind === "all" || t.kind === kind) &&
      (status === "all" || transactionStatus(t, referenceDate) === status) &&
      `${t.description} ${t.category}`
        .toLocaleLowerCase("pt-BR")
        .includes(query.toLocaleLowerCase("pt-BR")),
  );
  const tx = filtered
    .filter((t) => monthlyIds.has(t.id))
    .sort((a, b) => b.date.localeCompare(a.date));
  const pageKey = JSON.stringify([month, query, kind, status, tab]);
  const [pagination, setPagination] = useState({ key: pageKey, page: 1 });
  const pageCount = Math.max(1, Math.ceil(tx.length / PAGE_SIZE));
  const page = pagination.key === pageKey ? Math.min(pagination.page, pageCount) : 1;
  // Reset changed filters and keep the page valid after a deletion or status change.
  if (pagination.key !== pageKey || pagination.page !== page)
    setPagination({ key: pageKey, page });
  const pageStart = (page - 1) * PAGE_SIZE;
  const pageTransactions = tx.slice(pageStart, pageStart + PAGE_SIZE);
  const availableMonths = [...new Set(filtered.map((t) => t.date.slice(0, 7)))]
    .sort();
  const nextAvailableMonth =
    availableMonths.find((value) => value > month) ?? availableMonths.at(-1);
  const hasFilters = query !== "" || kind !== "all" || status !== "all";
  async function remove() {
    if (!deleting) return;
    const affected = state.transactions.filter(
      (t) =>
        t.id === deleting.id ||
        (scope === "group" &&
          deleting.groupId &&
          t.groupId === deleting.groupId),
    );
    if (
      await update(
        "Lançamento excluído",
        `${deleting.description} · ${affected.length} registro(s)`,
        (s) => ({
          ...s,
          // Preserve canceled occurrences so recurrences cannot recreate them.
          transactions: s.transactions.map((t) =>
            affected.some((a) => a.id === t.id)
              ? { ...t, status: "canceled" }
              : t,
          ),
        }),
      )
    )
      setDeleting(undefined);
  }
  return (
    <div className="transactions-page financial-page">
      <PageHeading
        title="Movimentações"
        description="Tudo o que entra e sai, em um só lugar."
        action={
          <div className="dashboard-actions">
            {isAnnual ? <YearPicker year={year}
              years={state.transactions.map((t) => t.date.slice(0, 4))}
              onChange={(value) => setMonth(`${value}-${month.slice(5)}`)} /> : <MonthPicker />}
            {tab !== "shared" && <Button onClick={onNew}>
              <Plus size={17} />
              Novo lançamento
            </Button>}
          </div>
        }
      />
      {tab !== "shared" && <div className="metrics-grid three">
        <Metric
          label={confirmed ? `Receitas recebidas em ${year}` : isAnnual ? `Receitas previstas em ${year}` : "Receitas previstas"}
          tone="metric-income"
          value={money(summary.income)}
          detail={isAnnual ? `${money(annual.paidIncome)} recebidos · ${money(annual.pendingIncome)} a receber` : monthly.carriedTotals.income ? `${money(monthly.dueTotals.income)} do mês + ${money(monthly.carriedTotals.income)} de vencimentos anteriores` : "Recebidas e a receber"}
          icon={<ArrowDownLeft size={18} />}
        />
        <Metric
          label={confirmed ? `Despesas pagas em ${year}` : isAnnual ? `Despesas previstas em ${year}` : "Despesas previstas"}
          tone="metric-expense"
          value={money(summary.expense)}
          detail={isAnnual ? `${money(annual.paidExpense)} pagos · ${money(annual.pendingExpense)} a pagar` : monthly.carriedTotals.expense ? `${money(monthly.dueTotals.expense)} do mês + ${money(monthly.carriedTotals.expense)} de vencimentos anteriores` : "Pagas e a pagar"}
          icon={<ArrowUpRight size={18} />}
        />
        <Metric
          label={isAnnual ? `Resultado ${confirmed ? "confirmado" : "previsto"} em ${year}` : "Resultado do mês"}
          tone={summary.result < 0 ? "metric-expense" : summary.result > 0 ? "metric-income" : ""}
          value={money(summary.result)}
          detail="Receitas menos despesas"
          icon={<Wallet size={18} />}
        />
      </div>}
      <div className="transactions-tab-bar">
        <div className="tabs" aria-label="Visualizações de Movimentações">
          <button
            aria-pressed={tab === "transactions"}
            className={tab === "transactions" ? "active" : ""}
            onClick={() => setTab("transactions")}
          >
            Lançamentos do mês
          </button>
          <button aria-pressed={isAnnual} className={isAnnual ? "active" : ""} onClick={() => setTab("year")}>
            Visão anual
          </button>
          <button
            aria-pressed={tab === "recurring"}
            className={tab === "recurring" ? "active" : ""}
            onClick={() => setTab("recurring")}
          >
            Recorrências <span>{state.recurrences.length}</span>
          </button>
          <button aria-pressed={tab === "shared"} className={tab === "shared" ? "active" : ""} onClick={() => setTab("shared")}>Compartilhadas</button>
        </div>
        {!isAnnual && tab !== "shared" && <MonthlyAnalysis />}
      </div>
      {tab === "shared" ? <SharedMovements /> : isAnnual ? <AnnualMovements data={annual} year={year} basis={basis} onBasis={setBasis} onNew={onNew}
        onMonth={(value) => {
          setMonth(value); setQuery(""); setKind("all"); setStatus("all"); setTab("transactions");
        }} /> : tab === "transactions" ? (
        <Panel>
          {monthly.carried.length > 0 && <div className="transaction-carry-note">
            <strong>Vencimentos anteriores incluídos neste mês</strong>
            <p>Os totais somam os lançamentos do mês às pendências anteriores e às baixas de vencimentos anteriores feitas neste mês. O vencimento original é preservado. A visão anual conta cada lançamento somente no seu mês de vencimento.</p>
          </div>}
          <div className="table-toolbar">
            <div className="search-input">
              <Search size={17} />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar movimentação…"
                aria-label="Buscar movimentação"
              />
            </div>
            <select
              aria-label="Filtrar tipo"
              value={kind}
              onChange={(e) => setKind(e.target.value)}
            >
              <option value="all">Todos os tipos</option>
              <option value="income">Entradas</option>
              <option value="expense">Saídas</option>
              <option value="transfer">Transferências</option>
              <option value="invoice_payment">Pagamentos de fatura</option>
            </select>
            <select
              aria-label="Filtrar status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="all">Todos os status</option>
              <option value="planned">A pagar / A receber</option>
              <option value="paid">Pago / Recebido</option>
              <option value="overdue">Atrasado</option>
            </select>
            <Button
              variant="outline"
              onClick={() =>
                exportFile(
                  `nala-movimentacoes-${month}.csv`,
                  transactionsCsv(tx),
                  "text/csv;charset=utf-8",
                )
              }
            >
              <Download size={16} />
              Exportar
            </Button>
          </div>
          <div className="table-scroll">
            <table className="transactions-table mobile-stacked-table" role="table" aria-label="Lançamentos do mês">
              <thead>
                <tr>
                  <th>Descrição</th>
                  <th>Categoria</th>
                  <th>Parcelas</th>
                  <th>Vencimento</th>
                  <th>Status</th>
                  <th className="align-right transaction-value-cell">Valor</th>
                  <th className="transaction-actions-cell">Ações</th>
                </tr>
              </thead>
              <tbody>
                {pageTransactions.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <div className="table-description">
                        <TransactionIcon transaction={t} />
                        <div>
                          <strong>{t.description}</strong>
                          {t.recurrenceId && <small>Recorrente</small>}
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="mobile-cell-label" aria-hidden="true">Categoria</span>
                      <div className="mobile-cell-content">
                        <Badge tone={t.status === "canceled" || t.kind === "transfer" ? "neutral" : t.kind === "income" ? "green" : "red"}>{t.category}</Badge>
                      </div>
                    </td>
                    <td className="transaction-installment">
                      <span className="mobile-cell-label" aria-hidden="true">Parcelas</span>
                      <div className="mobile-cell-content">
                        {t.installment && t.installments
                          ? <span aria-label={`Parcela ${t.installment} de ${t.installments}`}>{t.installment} de {t.installments}</span>
                          : <span aria-label="Não parcelado">—</span>}
                      </div>
                    </td>
                    <td>
                      <span className="mobile-cell-label" aria-hidden="true">Vencimento</span>
                      <div className="mobile-cell-content">
                        {formatDate(t.date)}
                        {carriedIds.has(t.id) && <small className="transaction-carry-origin">De {monthLabel(t.date.slice(0, 7))}</small>}
                        {t.status === "paid" && t.paidDate && (
                          <small className="transaction-payment-date">
                            {transactionStatusLabel(t)} em {formatDate(t.paidDate)}
                          </small>
                        )}
                      </div>
                    </td>
                    <td className="transaction-status">
                      <span className="mobile-cell-label" aria-hidden="true">Status</span>
                      <div className="mobile-cell-content">
                        <Badge
                          tone={
                            t.status === "canceled" ? "neutral" : t.status === "paid"
                              ? "green"
                              : transactionStatus(t, referenceDate) === "overdue"
                                ? "red"
                                : "amber"
                          }
                        >
                          {transactionStatusLabel(t, referenceDate)}
                        </Badge>
                      </div>
                    </td>
                    <td className="align-right transaction-value-cell">
                      <span className="mobile-cell-label" aria-hidden="true">Valor</span>
                      <div className="mobile-cell-content">
                        <Amount transaction={t} />
                      </div>
                    </td>
                    <td className="transaction-actions-cell">
                      {t.kind !== "invoice_payment" && <>
                        <span className="mobile-cell-label" aria-hidden="true">Ações</span>
                        <div className="mobile-cell-content">
                          <TransactionActions transaction={t} disabled={saving}
                            onStatus={() => void update(
                              t.status === "paid" ? "Lançamento marcado como pendente" : t.kind === "income" ? "Recebimento confirmado" : "Pagamento confirmado",
                              `${t.description} · ${money(t.amount)}`,
                              (s) => setTransactionStatus(s, t.id, t.status === "paid" ? "planned" : "paid", today()),
                            )}
                            onEdit={() => setEditing(t)}
                            onDelete={() => { setDeleting(t); setScope("one"); }} />
                        </div>
                      </>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!tx.length && (
              <Empty
                title="Nenhum lançamento encontrado"
                description={
                  nextAvailableMonth
                    ? `Nenhum lançamento neste filtro em ${monthLabel(month)}. Há registros em outros meses.`
                    : hasFilters
                      ? `Nenhum lançamento corresponde aos filtros em ${monthLabel(month)}.`
                      : `Você ainda não tem lançamentos. Adicione o primeiro para começar.`
                }
                action={
                  nextAvailableMonth ? (
                    <Button
                      variant="outline"
                      onClick={() => setMonth(nextAvailableMonth)}
                    >
                      Ver {monthLabel(nextAvailableMonth)}
                    </Button>
                  ) : hasFilters ? (
                    <Button
                      variant="outline"
                      onClick={() => {
                        setQuery("");
                        setKind("all");
                        setStatus("all");
                      }}
                    >
                      Limpar filtros
                    </Button>
                  ) : (
                    <Button onClick={onNew}>Novo lançamento</Button>
                  )
                }
              />
            )}
          </div>
          <div className="table-footer transaction-pagination">
            <div className="transaction-page-summary" role="status">
              <span>{tx.length ? `${pageStart + 1}–${Math.min(pageStart + PAGE_SIZE, tx.length)} de ${tx.length}` : "0"} lançamentos</span>
              <span>{monthLabel(month)} · 12 por página</span>
            </div>
            <nav aria-label="Paginação dos lançamentos" className="transaction-page-controls">
              <Button variant="outline" aria-label="Página anterior" disabled={page === 1}
                onClick={() => setPagination({ key: pageKey, page: page - 1 })}>
                <ChevronLeft size={16} />
                Anterior
              </Button>
              <span aria-live="polite" aria-atomic="true">Página {page} de {pageCount}</span>
              <Button variant="outline" aria-label="Próxima página" disabled={page === pageCount}
                onClick={() => setPagination({ key: pageKey, page: page + 1 })}>
                Próxima
                <ChevronRight size={16} />
              </Button>
            </nav>
          </div>
          <p className="transaction-pagination-note">Inclui pendências anteriores no mês atual e baixas de vencimentos anteriores feitas neste mês.</p>
        </Panel>
      ) : (
        <Panel
          title="Seus compromissos recorrentes"
          description="Repetidos mensalmente e incluídos nas projeções."
        >
          {state.recurrences.map((r) => (
            <div className="settings-row" key={r.id}>
              <span className={`transaction-icon ${r.kind === "income" ? "income" : "expense"}`}>
                <Repeat2 size={19} />
              </span>
              <div>
                <strong>{r.description}</strong>
                <p className="recurrence-details">
                  <span>{r.category}</span>
                  <span>Todo mês</span>
                  <span className={r.kind === "income" ? "text-green" : "text-red"}>{r.kind === "income" ? "+ " : "− "}{money(r.amount)}</span>
                </p>
              </div>
              <Button
                variant="outline"
                disabled={saving}
                onClick={() => {
                  if (
                    window.confirm(
                      `Encerrar ${r.description}? Lançamentos futuros ainda previstos serão cancelados.`,
                    )
                  )
                    void update(
                      "Recorrência encerrada",
                      r.description,
                      (s) => ({
                        ...s,
                        recurrences: s.recurrences.filter((a) => a.id !== r.id),
                        transactions: s.transactions.map((t) =>
                          t.recurrenceId === r.id &&
                          t.status === "planned" &&
                          t.date > today()
                            ? { ...t, status: "canceled" }
                            : t,
                        ),
                      }),
                    );
                }}
              >
                Encerrar
              </Button>
            </div>
          ))}
          {!state.recurrences.length && (
            <Empty
              title="Nenhuma recorrência"
              description="Escolha Todo mês ao criar um lançamento."
            />
          )}
        </Panel>
      )}
      {editing && (
        <TransactionForm
          editing={editing}
          onClose={() => setEditing(undefined)}
        />
      )}
      {deleting && (
        <Modal
          open
          onClose={() => setDeleting(undefined)}
          title="Excluir lançamento?"
          description="O lançamento será removido da tabela e sairá dos cálculos financeiros."
        >
          <p>
            {deleting.description} · {money(deleting.amount)}
          </p>
          {deleting.groupId && (
            <Field label="O que deseja excluir?">
              <select value={scope} onChange={(e) => setScope(e.target.value)}>
                <option value="one">Somente esta parcela</option>
                <option value="group">
                  Todas as parcelas deste lançamento
                </option>
              </select>
            </Field>
          )}
          <div className="modal-actions">
            <Button variant="outline" onClick={() => setDeleting(undefined)}>
              Voltar
            </Button>
            <Button variant="danger" disabled={saving} onClick={remove}>
              Excluir lançamento
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
