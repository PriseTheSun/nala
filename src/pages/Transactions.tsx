import { useState } from "react";
import {
  Plus,
  Search,
  Download,
  Pencil,
  Trash2,
  Check,
  Repeat2,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
} from "lucide-react";
import { useStore } from "../lib/store";
import type { Transaction } from "../lib/model";
import {
  money,
  monthSummary,
  formatDate,
  today,
  exportFile,
  transactionsCsv,
  invoice,
} from "../lib/finance";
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
export function Transactions({ onNew }: { onNew: () => void }) {
  const { state, month, update, saving, toast } = useStore();
  const [query, setQuery] = useState(""),
    [kind, setKind] = useState("all"),
    [status, setStatus] = useState("all");
  const [editing, setEditing] = useState<Transaction>(),
    [deleting, setDeleting] = useState<Transaction>(),
    [scope, setScope] = useState("one");
  const [tab, setTab] = useState("transactions");
  const summary = monthSummary(state, month);
  const tx = state.transactions
    .filter(
      (t) =>
        t.date.startsWith(month) &&
        (kind === "all" || t.kind === kind) &&
        (status === "all" || t.status === status) &&
        `${t.description} ${t.category}`
          .toLocaleLowerCase("pt-BR")
          .includes(query.toLocaleLowerCase("pt-BR")),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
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
      affected.some(
        (t) =>
          t.cardId && invoice(state, t.cardId, t.date.slice(0, 7)).paid > 0,
      )
    ) {
      toast("Desfaça o pagamento da fatura antes de excluir suas compras.");
      return;
    }
    if (
      await update(
        "Lançamento excluído",
        `${deleting.description} · ${affected.length} registro(s)`,
        (s) => ({
          ...s,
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
          <Button onClick={onNew}>
            <Plus size={17} />
            Novo lançamento
          </Button>
        }
      />
      <div className="metrics-grid three">
        <Metric
          label="Receitas previstas"
          value={money(summary.income)}
          detail="Recebidas e a receber"
          icon={<ArrowDownLeft size={18} />}
        />
        <Metric
          label="Despesas previstas"
          value={money(summary.expense)}
          detail="Pagas e a pagar"
          icon={<ArrowUpRight size={18} />}
        />
        <Metric
          label="Resultado do mês"
          value={money(summary.result)}
          detail="Receitas menos despesas"
          icon={<Wallet size={18} />}
        />
      </div>
      <div className="tabs">
        <button
          className={tab === "transactions" ? "active" : ""}
          onClick={() => setTab("transactions")}
        >
          Todos os lançamentos
        </button>
        <button
          className={tab === "recurring" ? "active" : ""}
          onClick={() => setTab("recurring")}
        >
          Recorrências <span>{state.recurrences.length}</span>
        </button>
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
              aria-label="Filtrar situação"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="all">Todas as situações</option>
              <option value="paid">Confirmados</option>
              <option value="planned">Previstos</option>
              <option value="canceled">Cancelados</option>
            </select>
            <Button
              variant="outline"
              onClick={() =>
                exportFile(
                  `financefy-movimentacoes-${month}.csv`,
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
                  <th>Data</th>
                  <th>Situação</th>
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
                            {t.cardId
                              ? `Cartão ${state.cards.find((c) => c.id === t.cardId)?.name}`
                              : state.accounts.find((a) => a.id === t.accountId)
                                  ?.name}
                            {t.installment
                              ? ` · Parcela ${t.installment}/${t.installments}`
                              : ""}
                            {t.recurrenceId ? " · Recorrente" : ""}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td>{t.category}</td>
                    <td>{formatDate(t.date)}</td>
                    <td>
                      <Badge
                        tone={
                          t.status === "paid"
                            ? "green"
                            : t.status === "canceled"
                              ? "neutral"
                              : t.date < today()
                                ? "red"
                                : "amber"
                        }
                      >
                        {t.status === "paid"
                          ? "Confirmado"
                          : t.status === "canceled"
                            ? "Cancelado"
                            : t.date < today()
                              ? "Vencido"
                              : "Previsto"}
                      </Badge>
                    </td>
                    <td className="align-right">
                      <Amount transaction={t} />
                    </td>
                    <td>
                      <div className="row-actions">
                        {t.status === "planned" && !t.cardId && (
                          <Button
                            variant="ghost"
                            className="icon-button"
                            title="Confirmar lançamento"
                            aria-label={`Confirmar ${t.description}`}
                            disabled={saving}
                            onClick={() =>
                              update(
                                "Lançamento confirmado",
                                t.description,
                                (s) => ({
                                  ...s,
                                  transactions: s.transactions.map((a) =>
                                    a.id === t.id
                                      ? {
                                          ...a,
                                          status: "paid",
                                          date:
                                            a.date > today() ? today() : a.date,
                                        }
                                      : a,
                                  ),
                                }),
                              )
                            }
                          >
                            <Check size={16} />
                          </Button>
                        )}
                        {t.kind !== "invoice_payment" &&
                          t.status !== "canceled" && (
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
                description="Tente outro período ou adicione um novo lançamento."
              />
            )}
          </div>
          <div className="table-footer">
            {tx.length} lançamentos neste filtro
            <span>
              Transferências e faturas não duplicam receitas ou despesas.
            </span>
          </div>
        </Panel>
      ) : (
        <Panel
          title="Seus compromissos recorrentes"
          description="Repetidos mensalmente e incluídos nas projeções."
        >
          {state.recurrences.map((r) => (
            <div className="settings-row" key={r.id}>
              <span className="transaction-icon">
                <Repeat2 size={19} />
              </span>
              <div>
                <strong>{r.description}</strong>
                <p>
                  {r.category} · Todo mês · {money(r.amount)}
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
          description="O registro será cancelado e sairá dos cálculos financeiros."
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
