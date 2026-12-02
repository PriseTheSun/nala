import { useState, type FormEvent } from "react";
import { Repeat2, Layers, CircleHelp } from "lucide-react";
import { Button, Field, Input, Modal } from "./ui";
import { MoneyInput } from "./MoneyInput";
import { categories, uid, type Transaction } from "../lib/model";
import { useStore } from "../lib/store";
import {
  today,
  money,
  createInstallments,
  expandRecurrences,
  transactionStatusLabel,
} from "../lib/finance";
import { useToday } from "../lib/use-today";
export function TransactionForm({
  onClose,
  editing,
}: {
  onClose: () => void;
  editing?: Transaction;
}) {
  const { update, saving, setMonth } = useStore();
  const referenceDate = useToday();
  const [date, setDate] = useState(editing?.date || referenceDate);
  const [status, setStatus] = useState<"planned" | "paid">(
    editing?.status === "paid" ? "paid" : "planned",
  );
  const [paidDate, setPaidDate] = useState(
    editing?.paidDate ||
      (editing?.status === "paid" && editing.date <= referenceDate
        ? editing.date
        : referenceDate),
  );
  const [kind, setKind] = useState<Transaction["kind"]>(
    editing?.kind ?? "expense",
  );
  const [frequency, setFrequency] = useState("once");
  const [amount, setAmount] = useState(
    editing ? String(editing.amount) : "",
  );
  const [installmentAmount, setInstallmentAmount] = useState("");
  const [currentInstallment, setCurrentInstallment] = useState(String(editing?.installment ?? ""));
  const [count, setCount] = useState("");
  const [error, setError] = useState("");
  const editingInstallment = Boolean(editing?.installment && editing.installments);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const f = new FormData(e.currentTarget),
      value = Number(frequency === "installments" ? installmentAmount : amount);
    const date = String(f.get("date"));
    if (!Number.isSafeInteger(value) || value <= 0 || value > 100_000_000_000)
      return setError("Informe um valor válido.");
    if (
      frequency === "installments" &&
      (!Number.isInteger(Number(count)) || Number(count) < 2 || Number(count) > 120)
    )
      return setError("Informe o número de parcelas, entre 2 e 120.");
    if (editing?.installment && editing.installments &&
      (!Number.isInteger(Number(currentInstallment)) || Number(currentInstallment) < 1 || Number(currentInstallment) > editing.installments))
      return setError(`Informe a parcela atual entre 1 e ${editing.installments}.`);
    if (status === "paid" && (!paidDate || paidDate > today()))
      return setError(
        "Informe a data em que o pagamento ou recebimento ocorreu, até hoje.",
      );
    const base: Omit<Transaction, "id"> = {
      description: String(f.get("description")).trim(),
      kind,
      amount: value,
      date,
      accountId: editing?.accountId,
      category:
        kind === "transfer" ? "Transferência" : String(f.get("category")),
      status,
      paidDate: status === "paid" ? paidDate : undefined,
      ...(editing?.cardId ? { cardId: editing.cardId } : {}),
      ...(kind === "transfer"
        ? { targetAccountId: editing?.targetAccountId }
        : {}),
    };
    let transactions: Transaction[];
    try {
      transactions = createInstallments(
        base,
        frequency === "installments" ? Number(count) : 1,
      );
    } catch {
      return setError(
        "Informe o valor exato de cada parcela e uma quantidade entre 2 e 120.",
      );
    }
    const ok = await update(
      editing ? "Lançamento atualizado" : "Lançamento criado",
      base.description,
      (s) => {
        if (editing)
          return {
            ...s,
            transactions: s.transactions.map((t) =>
              t.id === editing.id
                ? {
                    ...editing,
                    ...base,
                    ...(editing.installment && editing.installments ? { installment: Number(currentInstallment) } : {}),
                    cardId: base.cardId,
                    targetAccountId: base.targetAccountId,
                  }
                : t,
            ),
          };
        if (
          frequency === "recurring" &&
          (kind === "income" || kind === "expense")
        ) {
          const recurrenceId = uid();
          const recurrence = {
            id: recurrenceId,
            description: base.description,
            kind,
            amount: value,
            category: base.category,
            accountId: base.accountId,
            cardId: base.cardId,
            firstDate: date,
          };
          return expandRecurrences({
            ...s,
            recurrences: [...s.recurrences, recurrence],
            transactions: [
              ...s.transactions,
              { ...transactions[0], recurrenceId },
            ],
          });
        }
        return { ...s, transactions: [...s.transactions, ...transactions] };
      },
    );
    if (ok) {
      setMonth(date.slice(0, 7));
      onClose();
    }
  }
  return (
    <Modal
      open
      onClose={onClose}
      title={editing ? "Editar lançamento" : "Novo lançamento"}
      description="Cada movimento conta para o seu próximo passo."
    >
      <form onSubmit={submit}>
        <div className="segmented">
          {[
            ["expense", "Saída"],
            ["income", "Entrada"],
            ...(editing?.kind === "transfer" ? [["transfer", "Transferência"]] : []),
          ].map(([value, label]) => (
            <button
              type="button"
              key={value}
              data-kind={value}
              className={kind === value ? "active" : ""}
              disabled={!!editing}
              onClick={() => {
                setKind(value as Transaction["kind"]);
                setFrequency("once");
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <Field label="Descrição">
          <Input
            name="description"
            autoFocus
            placeholder="Ex.: Supermercado"
            defaultValue={editing?.description}
            required
            maxLength={200}
          />
        </Field>
        <div className="form-grid">
          <Field
            label={
              frequency === "installments"
                ? "Valor da parcela (R$)"
                : editing?.installment
                  ? "Valor desta parcela (R$)"
                  : "Valor (R$)"
            }
          >
            <MoneyInput
              min={1}
              value={frequency === "installments" ? installmentAmount : amount}
              onValueChange={
                frequency === "installments" ? setInstallmentAmount : setAmount
              }
              required
            />
          </Field>
          <Field label="Vencimento">
            <Input
              name="date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </Field>
        </div>
        {kind !== "transfer" && (
          <div className="form-grid transaction-category-installments">
            <Field label="Categoria">
              <select
                name="category"
                defaultValue={
                  editing?.category ||
                  (kind === "income" ? "Salário" : "Alimentação")
                }
              >
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field
              label={editingInstallment ? "Parcela atual" : "Número de parcelas"}
              hint={editingInstallment ? `De um total de ${editing!.installments} parcelas.` : undefined}
            >
              <Input
                name={editingInstallment ? "currentInstallment" : "installmentCount"}
                type="number"
                min={editingInstallment ? 1 : 2}
                max={editingInstallment ? editing!.installments : 120}
                step={1}
                inputMode="numeric"
                placeholder="Ex.: 12"
                disabled={!editingInstallment && (!!editing || frequency !== "installments")}
                required={editingInstallment || frequency === "installments"}
                value={editingInstallment ? currentInstallment : count}
                onChange={(event) => (editingInstallment ? setCurrentInstallment : setCount)(event.target.value)}
              />
            </Field>
          </div>
        )}
        {!editing && kind !== "transfer" && (
          <>
            <div className="form-separator" />
            <Field label="Como esse lançamento acontece?">
              <div className="frequency-options">
                {[
                  ["once", "Uma vez", CircleHelp],
                  ["installments", "Parcelado", Layers],
                  ["recurring", "Todo mês", Repeat2],
                ].map(([value, label, Icon]) => {
                  const I = Icon as typeof Layers;
                  return (
                    <button
                      type="button"
                      key={String(value)}
                      className={frequency === value ? "active" : ""}
                      aria-pressed={frequency === value}
                      onClick={() => setFrequency(String(value))}
                    >
                      <I size={18} />
                      {String(label)}
                    </button>
                  );
                })}
              </div>
            </Field>
            {frequency === "installments" && (
              <p className="installment-summary" role="status">
                {Number.isInteger(Number(count)) &&
                Number(count) >= 2 && Number(count) <= 120 &&
                Number(installmentAmount) > 0 &&
                Number(installmentAmount) <= 100_000_000_000 ? (
                  <>
                    {count} parcelas de <b>{money(Number(installmentAmount))}</b>.
                    {" "}Total: <b>{money(Number(installmentAmount) * Number(count))}</b>.
                  </>
                ) : (
                  "Informe a quantidade e o valor de cada parcela para conferir o total."
                )}
              </p>
            )}
            {frequency === "recurring" && (
              <div className="notice">
                Repetição mensal, com projeção automática dos próximos 12 meses.
              </div>
            )}
          </>
        )}
        <>
            <Field label="Status">
              <select
                name="status"
                value={status}
                onChange={(e) => setStatus(e.target.value as "planned" | "paid")}
              >
                <option value="planned">
                  {transactionStatusLabel(
                    { kind, status: "planned", date },
                    referenceDate,
                  )}
                </option>
                <option value="paid">
                  {transactionStatusLabel(
                    { kind, status: "paid", date },
                    referenceDate,
                  )}
                </option>
              </select>
              <small>
                Atrasado é aplicado automaticamente após o vencimento, enquanto
                o lançamento não estiver pago ou recebido.
              </small>
            </Field>
            {status === "paid" && (
              <Field
                label={
                  kind === "income"
                    ? "Data de recebimento"
                    : kind === "transfer"
                      ? "Data da transferência"
                      : "Data de pagamento"
                }
              >
                <Input
                  name="paidDate"
                  type="date"
                  value={paidDate}
                  onChange={(e) => setPaidDate(e.target.value)}
                  max={referenceDate}
                  required
                />
              </Field>
            )}
        </>
        {editing?.installment && (
          <p className="muted">
            A edição afeta somente este lançamento. As demais parcelas mantêm seus números, valores e vencimentos.
          </p>
        )}
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <div className="modal-actions">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button disabled={saving}>
            {saving ? "Salvando…" : "Salvar lançamento"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
