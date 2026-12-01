import { useId, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Check, FilePenLine } from "lucide-react";
import {
  draftModules,
  activeDraftModules,
  isDraftEnabled,
  type ChatDraft,
  type ChatInteraction,
} from "../lib/chat-actions";
import { useStore } from "../lib/store";
import { Button, Field, Input } from "./ui";
import { MoneyInput } from "./MoneyInput";

export function draftFromInputs(
  draft: ChatDraft,
  values: Record<string, string>,
): ChatDraft {
  return {
    kind: draft.kind,
    fields: draftModules[draft.kind].fields.map((field) => {
      const value = values[field.name]?.trim() || null;
      return { name: field.name, value };
    }),
  };
}

export function ChatDraftForm({
  conversationId,
  turnId,
  interaction,
  active,
  disabled,
  onChange,
  onSaved,
}: {
  conversationId: string;
  turnId: string;
  interaction: ChatInteraction & { draft: ChatDraft };
  active: boolean;
  disabled: boolean;
  onChange: (draft: ChatDraft) => void;
  onSaved: (interaction: ChatInteraction) => void;
}) {
  const { state, saveChatDraft } = useStore();
  const { draft, applied } = interaction;
  const module = activeDraftModules[draft.kind as keyof typeof activeDraftModules] ?? draftModules[draft.kind];
  const heading = useId();
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      draft.fields.map((field) => [
        field.name,
        field.value || "",
      ]),
    ),
  );
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  async function save(event: FormEvent) {
    event.preventDefault();
    if (disabled || submitting) return;
    setError("");
    setSubmitting(true);
    try {
      const edited = draftFromInputs(draft, values);
      onSaved(await saveChatDraft(conversationId, turnId, edited));
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar. Tente novamente.",
      );
    } finally {
      setSubmitting(false);
    }
  }
  if (applied)
    return (
      <div className="chat-record-receipt" role="status">
        <Check size={16} aria-hidden="true" />
        <span>Salvo em {module.module}</span>
        <Link to={module.route}>
          Ver registro <ArrowUpRight size={14} aria-hidden="true" />
        </Link>
      </div>
    );
  if (!isDraftEnabled(draft.kind))
    return <p className="chat-draft-previous">Este módulo não está mais disponível. Continue em Movimentações ou Metas.</p>;
  if (!active)
    return (
      <p className="chat-draft-previous">
        <FilePenLine size={15} aria-hidden="true" /> {module.title} · etapa
        anterior
      </p>
    );
  return (
    <form className="chat-draft-form" onSubmit={save} aria-labelledby={heading}>
      <div className="chat-draft-heading">
        <FilePenLine size={18} aria-hidden="true" />
        <h3 id={heading}>{module.title}</h3>
        <span>Rascunho</span>
      </div>
      <p>
        Complete aqui ou continue me contando no chat. Revise antes de salvar.
      </p>
      <fieldset disabled={disabled || submitting} className="chat-draft-fields">
        {module.fields.map((field) => {
          let options = field.options;
          if (field.type === "account")
            options = state.accounts.map((a) => [a.id, a.name]);
          if (field.type === "card")
            options = state.cards
              .filter((c) => c.accountId === values.accountId)
              .map((c) => [c.id, c.name]);
          const change = (value: string) => {
            const next = { ...values, [field.name]: value };
            if (field.name === "accountId") next.cardId = "";
            setValues(next);
            setError("");
            onChange(draftFromInputs(draft, next));
          };
          return (
            <Field
              key={field.name}
              label={
                values.cardId &&
                (field.name === "date" || field.name === "firstDate")
                  ? "Primeiro vencimento"
                  : field.label
              }
              hint={
                field.type === "account" && !state.accounts.length
                  ? "Peça à Nala para cadastrar uma conta primeiro."
                  : values.cardId &&
                      (field.name === "date" || field.name === "firstDate")
                    ? "Informe o vencimento da fatura, não a data da compra."
                    : undefined
              }
            >
              {options ? (
                <select
                  className="input"
                  required={!field.optional}
                  value={values[field.name] || ""}
                  onChange={(e) => change(e.target.value)}
                >
                  <option value="">
                    {field.optional ? "Sem cartão" : "Selecione"}
                  </option>
                  {options.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              ) : field.type === "money" ? (
                <MoneyInput
                  value={values[field.name] || ""}
                  onValueChange={change}
                  min={field.name === "openingBalance" ? -100_000_000_000
                    : ["saved", "current", "invested"].includes(field.name) ? 0 : 1}
                  required={!field.optional}
                />
              ) : (
                <Input
                  type={
                    field.type === "date" ||
                    field.type === "month" ||
                    field.type === "number"
                      ? field.type
                      : "text"
                  }
                  inputMode={
                    field.name === "last4" ? "numeric" : undefined
                  }
                  value={values[field.name] || ""}
                  onChange={(e) => change(e.target.value)}
                  required={!field.optional}
                  maxLength={field.name === "last4" ? 4 : 500}
                  pattern={field.name === "last4" ? "[0-9]{4}" : undefined}
                  min={field.type === "number" ? 1 : undefined}
                  max={field.type === "number" ? 28 : undefined}
                />
              )}
            </Field>
          );
        })}
      </fieldset>
      {error && (
        <p className="chat-draft-error" role="alert">
          {error}
        </p>
      )}
      <div className="chat-draft-footer">
        <span>
          {module.module}
          {draft.kind === "recurrence" ? " · repetição mensal" : ""}
        </span>
        <Button disabled={disabled || submitting}>
          {submitting ? "Salvando…" : "Salvar registro"}
        </Button>
      </div>
    </form>
  );
}
