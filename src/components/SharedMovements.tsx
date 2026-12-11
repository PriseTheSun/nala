import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Pencil, Trash2, RefreshCw } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useStore } from '../lib/store';
import { money, formatDate, today } from '../lib/finance';
import { sharedEntrySchema, type SharedEntry, type SharedEntryInput, type SharedLedgerView } from '../lib/sharing';
import { Avatar } from './Avatar';
import { Badge, Button, Empty, Field, Input, Modal, Panel } from './ui';
import { MoneyInput } from './MoneyInput';
import { ledgerStatus } from './SharingSettings';
type EntryPage = { items: SharedEntry[]; total: number; page: number; readOnly: boolean };
export function SharedMovements() {
  const { user } = useAuth();
  const { state, month, toast } = useStore();
  const [params, setParams] = useSearchParams();
  const [ledgers, setLedgers] = useState<SharedLedgerView[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [page, setPage] = useState(1);
  const [records, setRecords] = useState<EntryPage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<SharedEntry | 'new' | null>(null);
  const [deleting, setDeleting] = useState<SharedEntry | null>(null);
  const [copying, setCopying] = useState(false);
  const [busy, setBusy] = useState(false);
  const sequence = useRef(0);
  const selected = ledgers.find(l => l.id === params.get('ledger')) || ledgers.find(l => l.status === 'active') || ledgers[0];
  const id = selected?.id;
  const active = selected?.status === 'active';
  const personal = state.transactions.filter(t => ['income', 'expense'].includes(t.kind) && t.date.startsWith(month));
  const refreshLedgers = useCallback(async () => {
    try { setLedgers(await api('/sharing')); setError(''); }
    catch(e) { setError((e as Error).message); setRecords(null); }
    finally { setLoaded(true); }
  }, []);
  const refreshEntries = useCallback(async () => {
    if (!id) return;
    const request = ++sequence.current; setLoading(true);
    try { const result = await api<EntryPage>(`/sharing/${id}/transactions?month=${month}&page=${page}`); if (request === sequence.current) { setRecords(result); setError(''); } }
    catch(e) { if (request === sequence.current) { setError((e as Error).message); setRecords(null); } }
    finally { if (request === sequence.current) setLoading(false); }
  }, [id, month, page]);
  useEffect(() => { void refreshLedgers(); }, [refreshLedgers]);
  useEffect(() => { setPage(1); setEditing(null); setCopying(false); setDeleting(null); }, [id, month]);
  useEffect(() => { setRecords(null); void refreshEntries(); return () => { sequence.current++; }; }, [refreshEntries, selected?.status]);
  useEffect(() => {
    const update = () => { if (!document.hidden) { void refreshLedgers(); void refreshEntries(); } };
    const timer = setInterval(update, 15000); window.addEventListener('focus', update); document.addEventListener('visibilitychange', update);
    return () => { clearInterval(timer); window.removeEventListener('focus', update); document.removeEventListener('visibilitychange', update); };
  }, [refreshLedgers, refreshEntries]);
  async function copy(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const sourceId = new FormData(event.currentTarget).get('sourceId'); setBusy(true); setError('');
    try { await api(`/sharing/${id}/transactions`, { method: 'POST', body: JSON.stringify({ sourceId }) }); setCopying(false); toast('Cópia incluída na área compartilhada.'); await refreshEntries(); }
    catch(e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  async function remove() {
    if (!deleting) return; setBusy(true); setError('');
    try { await api(`/sharing/${id}/transactions/${deleting.id}`, { method: 'DELETE', body: JSON.stringify({ revision: deleting.revision }) }); setDeleting(null); toast('Lançamento compartilhado excluído.'); await refreshEntries(); }
    catch(e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return <Panel title="Movimentações compartilhadas" description="Estes registros não alteram os totais pessoais, os relatórios ou a análise de IA." action={<Link className="text-link" to="/configuracoes#compartilhamento">Gerenciar compartilhamentos</Link>}>
    {error && <p className="field-error" role="alert">{error} <Button variant="ghost" onClick={() => { void refreshLedgers(); void refreshEntries(); }}><RefreshCw size={14} />Tentar novamente</Button></p>}
    {!loaded && <p role="status">Carregando áreas compartilhadas…</p>}
    {loaded && !selected && !error && <Empty title="Compartilhe só o que você escolher" description="Envie um convite pelas configurações. A área fica disponível após o aceite por e-mail." action={<Link className="button button-default" to="/configuracoes#compartilhamento">Convidar uma pessoa</Link>} />}
    {selected && <>
      <div className="shared-toolbar"><Field label="Área compartilhada"><select value={selected.id} onChange={e => setParams(previous => { const next = new URLSearchParams(previous); next.set('ledger', e.target.value); return next; })}>{ledgers.map(l => <option key={l.id} value={l.id}>{l.name} · {ledgerStatus[l.status]}</option>)}</select></Field><Badge tone={active ? 'green' : 'neutral'}>{ledgerStatus[selected.status]}</Badge></div>
      {selected.status === 'revoked' ? <p className="sharing-feedback">Compartilhamento encerrado. Você pode consultar somente os lançamentos que criou. O histórico não permite alterações.</p> : !active ? <p className="sharing-feedback">A área fica disponível após a confirmação pelo link enviado ao e-mail. Convites expirados precisam ser enviados novamente pelas configurações.</p> : <div className="shared-toolbar"><div className="sharing-members">{selected.members.map(person => <span key={person.id}><Avatar profile={person} /><span>{person.name}</span></span>)}</div><div className="sharing-actions"><Button variant="outline" onClick={() => { setError(''); setCopying(true); }}>Incluir lançamento pessoal</Button><Button onClick={() => { setError(''); setEditing('new'); }}><Plus size={16} />Novo compartilhado</Button></div></div>}
      {loading && <p role="status">Atualizando movimentações…</p>}
      {records && <><div className="table-scroll"><table className="mobile-stacked-table shared-table" role="table" aria-label="Movimentações compartilhadas"><thead><tr>{['Movimentação', 'Autor', 'Data', 'Valor', 'Situação', 'Ações'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead><tbody>{records.items.map(row => {
        const author = selected.members.find(p => p.id === row.creatorId) || (row.creatorId === user?.id ? { id: user.id, ...state.profile } : { id: row.creatorId, name: 'Participante' });
        const own = row.creatorId === user?.id;
        return <tr key={row.id}><td><strong>{row.data.description}</strong><div className="table-subtext">{row.data.category} · {row.data.kind === 'income' ? 'Receita' : 'Despesa'}</div>{row.sourceTransactionId && <small>Cópia independente de um lançamento pessoal</small>}</td>
          <td><span className="mobile-cell-label" aria-hidden="true">Autor</span><div className="mobile-cell-content shared-author"><Avatar profile={author} /><span>{author.name}{own ? ' (você)' : ''}</span></div></td>
          <td><span className="mobile-cell-label" aria-hidden="true">Data</span><span className="mobile-cell-content">{formatDate(row.data.date)}</span></td>
          <td><span className="mobile-cell-label" aria-hidden="true">Valor</span><span className={`mobile-cell-content sensitive ${row.data.kind === 'income' ? 'text-green' : 'text-red'}`}>{money(row.data.amount)}</span></td>
          <td><span className="mobile-cell-label" aria-hidden="true">Situação</span><div className="mobile-cell-content"><Badge tone={row.data.status === 'paid' ? 'green' : row.data.status === 'canceled' ? 'neutral' : 'amber'}>{row.data.status === 'paid' ? 'Confirmado' : row.data.status === 'canceled' ? 'Cancelado' : 'Pendente'}</Badge></div></td>
          <td><span className="mobile-cell-label" aria-hidden="true">Ações</span><div className="mobile-cell-content sharing-actions">{own && active && !records.readOnly ? <><Button variant="ghost" aria-label={`Editar ${row.data.description}`} onClick={() => { setError(''); setEditing(row); }}><Pencil size={16} /></Button><Button variant="ghost" aria-label={`Excluir ${row.data.description}`} onClick={() => { setError(''); setDeleting(row); }}><Trash2 size={16} /></Button></> : <small>Somente leitura</small>}</div></td></tr>;
      })}</tbody></table></div>
      {!records.items.length && !loading && <Empty title="Nenhum lançamento neste mês" description={active ? 'Inclua um lançamento pessoal ou crie um diretamente nesta área.' : 'Não há registros disponíveis para consulta neste período.'} />}
      {records.total > 20 && <div className="shared-toolbar"><small>{records.total} lançamentos · Página {page} de {Math.ceil(records.total / 20)}</small><div className="sharing-actions"><Button variant="outline" disabled={page <= 1 || loading} onClick={() => setPage(p => p - 1)}>Anterior</Button><Button variant="outline" disabled={page * 20 >= records.total || loading} onClick={() => setPage(p => p + 1)}>Próxima</Button></div></div>}</>}
    </>}
    {editing && id && active && <SharedEntryForm key={editing === 'new' ? 'new' : editing.id} ledgerId={id} entry={editing === 'new' ? undefined : editing} month={month} onClose={() => setEditing(null)} onSaved={async () => { setEditing(null); toast('Movimentação compartilhada salva.'); await refreshEntries(); }} />}
    {copying && active && <Modal open title="Incluir lançamento pessoal" description="Será criada uma cópia independente. Alterações futuras não serão sincronizadas com seu lançamento pessoal, que continua no seu histórico e nos seus totais." onClose={() => { if (!busy) setCopying(false); }}><form onSubmit={copy}><Field label="Lançamento do mês"><select name="sourceId" required defaultValue=""><option value="" disabled>Selecione uma receita ou despesa</option>{personal.map(t => <option key={t.id} value={t.id}>{t.description} · {money(t.amount)} · {formatDate(t.date)}</option>)}</select></Field>{!personal.length && <p>Nenhuma receita ou despesa pessoal neste mês.</p>}<div className="modal-actions"><Button type="button" variant="outline" disabled={busy} onClick={() => setCopying(false)}>Cancelar</Button><Button disabled={busy || !personal.length}>Incluir cópia</Button></div>{error && <p role="alert" className="field-error">{error}</p>}</form></Modal>}
    {deleting && <Modal open title="Excluir lançamento compartilhado?" description={`“${deleting.data.description}” será removido desta área para ambos. O lançamento pessoal de origem, se houver, será mantido.`} onClose={() => { if (!busy) setDeleting(null); }}><div className="modal-actions"><Button variant="outline" disabled={busy} onClick={() => setDeleting(null)}>Cancelar</Button><Button variant="danger" disabled={busy} onClick={() => void remove()}>Excluir lançamento</Button></div>{error && <p role="alert" className="field-error">{error}</p>}</Modal>}
  </Panel>;
}
function SharedEntryForm({ ledgerId, entry, month, onClose, onSaved }: { ledgerId: string; entry?: SharedEntry; month: string; onClose: () => void; onSaved: () => Promise<void> }) {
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
