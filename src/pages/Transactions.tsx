import { useState } from "react";
import {
  Plus,
  Search,
  Download,
  Pencil,
  Trash2,
  Repeat2,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
} from "lucide-react";
import { useStore } from "../lib/store";
import type { Transaction } from "../lib/model";
import {
  active,
  money,
  monthLabel,
  monthSummary,
  formatDate,
  today,
  exportFile,
  transactionsCsv,
  transactionStatus,
  transactionStatusLabel,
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
export function Transactions({ onNew }: { onNew: () => void }) {
  const { state, month, setMonth, update, saving } = useStore();
  const referenceDate = useToday();
  const [query, setQuery] = useState(""),
    [kind, setKind] = useState("all"),
    [status, setStatus] = useState("all");
  const [editing, setEditing] = useState<Transaction>(),
    [deleting, setDeleting] = useState<Transaction>(),
    [scope, setScope] = useState("one");
  const [tab, setTab] = useState("transactions");
  const summary = monthSummary(state, month);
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
    .filter((t) => t.date.startsWith(month))
    .sort((a, b) => b.date.localeCompare(a.date));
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
    <>
      <PageHeading
        title="Movimentações"
        description="Tudo o que entra e sai, em um só lugar."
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
      <div className="metrics-grid three">
        <Metric
          label="Receitas previstas"
          tone="metric-income"
          value={money(summary.income)}
          detail="Recebidas e a receber"
          icon={<ArrowDownLeft size={18} />}
        />
        <Metric
          label="Despesas previstas"
          tone="metric-expense"
          value={money(summary.expense)}
          detail="Pagas e a pagar"
          icon={<ArrowUpRight size={18} />}
        />
        <Metric
          label="Resultado do mês"
          tone={summary.result < 0 ? "metric-expense" : summary.result > 0 ? "metric-income" : ""}
          value={money(summary.result)}
          detail="Receitas menos despesas"
          icon={<Wallet size={18} />}
        />
      </div>
      <div className="transactions-tab-bar">
        <div className="tabs">
          <button
            className={tab === "transactions" ? "active" : ""}
            onClick={() => setTab("transactions")}
          >
            Lançamentos do mês
          </button>
          <button
            className={tab === "recurring" ? "active" : ""}
            onClick={() => setTab("recurring")}
          >
            Recorrências <span>{state.recurrences.length}</span>
          </button>
        </div>
        <MonthlyAnalysis />
      </div>
      {tab === "transactions" ? (
        <Panel>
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
            <table>
              <thead>
                <tr>
                  <th>Descrição</th>
                  <th>Categoria</th>
                  <th>Vencimento</th>
                  <th>Status</th>
                  <th className="align-right">Valor</th>
                  <th>
                    <span className="sr-only">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {tx.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <div className="table-description">
                        <TransactionIcon transaction={t} />
                        <div>
                          <strong>{t.description}</strong>
                          <small>
                            {t.installment
                              ? `Parcela ${t.installment}/${t.installments}`
                              : ""}
                            {t.recurrenceId ? t.installment ? " · Recorrente" : "Recorrente" : ""}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td><Badge tone={t.status === "canceled" || t.kind === "transfer" ? "neutral" : t.kind === "income" ? "green" : "red"}>{t.category}</Badge></td>
                    <td>
                      {formatDate(t.date)}
                      {t.status === "paid" && t.paidDate && (
                        <small className="transaction-payment-date">
                          {transactionStatusLabel(t)} em {formatDate(t.paidDate)}
                        </small>
                      )}
                    </td>
                    <td className="transaction-status">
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
                    </td>
                    <td className="align-right">
                      <Amount transaction={t} />
                    </td>
                    <td>
                      <div className="row-actions">
                        {t.kind !== "invoice_payment" && (
                          <>
                            <Button
                              variant="ghost"
                              className="icon-button"
                              aria-label={`Editar ${t.description}`}
                              onClick={() => setEditing(t)}
                            >
                              <Pencil size={15} />
                            </Button>
                            <Button
                              variant="ghost"
                              className="icon-button"
                              aria-label={`Excluir ${t.description}`}
                              onClick={() => {
                                setDeleting(t);
                                setScope("one");
                              }}
                            >
                              <Trash2 size={15} />
                            </Button>
                          </>
                        )}
                      </div>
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
          <div className="table-footer">
            {tx.length} lançamentos em {monthLabel(month)} neste filtro
            <span>Valores organizados pelo mês de vencimento.</span>
          </div>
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
                <p>
                  {r.category} · Todo mês · <span className={r.kind === "income" ? "text-green" : "text-red"}>{r.kind === "income" ? "+ " : "− "}{money(r.amount)}</span>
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
    </>
  );
}
