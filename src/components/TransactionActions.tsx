import * as Dropdown from "@radix-ui/react-dropdown-menu";
import { Check, MoreHorizontal, Pencil, RotateCcw, Trash2 } from "lucide-react";
import type { Transaction } from "../lib/model";
import { Tooltip } from "./Tooltip";

export function TransactionActions({ transaction, disabled, onStatus, onEdit, onDelete }: {
  transaction: Transaction; disabled: boolean;
  onStatus: () => void; onEdit: () => void; onDelete: () => void;
}) {
  if (transaction.kind === "invoice_payment") return null;
  const canConfirm = !transaction.cardId && (transaction.kind === "income" || transaction.kind === "expense");
  const paid = transaction.status === "paid";
  return <Dropdown.Root>
    <Tooltip content={`Ações de ${transaction.description}`}>
      <Dropdown.Trigger type="button" className="button button-ghost icon-button transaction-actions-trigger"
        aria-label={`Ações de ${transaction.description}`} disabled={disabled}>
        <MoreHorizontal size={18} />
      </Dropdown.Trigger>
    </Tooltip>
    <Dropdown.Portal>
      <Dropdown.Content className="conversation-menu" align="end" sideOffset={6} collisionPadding={12}>
        {canConfirm && <Dropdown.Item onSelect={onStatus}>
          {paid ? <RotateCcw size={16} /> : <Check size={16} />}
          {paid ? "Marcar como pendente" : transaction.kind === "income" ? "Marcar como recebido" : "Marcar como pago"}
        </Dropdown.Item>}
        <Dropdown.Item onSelect={onEdit}><Pencil size={16} />Editar lançamento</Dropdown.Item>
        <Dropdown.Separator />
        <Dropdown.Item className="destructive" onSelect={onDelete}><Trash2 size={16} />Excluir lançamento</Dropdown.Item>
      </Dropdown.Content>
    </Dropdown.Portal>
  </Dropdown.Root>;
}
