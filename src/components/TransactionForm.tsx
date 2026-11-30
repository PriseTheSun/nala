import { useState, type FormEvent } from "react";
import { Repeat2, Layers, CircleHelp } from "lucide-react";
import { Button, Field, Input, Modal } from "./ui";
import { categories, uid, type Transaction } from "../lib/model";
import { useStore } from "../lib/store";
import {
  today,
  money,
  splitInstallments,
  expandRecurrences,
  invoice,
} from "../lib/finance";
export function TransactionForm({
  onClose,
  editing,
}: {
  onClose: () => void;
  editing?: Transaction;
}) {
  const { state, update, saving } = useStore();
  const [kind, setKind] = useState<Transaction["kind"]>(
    editing?.kind ?? "expense",
  );
  const [payment, setPayment] = useState(
    editing?.cardId
      ? `card:${editing.cardId}`
      : `account:${editing?.accountId || state.accounts[0]?.id || ""}`,
  );
  const [frequency, setFrequency] = useState("once");
  const [amount, setAmount] = useState(
    editing ? String(editing.amount / 100) : "",
  );
  const [count, setCount] = useState(2);
  const [error, setError] = useState("");
  const card = payment.startsWith("card:");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const f = new FormData(e.currentTarget),
      value = Math.round(Number(amount) * 100);
    const selectedCard = card
      ? state.cards.find((c) => c.id === payment.slice(5))
      : undefined;
    const date = String(f.get("date")),
      accountId = selectedCard?.accountId ?? payment.slice(8);
    if (!Number.isSafeInteger(value) || value <= 0 || value > 100_000_000_000)
      return setError("Informe um valor válido.");
    if (!state.accounts.some((a) => a.id === accountId))
      return setError("Cadastre uma conta antes de lançar.");
    if (kind === "transfer" && f.get("target") === accountId)
      return setError("Escolha duas contas diferentes.");
    if (
      editing?.cardId &&
      invoice(state, editing.cardId, editing.date.slice(0, 7)).paid > 0
    )
      return setError(
        "Desfaça o pagamento desta fatura na tela de cartões antes de editar.",
      );
    const base: Omit<Transaction, "id"> = {
      description: String(f.get("description")).trim(),
      kind,
      amount: value,
      date,
      accountId,
      category:
        kind === "transfer" ? "Transferência" : String(f.get("category")),
      status:
        !card && f.get("status") === "paid" && date <= today()
          ? "paid"
          : "planned",
      ...(card ? { cardId: selectedCard!.id } : {}),
      ...(kind === "transfer"
        ? { targetAccountId: String(f.get("target")) }
        : {}),
    };
    let transactions: Transaction[];
    try {
      transactions = splitInstallments(
        base,
        frequency === "installments" ? count : 1,
      );
    } catch {
      return setError(
        "O valor precisa ser de pelo menos um centavo por parcela (máximo 120 parcelas).",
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
            accountId,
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
    if (ok) onClose();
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
            ["transfer", "Transferência"],
          ].map(([value, label]) => (
            <button
              type="button"
              key={value}
              className={kind === value ? "active" : ""}
              disabled={!!editing}
              onClick={() => {
                setKind(value as Transaction["kind"]);
                setPayment(`account:${state.accounts[0]?.id || ""}`);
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
                ? "Valor total contratado (R$)"
                : "Valor (R$)"
            }
          >
            <Input
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              max="1000000000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0,00"
              required
            />
          </Field>
          <Field label={card ? "Primeiro vencimento" : "Data"}>
            <Input
              name="date"
              type="date"
              defaultValue={editing?.date || today()}
              required
            />
          </Field>
        </div>
        <div className="form-grid">
          {kind !== "transfer" && (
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
          )}
          <Field
            label={kind === "transfer" ? "Conta de origem" : "Conta ou cartão"}
          >
            <select
              value={payment}
              onChange={(e) => setPayment(e.target.value)}
              required
            >
              {state.accounts.map((a) => (
                <option value={`account:${a.id}`} key={a.id}>
                  {a.institution} · {a.name}
                </option>
              ))}
              {kind === "expense" &&
                state.cards.map((c) => (
                  <option value={`card:${c.id}`} key={c.id}>
                    Cartão {c.name} · {c.last4}
                  </option>
                ))}
            </select>
          </Field>
          {kind === "transfer" && (
            <Field label="Conta de destino">
              <select
                name="target"
                defaultValue={editing?.targetAccountId || state.accounts[1]?.id}
              >
                {state.accounts.map((a) => (
                  <option value={a.id} key={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
        </div>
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
              <div className="installment-info">
                <Field label="Número de parcelas">
                  <Input
                    type="number"
                    min={2}
                    max={120}
                    value={count}
                    onChange={(e) => setCount(Number(e.target.value))}
                    required
                  />
                </Field>
                <p>
                  {count} parcelas de aproximadamente{" "}
                  <b>
                    {money(
                      Math.round(
                        (Number(amount || 0) * 100) / Math.max(count, 1),
                      ),
                    )}
                  </b>
                  . Diferenças de centavos são distribuídas nas primeiras
                  parcelas.
                </p>
              </div>
            )}
            {frequency === "recurring" && (
              <div className="notice">
                Repetição mensal, com projeção automática dos próximos 12 meses.
              </div>
            )}
          </>
        )}
        {card ? (
          <div className="notice">
            A compra entra na fatura do mês de vencimento escolhido. O saldo da
            conta muda quando você paga a fatura.
          </div>
        ) : (
          <Field label="Situação">
            <select name="status" defaultValue={editing?.status || "paid"}>
              <option value="paid">Confirmado (recebido ou pago)</option>
              <option value="planned">Previsto</option>
            </select>
            <small>Lançamentos futuros ficam como previstos.</small>
          </Field>
        )}
        {editing?.installment && (
          <p className="muted">
            A edição afeta somente a parcela {editing.installment}/
            {editing.installments}.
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
          <Button disabled={saving || !state.accounts.length}>
            {saving ? "Salvando…" : "Salvar lançamento"}
          </Button>
        </div>
        {!state.accounts.length && (
          <p className="form-error">
            Cadastre sua primeira conta na página Contas.
          </p>
        )}
      </form>
    </Modal>
  );
}
