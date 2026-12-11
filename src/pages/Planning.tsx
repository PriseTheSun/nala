import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Wallet,
  CreditCard,
  ShieldCheck,
  Plane,
  Home,
  Target,
  TrendingUp,
  Pencil,
  Landmark,
  Check,
  CircleDollarSign,
  Copy,
} from "lucide-react";
import { useStore } from "../lib/store";
import { useAuth } from "../lib/auth";
import { useSharedModule } from "../lib/use-shared-module";
import { Avatar } from "../components/Avatar";
import { MoneyInput } from "../components/MoneyInput";
import { type Account, type Card, categories, uid } from "../lib/model";
import {
  accountBalance,
  totalBalance,
  money,
  sum,
  cardCommitted,
  invoice,
  payInvoice,
  monthLabel,
  categoryTotals,
  shiftMonth,
  today,
} from "../lib/finance";
import {
  Badge,
  Button,
  Empty,
  Field,
  Input,
  Metric,
  Modal,
  PageHeading,
  Panel,
  Progress,
} from "../components/ui";
type FormField = {
  name: string;
  label: string;
  type?: string;
  value?: string | number;
  min?: number;
  max?: number;
  options?: { value: string; label: string }[];
};
function QuickForm({
  title,
  description,
  fields,
  onClose,
  onSubmit,
  children,
}: {
  title: string;
  description?: string;
  fields: FormField[];
  onClose: () => void;
  onSubmit: (f: FormData) => Promise<boolean>;
  children?: ReactNode;
}) {
  const { saving } = useStore(),
    [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    try {
      if (await onSubmit(new FormData(e.currentTarget))) onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Verifique os campos.");
    }
  }
  return (
    <Modal open onClose={onClose} title={title} description={description}>
      <form onSubmit={submit}>
        <div className="form-grid">
          {fields.map((f) => (
            <Field key={f.name} label={f.label}>
              {f.options ? (
                <select name={f.name} defaultValue={f.value} required>
                  {f.options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : f.type === "money" ? (
                <MoneyInput
                  name={f.name}
                  defaultValue={f.value}
                  min={f.min}
                  max={f.max}
                  required
                />
              ) : (
                <Input
                  name={f.name}
                  type={f.type || "text"}
                  defaultValue={f.value}
                  min={f.min ?? (f.type === "number" ? 0 : undefined)}
                  max={f.max}
                  step={f.type === "number" ? 1 : undefined}
                  required
                  maxLength={200}
                />
              )}
            </Field>
          ))}
        </div>
        {children}
        {error && <p className="form-error">{error}</p>}
        <div className="modal-actions">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button disabled={saving}>Salvar</Button>
        </div>
      </form>
    </Modal>
  );
}
const cents = (f: FormData, name: string) => {
  const value = String(f.get(name) ?? "");
  if (!/^-?\d+$/.test(value) || !Number.isSafeInteger(Number(value)))
    throw new Error("Informe um valor monetário válido.");
  return Number(value);
};
const str = (f: FormData, name: string) => String(f.get(name) || "").trim();

export function Accounts() {
  const { state, update } = useStore(),
    [editing, setEditing] = useState<Account | "new">();
  const item = typeof editing === "object" ? editing : undefined;
  return (
    <>
      <PageHeading
        title="Suas contas"
        description="Cada conta tem seu lugar. Sua visão é uma só."
        action={
          <Button onClick={() => setEditing("new")}>
            <Plus size={17} />
            Nova conta
          </Button>
        }
      />
      <div className="balance-banner">
        <div>
          <span>Saldo consolidado disponível</span>
          <strong className="sensitive">{money(totalBalance(state))}</strong>
          <p>Somente movimentações confirmadas até hoje.</p>
        </div>
        <Wallet size={48} strokeWidth={1} />
      </div>
      <div className="cards-grid">
        {state.accounts.map((a) => (
          <Panel key={a.id}>
            <div className="flex-between">
              <span
                className="bank-logo"
                style={{ background: a.color + "18", color: a.color }}
              >
                {a.institution.slice(0, 2).toLowerCase()}
              </span>
              <Button
                variant="ghost"
                className="icon-button"
                aria-label={`Editar ${a.name}`}
                onClick={() => setEditing(a)}
              >
                <Pencil size={16} />
              </Button>
            </div>
            <h2 className="account-name">{a.name}</h2>
            <p className="muted">
              {a.institution} · {a.type}
            </p>
            <div className="account-value">
              <small>Saldo atual</small>
              <strong className="sensitive">
                {money(accountBalance(state, a.id))}
              </strong>
            </div>
            <div className="account-footer">
              <Badge tone="green">Ativa</Badge>
              <Link to="/movimentacoes" className="text-link">
                Ver movimentações
              </Link>
            </div>
          </Panel>
        ))}
      </div>
      {!state.accounts.length && (
        <Panel>
          <Empty
            title="Seu dinheiro começa por aqui"
            description="Adicione uma conta bancária ou carteira para registrar lançamentos."
            action={
              <Button onClick={() => setEditing("new")}>Adicionar conta</Button>
            }
          />
        </Panel>
      )}
      <div className="notice">
        <Landmark size={18} />
        As contas são controladas manualmente. Transferências entre suas contas
        preservam o saldo consolidado.
      </div>
      {editing && (
        <QuickForm
          title={item ? "Editar conta" : "Nova conta"}
          onClose={() => setEditing(undefined)}
          fields={[
            { name: "name", label: "Nome da conta", value: item?.name },
            {
              name: "institution",
              label: "Instituição",
              value: item?.institution,
            },
            {
              name: "type",
              label: "Tipo",
              value: item?.type,
              options: ["Conta corrente", "Conta poupança", "Carteira"].map(
                (v) => ({ value: v, label: v }),
              ),
            },
            {
              name: "balance",
              label: "Saldo inicial (R$)",
              type: "money",
              min: -100_000_000_000,
              value: item?.openingBalance ?? 0,
            },
            {
              name: "color",
              label: "Cor da conta",
              type: "color",
              value: item?.color || "#205d48",
            },
          ]}
          onSubmit={(f) =>
            update(
              item ? "Conta atualizada" : "Conta criada",
              str(f, "name"),
              (s) => {
                const account = {
                  id: item?.id || uid(),
                  name: str(f, "name"),
                  institution: str(f, "institution"),
                  type: str(f, "type"),
                  openingBalance: cents(f, "balance"),
                  color: str(f, "color"),
                };
                return {
                  ...s,
                  accounts: item
                    ? s.accounts.map((a) => (a.id === item.id ? account : a))
                    : [...s.accounts, account],
                };
              },
            )
          }
        >
          <div className="notice">
            O saldo inicial é anterior aos lançamentos cadastrados. Alterá-lo
            recalcula o saldo da conta.
          </div>
        </QuickForm>
      )}
    </>
  );
}
export function Cards() {
  const { state, month, update, saving } = useStore(),
    [adding, setAdding] = useState(false),
    [selected, setSelected] = useState<string>(),
    [paying, setPaying] = useState<Card>();
  const card = state.cards.find((c) => c.id === selected) || state.cards[0];
  const bill = card ? invoice(state, card.id, month) : null;
  return (
    <>
      <PageHeading
        title="Cartões e faturas"
        description="Suas compras de hoje, seus compromissos de amanhã."
        action={
          <Button
            onClick={() => setAdding(true)}
            disabled={!state.accounts.length}
          >
            <Plus size={17} />
            Novo cartão
          </Button>
        }
      />
      <div className="credit-grid">
        {state.cards.map((c) => {
          const committed = cardCommitted(state, c.id);
          return (
            <button
              key={c.id}
              onClick={() => setSelected(c.id)}
              className={`credit-card ${card?.id === c.id ? "selected" : ""}`}
              style={{ background: c.color }}
            >
              <div className="flex-between">
                <strong>{c.name}</strong>
                <CreditCard size={25} strokeWidth={1.5} />
              </div>
              <div className="card-number">
                •••• &nbsp; •••• &nbsp; •••• &nbsp; {c.last4}
              </div>
              <div className="flex-between">
                <div>
                  <small>Fatura do mês</small>
                  <b className="sensitive">
                    {money(invoice(state, c.id, month).remaining)}
                  </b>
                </div>
                <span>Vence dia {c.dueDay}</span>
              </div>
              <Progress value={(committed / c.limit) * 100} />
              <div className="flex-between card-limit">
                <span>
                  {Math.round((committed / c.limit) * 100)}% do limite
                  comprometido
                </span>
                <span>{money(Math.max(0, c.limit - committed))} livres</span>
              </div>
            </button>
          );
        })}
      </div>
      {card && bill ? (
        <>
          <Panel
            title={`Fatura ${card.name}`}
            description={`${monthLabel(month)} · Fecha dia ${card.closingDay} · Vence dia ${card.dueDay}`}
            action={
              <Badge tone={bill.remaining ? "amber" : "green"}>
                {bill.remaining ? "Em aberto" : "Sem pendências"}
              </Badge>
            }
          >
            <div className="invoice-summary">
              <div>
                <small>Total da fatura</small>
                <strong className="sensitive text-red">
                  {money(bill.total)}
                </strong>
              </div>
              <div>
                <small>Valor pago</small>
                <strong className="text-red">{money(bill.paid)}</strong>
              </div>
              <div>
                <small>Pagamento pela conta</small>
                <b>
                  {state.accounts.find((a) => a.id === card.accountId)?.name}
                </b>
              </div>
              {bill.remaining > 0 ? (
                <Button onClick={() => setPaying(card)}>
                  <Check size={17} />
                  Registrar pagamento
                </Button>
              ) : (
                bill.paid > 0 && (
                  <Button
                    variant="outline"
                    disabled={saving}
                    onClick={() => {
                      if (
                        confirm(
                          "Desfazer o pagamento desta fatura? O saldo da conta será recomposto.",
                        )
                      )
                        void update(
                          "Pagamento de fatura desfeito",
                          card.name,
                          (s) => ({
                            ...s,
                            transactions: s.transactions.map((t) =>
                              t.invoiceKey === `${card.id}:${month}`
                                ? { ...t, status: "canceled" }
                                : t.cardId === card.id &&
                                    t.date.startsWith(month) &&
                                    t.status === "paid"
                                  ? { ...t, status: "planned" }
                                  : t,
                            ),
                          }),
                        );
                    }}
                  >
                    Desfazer pagamento
                  </Button>
                )
              )}
            </div>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Compra</th>
                    <th>Categoria</th>
                    <th>Parcela</th>
                    <th className="align-right">Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {bill.charges.map((t) => (
                    <tr key={t.id}>
                      <td>
                        <strong>{t.description}</strong>
                      </td>
                      <td>
                        <Badge tone="red">{t.category}</Badge>
                      </td>
                      <td>
                        {t.installment
                          ? `${t.installment}/${t.installments}`
                          : "À vista"}
                      </td>
                      <td className="align-right text-red">
                        {money(t.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!bill.charges.length && (
                <Empty
                  title="Uma fatura tranquila"
                  description="Nenhuma compra registrada neste mês."
                />
              )}
            </div>
          </Panel>
          <Panel
            title="Próximas faturas"
            description="Somente compras já cadastradas."
          >
            <div className="future-invoices">
              {Array.from({ length: 6 }, (_, i) =>
                shiftMonth(month, i + 1),
              ).map((m) => (
                <div key={m}>
                  <span>{monthLabel(m, true)}</span>
                  <strong>{money(invoice(state, card.id, m).remaining)}</strong>
                </div>
              ))}
            </div>
          </Panel>
        </>
      ) : (
        <Panel>
          <Empty
            title="Seus cartões, organizados"
            description={
              state.accounts.length
                ? "Adicione um cartão para acompanhar faturas e parcelamentos."
                : "Cadastre uma conta antes de adicionar um cartão."
            }
          />
        </Panel>
      )}
      {adding && (
        <QuickForm
          title="Novo cartão"
          onClose={() => setAdding(false)}
          fields={[
            { name: "name", label: "Nome do cartão" },
            { name: "last4", label: "Últimos 4 dígitos" },
            { name: "limit", label: "Limite (R$)", type: "money", min: 1 },
            {
              name: "closing",
              label: "Dia de fechamento",
              type: "number",
              value: 3,
              min: 1,
              max: 28,
            },
            {
              name: "due",
              label: "Dia de vencimento",
              type: "number",
              value: 10,
              min: 1,
              max: 28,
            },
            {
              name: "account",
              label: "Conta para pagar a fatura",
              options: state.accounts.map((a) => ({
                value: a.id,
                label: a.name,
              })),
            },
          ]}
          onSubmit={(f) => {
            if (!/^\d{4}$/.test(str(f, "last4")))
              throw new Error("Informe exatamente 4 dígitos.");
            return update("Cartão criado", str(f, "name"), (s) => ({
              ...s,
              cards: [
                ...s.cards,
                {
                  id: uid(),
                  name: str(f, "name"),
                  last4: str(f, "last4"),
                  limit: cents(f, "limit"),
                  closingDay: Number(f.get("closing")),
                  dueDay: Number(f.get("due")),
                  accountId: str(f, "account"),
                  color: "#294c42",
                },
              ],
            }));
          }}
        />
      )}
      {paying && (
        <Modal
          open
          title="Registrar pagamento da fatura"
          description="Confirme apenas após efetuar o pagamento no seu banco."
          onClose={() => setPaying(undefined)}
        >
          <p>
            Registrar {money(invoice(state, paying.id, month).remaining)} na
            conta {state.accounts.find((a) => a.id === paying.accountId)?.name}?
          </p>
          <div className="notice">
            A Nala registra a movimentação. Nenhuma transferência é enviada ao
            banco.
          </div>
          <div className="modal-actions">
            <Button variant="outline" onClick={() => setPaying(undefined)}>
              Cancelar
            </Button>
            <Button
              disabled={saving}
              onClick={async () => {
                if (
                  await update("Fatura paga", paying.name, (s) =>
                    payInvoice(s, paying.id, month),
                  )
                )
                  setPaying(undefined);
              }}
            >
              Confirmar pagamento
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
export function Budget() {
  const { state, month, update, saving } = useStore(),
    [editing, setEditing] = useState<string>();
  const budget = state.budgets.filter((b) => b.month === month),
    totals = categoryTotals(state, month),
    limit = sum(budget, (b) => b.limit),
    spent = sum(totals, (t) => t.value);
  return (
    <>
      <PageHeading
        title="Orçamento mensal"
        description="Dê um destino ao seu dinheiro, com espaço para viver."
        action={
          <Button onClick={() => setEditing("new")}>
            <Plus size={17} />
            Definir orçamento
          </Button>
        }
      />
      <div className="metrics-grid three">
        <Metric
          label="Orçamento definido"
          value={money(limit)}
          detail="Limites das categorias planejadas"
          icon={<Wallet size={18} />}
        />
        <Metric
          label="Despesas comprometidas"
          tone="metric-expense"
          value={money(spent)}
          detail="Pagas e previstas, todas as categorias"
          icon={<CircleDollarSign size={18} />}
        />
        <Metric
          label="Margem do planejamento"
          tone={
            limit - spent < 0
              ? "metric-expense"
              : limit - spent > 0
                ? "metric-income"
                : ""
          }
          value={money(limit - spent)}
          detail="Orçamento menos despesas cadastradas"
          icon={<Target size={18} />}
        />
      </div>
      <Panel
        title="Seu plano, categoria por categoria"
        description="Acompanhe os valores pagos e os compromissos futuros."
        action={
          <Button
            variant="ghost"
            disabled={saving}
            onClick={() =>
              update(
                "Orçamento copiado",
                "Categorias ausentes copiadas do mês anterior.",
                (s) => ({
                  ...s,
                  budgets: [
                    ...s.budgets,
                    ...s.budgets
                      .filter(
                        (b) =>
                          b.month === shiftMonth(month, -1) &&
                          !budget.some((a) => a.category === b.category),
                      )
                      .map((b) => ({ ...b, month })),
                  ],
                }),
              )
            }
          >
            <Copy size={16} />
            Copiar mês anterior
          </Button>
        }
      >
        {budget.map((b) => {
          const spent = totals.find((t) => t.name === b.category)?.value || 0;
          const paid = sum(
            state.transactions.filter(
              (t) =>
                t.date.startsWith(month) &&
                t.kind === "expense" &&
                t.category === b.category &&
                t.status === "paid",
            ),
            (t) => t.amount,
          );
          return (
            <div className="budget-row" key={b.category}>
              <div className="flex-between">
                <strong>{b.category}</strong>
                <Button
                  variant="ghost"
                  className="icon-button"
                  aria-label={`Editar orçamento de ${b.category}`}
                  onClick={() => setEditing(b.category)}
                >
                  <Pencil size={16} />
                </Button>
              </div>
              <div className="flex-between">
                <span className="text-red">
                  {money(spent)}{" "}
                  <span className="muted">de {money(b.limit)}</span>
                </span>
                <Badge tone={spent > b.limit ? "amber" : "green"}>
                  {spent > b.limit
                    ? `${money(spent - b.limit)} acima`
                    : `${money(b.limit - spent)} disponíveis`}
                </Badge>
              </div>
              <Progress
                value={(spent / b.limit) * 100}
                tone={spent > b.limit ? "amber" : ""}
              />
              <small className="muted">
                {money(paid)} pagos · {money(spent - paid)} previstos
              </small>
            </div>
          );
        })}
        {!budget.length && (
          <Empty
            title="Um plano para este mês"
            description="Defina quanto pretende gastar em cada categoria."
          />
        )}
      </Panel>
      {totals.filter((c) => !budget.some((b) => b.category === c.name)).length >
        0 && (
        <div className="notice">
          Categorias ainda sem orçamento:{" "}
          {totals
            .filter((c) => !budget.some((b) => b.category === c.name))
            .map((c) => c.name)
            .join(", ")}
          .
        </div>
      )}
      {editing && (
        <QuickForm
          title="Definir orçamento"
          onClose={() => setEditing(undefined)}
          fields={[
            {
              name: "category",
              label: "Categoria",
              value: editing === "new" ? undefined : editing,
              options: categories
                .filter((c) => !["Salário", "Freelance"].includes(c))
                .map((c) => ({ value: c, label: c })),
            },
            {
              name: "limit",
              label: "Limite mensal (R$)",
              type: "money",
              min: 1,
              value:
                budget.find((b) => b.category === editing)?.limit ?? "",
            },
          ]}
          onSubmit={(f) =>
            update("Orçamento atualizado", str(f, "category"), (s) => ({
              ...s,
              budgets: [
                ...s.budgets.filter(
                  (b) =>
                    !(
                      b.month === month &&
                      (b.category === str(f, "category") ||
                        b.category === editing)
                    ),
                ),
                {
                  month,
                  category: str(f, "category"),
                  limit: cents(f, "limit"),
                },
              ],
            }))
          }
        />
      )}
    </>
  );
}
export function Goals() {
  const { state, update } = useStore(),
    [adding, setAdding] = useState(false),
    [contribute, setContribute] = useState<string>();
  const { user } = useAuth();
  const shared = useSharedModule('goals');
  const ownAuthor = { id: user!.id, name: state.profile.name, avatar: state.profile.avatar };
  const visibleGoals = [...state.goals.map(data => ({ data, author: ownAuthor })), ...(shared.data?.goals || [])];
  return (
    <div className="goals-page financial-page">
      <PageHeading
        title="Metas financeiras"
        description="Sonhos grandes também começam com pequenos passos."
        action={
          <Button onClick={() => setAdding(true)}>
            <Plus size={17} />
            Nova meta
          </Button>
        }
      />
      {shared.error && <p className="sharing-feedback" role="alert">Não foi possível atualizar as metas compartilhadas. <Button variant="ghost" onClick={() => void shared.refresh()}>Tentar novamente</Button></p>}
      {!!shared.data?.participants.length && <p className="sharing-feedback">Metas de {state.profile.name} e {shared.data.participants.map(person => person.name).join(', ')}. Cada pessoa registra aportes apenas nas próprias metas.</p>}
      <div className="goal-banner">
        <div className="sparkle-box">
          <Target size={28} />
        </div>
        <div>
          <h2>Um futuro com a sua cara.</h2>
          <p>
            Total reservado: <b>{money(sum(visibleGoals, (row) => row.data.saved))}</b>{" "}
            para os objetivos exibidos.
          </p>
        </div>
      </div>
      <div className="cards-grid">
        {visibleGoals.map(({ data: g, author }) => {
          const Icon =
            g.icon === "shield"
              ? ShieldCheck
              : g.icon === "plane"
                ? Plane
                : g.icon === "home"
                  ? Home
                  : Target;
          const percent = (g.saved / g.target) * 100;
          return (
            <Panel key={`${author.id}:${g.id}`}>
              <div className="flex-between">
                <span
                  className="goal-icon"
                  style={{ color: g.color, background: g.color + "15" }}
                >
                  <Icon size={25} />
                </span>
                <Badge tone={percent >= 100 ? "green" : "neutral"}>
                  {percent >= 100 ? "Conquistada" : "Em construção"}
                </Badge>
              </div>
              <h2 className="account-name">{g.name}</h2>
              <div className="shared-goal-author"><Avatar profile={author} /><span>{author.name}{author.id === user?.id ? " (você)" : ""}</span></div>
              <p className="muted">
                Até{" "}
                {new Date(g.deadline + "T12:00:00").toLocaleDateString(
                  "pt-BR",
                  { month: "long", year: "numeric" },
                )}
              </p>
              <div className="goal-amount">
                <strong className="sensitive">{money(g.saved)}</strong>
                <span>de {money(g.target)}</span>
              </div>
              <Progress value={percent} />
              <div className="flex-between goal-progress">
                <span>{Math.round(percent)}% do caminho</span>
                <span>Faltam {money(Math.max(0, g.target - g.saved))}</span>
              </div>
              {author.id === user?.id ? <Button
                variant="outline"
                className="full-width"
                onClick={() => setContribute(g.id)}
              >
                <Plus size={16} />
                Registrar aporte
              </Button> : <p className="field-help">Somente o autor pode registrar aportes nesta meta.</p>}
            </Panel>
          );
        })}
      </div>
      {!visibleGoals.length && (
        <Panel>
          <Empty
            title="O que você quer conquistar?"
            description="Crie sua primeira meta e acompanhe sua evolução."
          />
        </Panel>
      )}
      <div className="notice">
        Metas organizam valores reservados. Registrar um aporte não movimenta
        suas contas nem soma novamente ao patrimônio.
      </div>
      {adding && (
        <QuickForm
          title="Nova meta"
          onClose={() => setAdding(false)}
          fields={[
            { name: "name", label: "Nome do objetivo" },
            {
              name: "target",
              label: "Valor desejado (R$)",
              type: "money",
              min: 1,
            },
            {
              name: "saved",
              label: "Já reservado (R$)",
              type: "money",
              value: 0,
            },
            {
              name: "deadline",
              label: "Data desejada",
              type: "date",
              value: today(),
            },
          ]}
          onSubmit={(f) =>
            update("Meta criada", str(f, "name"), (s) => ({
              ...s,
              goals: [
                ...s.goals,
                {
                  id: uid(),
                  name: str(f, "name"),
                  target: cents(f, "target"),
                  saved: cents(f, "saved"),
                  deadline: str(f, "deadline"),
                  icon: "target",
                  color: "#205d48",
                  contributions: [],
                },
              ],
            }))
          }
        />
      )}
      {contribute && (
        <QuickForm
          title="Registrar aporte"
          description={state.goals.find((g) => g.id === contribute)?.name}
          onClose={() => setContribute(undefined)}
          fields={[
            {
              name: "amount",
              label: "Valor reservado (R$)",
              type: "money",
              min: 1,
            },
            { name: "date", label: "Data", type: "date", value: today() },
          ]}
          onSubmit={(f) =>
            update(
              "Aporte registrado",
              state.goals.find((g) => g.id === contribute)!.name,
              (s) => ({
                ...s,
                goals: s.goals.map((g) =>
                  g.id === contribute
                    ? {
                        ...g,
                        saved: g.saved + cents(f, "amount"),
                        contributions: [
                          ...g.contributions,
                          {
                            id: uid(),
                            amount: cents(f, "amount"),
                            date: str(f, "date"),
                          },
                        ],
                      }
                    : g,
                ),
              }),
            )
          }
        />
      )}
    </div>
  );
}
export function Investments() {
  const { state, update } = useStore(),
    [adding, setAdding] = useState(false),
    [editing, setEditing] = useState<string>();
  const total = sum(state.investments, (i) => i.current),
    cost = sum(state.investments, (i) => i.invested);
  return (
    <>
      <PageHeading
        title="Investimentos"
        description="Acompanhe o patrimônio que você está construindo."
        action={
          <Button onClick={() => setAdding(true)}>
            <Plus size={17} />
            Adicionar investimento
          </Button>
        }
      />
      <div className="metrics-grid three">
        <Metric
          label="Patrimônio investido"
          value={money(total)}
          detail="Valores atualizados manualmente"
          icon={<TrendingUp size={18} />}
          tone="metric-featured"
        />
        <Metric
          label="Capital registrado"
          value={money(cost)}
          detail="Custo informado dos ativos atuais"
          icon={<Wallet size={18} />}
        />
        <Metric
          label="Variação acumulada"
          tone={
            total - cost < 0
              ? "metric-expense"
              : total - cost > 0
                ? "metric-income"
                : ""
          }
          value={money(total - cost)}
          detail={
            cost
              ? `${(((total - cost) / cost) * 100).toFixed(2)}% sobre o capital registrado`
              : "Adicione seu primeiro investimento"
          }
          icon={<TrendingUp size={18} />}
        />
      </div>
      <Panel
        title="Sua carteira"
        description="Um lugar para acompanhar cada parte do seu patrimônio."
      >
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Investimento</th>
                <th>Classe</th>
                <th>Capital registrado</th>
                <th>Valor atual</th>
                <th>Variação</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {state.investments.map((i) => (
                <tr key={i.id}>
                  <td>
                    <strong>{i.name}</strong>
                  </td>
                  <td>
                    <Badge>{i.type}</Badge>
                  </td>
                  <td>{money(i.invested)}</td>
                  <td className="sensitive">{money(i.current)}</td>
                  <td
                    className={
                      i.current >= i.invested ? "text-green" : "text-red"
                    }
                  >
                    {money(i.current - i.invested)}
                  </td>
                  <td>
                    <Button variant="outline" onClick={() => setEditing(i.id)}>
                      Atualizar
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!state.investments.length && (
            <Empty
              title="Seu patrimônio, bem acompanhado"
              description="Adicione os ativos que você já possui."
            />
          )}
        </div>
      </Panel>
      <div className="notice">
        Controle manual, sem conexão com corretoras ou cotações em tempo real.
        Atualizações de ativos não debitam suas contas automaticamente.
      </div>
      {(adding || editing) && (
        <QuickForm
          title={editing ? "Atualizar investimento" : "Adicionar investimento"}
          onClose={() => {
            setAdding(false);
            setEditing(undefined);
          }}
          fields={[
            {
              name: "name",
              label: "Nome do ativo",
              value: state.investments.find((i) => i.id === editing)?.name,
            },
            {
              name: "type",
              label: "Classe",
              value: state.investments.find((i) => i.id === editing)?.type,
              options: [
                "Renda fixa",
                "Tesouro direto",
                "Renda variável",
                "Fundos",
                "Outros",
              ].map((v) => ({ value: v, label: v })),
            },
            {
              name: "invested",
              label: "Capital registrado (R$)",
              type: "money",
              value:
                state.investments.find((i) => i.id === editing)?.invested ?? "",
            },
            {
              name: "current",
              label: "Valor atual (R$)",
              type: "money",
              value:
                state.investments.find((i) => i.id === editing)?.current ?? "",
            },
          ]}
          onSubmit={(f) =>
            update(
              editing ? "Investimento atualizado" : "Investimento adicionado",
              str(f, "name"),
              (s) => {
                const item = {
                  id: editing || uid(),
                  name: str(f, "name"),
                  type: str(f, "type"),
                  invested: cents(f, "invested"),
                  current: cents(f, "current"),
                };
                return {
                  ...s,
                  investments: editing
                    ? s.investments.map((i) => (i.id === editing ? item : i))
                    : [...s.investments, item],
                };
              },
            )
          }
        />
      )}
    </>
  );
}
