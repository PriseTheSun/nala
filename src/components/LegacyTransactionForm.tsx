import { useState, type FormEvent } from 'react';
import { api } from '../lib/api';
import { today } from '../lib/finance';
import { sharedEntrySchema, type SharedEntry, type SharedEntryInput } from '../lib/sharing';
import { Button, Field, Input, Modal } from './ui';
import { MoneyInput } from './MoneyInput';
export function LegacyTransactionForm({ ledgerId, entry, month, onClose, onSaved }: { ledgerId: string; entry?: SharedEntry; month: string; onClose: () => void; onSaved: () => Promise<void> }) {
  const [amount, setAmount] = useState(entry ? String(entry.data.amount) : '');
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    const result = sharedEntrySchema.safeParse({ description: form.get('description'), kind: form.get('kind'), amount: Number(amount), date: form.get('date'), category: form.get('category'), status: form.get('status'), ...(form.get('status') === 'paid' ? { paidDate: form.get('paidDate') || form.get('date') } : {}) });
    if (!result.success) return setError(result.error.issues[0]?.message || 'Confira os campos.');
    setBusy(true); setError('');
    try { await api(`/sharing/${ledgerId}/transactions${entry ? '/' + entry.id : ''}`, { method: entry ? 'PATCH' : 'POST', body: JSON.stringify({ data: result.data, ...(entry ? { revision: entry.revision } : {}) }) }); await onSaved(); }
    catch(e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  const data: Partial<SharedEntryInput> = entry?.data || {};
  return <Modal open title={entry ? 'Editar movimentação compartilhada' : 'Nova movimentação compartilhada'} description="O lançamento fica visível para os dois participantes. Apenas você poderá alterá-lo." onClose={() => { if (!busy) onClose(); }}><form onSubmit={save}><div className="form-grid">
    <Field label="Descrição"><Input name="description" required maxLength={500} defaultValue={data.description} /></Field><Field label="Tipo"><select name="kind" defaultValue={data.kind || 'expense'}><option value="expense">Despesa</option><option value="income">Receita</option></select></Field>
    <Field label="Valor"><MoneyInput required min={1} value={amount} onValueChange={setAmount} /></Field><Field label="Data"><Input type="date" name="date" required defaultValue={data.date || (today().startsWith(month) ? today() : month + '-01')} /></Field>
    <Field label="Categoria"><Input name="category" required maxLength={500} defaultValue={data.category || 'Outros'} /></Field><Field label="Situação"><select name="status" defaultValue={data.status || 'planned'}><option value="planned">Pendente</option><option value="paid">Confirmado</option><option value="canceled">Cancelado</option></select></Field>
    <Field label="Data da confirmação" hint="Usada somente para lançamentos confirmados. Se vazia, será usada a data do lançamento."><Input type="date" name="paidDate" defaultValue={data.paidDate} /></Field>
  </div>{error && <p className="field-error" role="alert">{error}</p>}<div className="modal-actions"><Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cancelar</Button><Button disabled={busy}>{busy ? 'Salvando…' : 'Salvar compartilhado'}</Button></div></form></Modal>;
}
