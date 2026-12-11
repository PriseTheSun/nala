import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Users, Mail } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import type { SharedLedgerView } from '../lib/sharing';
import { sharingChanged } from '../lib/server-notifications';
import { Avatar } from './Avatar';
import { Badge, Button, Empty, Field, Input, Modal, Panel } from './ui';
export const ledgerStatus: Record<string, string> = { sending: 'Enviando convite', pending: 'Aguardando aceite', active: 'Ativo', revoked: 'Encerrado', expired: 'Convite expirado', failed: 'Envio não concluído' };
export function SharingSettings() {
  const { user } = useAuth();
  const [items, setItems] = useState<SharedLedgerView[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [revoking, setRevoking] = useState<SharedLedgerView | null>(null);
  const load = useCallback(async () => {
    try { setItems(await api('/sharing')); setError(''); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); window.addEventListener('focus', load); return () => window.removeEventListener('focus', load); }, [load]);
  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget, values = new FormData(form); setBusy(true); setError(''); setNotice('');
    try { const result = await api<{ message: string }>('/sharing', { method: 'POST', body: JSON.stringify({ email: values.get('email'), name: values.get('name') }) }); form.reset(); await load(); setNotice(result.message); sharingChanged(); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  async function revoke() {
    if (!revoking) return; setBusy(true); setError('');
    try { await api(`/sharing/${revoking.id}`, { method: 'DELETE' }); setRevoking(null); await load(); sharingChanged(); setNotice('Compartilhamento encerrado. O acesso aos dados da outra pessoa foi removido.'); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return <div id="compartilhamento" className="sharing-settings">
    <Panel title="Movimentações compartilhadas" description="Organize receitas e despesas com outra pessoa, em uma área separada das suas finanças pessoais.">
      <div className="sharing-explanation"><Users size={20} /><p>Convide pelo e-mail. Após o aceite, vocês escolhem o que incluir e cada pessoa edita apenas seus próprios lançamentos. Qualquer participante pode encerrar o acesso. As notificações de compartilhamento continuam ativas mesmo com alertas financeiros desligados.</p></div>
      <form onSubmit={invite} className="sharing-invite-form">
        <Field label="Nome da área compartilhada"><Input name="name" required minLength={2} maxLength={80} placeholder="Ex.: Despesas da casa" /></Field>
        <Field label="E-mail da pessoa convidada"><Input name="email" type="email" required maxLength={254} placeholder="pessoa@exemplo.com" /></Field>
        <Button disabled={busy}><Mail size={16} />{busy ? 'Aguarde…' : 'Enviar convite'}</Button>
      </form>
      <p className="field-help">O link vale por 72 horas. A pessoa precisa entrar ou criar uma conta com o e-mail convidado. Para reenviar um convite pendente, cancele-o e envie novamente.</p>
      {error && <p role="alert" className="field-error">{error} <Button variant="ghost" onClick={() => void load()}>Atualizar lista</Button></p>}
      {notice && <p role="status" className="sharing-feedback">{notice}</p>}
      <div className="sharing-list">
        {items.map(item => <article className="sharing-row" key={item.id}>
          <div className="sharing-row-copy"><h3>{item.name} <Badge tone={item.status === 'active' ? 'green' : 'neutral'}>{ledgerStatus[item.status] || item.status}</Badge></h3>
            <div className="sharing-members">{item.members.map(person => <span key={person.id}><Avatar profile={person} /><span>{person.name}{person.id === user?.id ? ' (você)' : ''}</span></span>)}</div>
            <p>{item.ownerId === user?.id ? `Convite para ${item.invitedEmail}` : 'Você foi convidado para esta área.'}</p>
            {item.status === 'pending' && <small>Confirme pelo link do e-mail até {new Date(item.expiresAt).toLocaleString('pt-BR')}.</small>}
            {item.status === 'revoked' && <small>Histórico disponível somente com seus próprios lançamentos.</small>}
          </div>
          <div className="sharing-actions">
            {['active', 'revoked'].includes(item.status) && <Link className="button button-outline" to={`/movimentacoes?view=shared&ledger=${item.id}`}>{item.status === 'active' ? 'Ver movimentações' : 'Ver meus registros'}</Link>}
            {['active', 'pending', 'sending'].includes(item.status) && <Button variant="ghost" disabled={busy} onClick={() => setRevoking(item)}>{item.status === 'active' ? 'Encerrar compartilhamento' : item.ownerId === user?.id ? 'Cancelar convite' : 'Recusar convite'}</Button>}
          </div>
        </article>)}
      </div>
      {loading && <p role="status">Carregando compartilhamentos…</p>}
      {!loading && !items.length && !error && <Empty title="Seu primeiro compartilhamento" description="Dê um nome à área e envie o convite para começar." />}
    </Panel>
    {revoking && <Modal open title={revoking.status === 'active' ? 'Encerrar compartilhamento?' : 'Cancelar este convite?'} description={`“${revoking.name}” ficará encerrado para ambos. Cada pessoa poderá consultar somente os lançamentos que criou. Cópias que já tenham sido exportadas não podem ser recolhidas.`} onClose={() => { if (!busy) setRevoking(null); }}><div className="modal-actions"><Button variant="outline" disabled={busy} onClick={() => setRevoking(null)}>Voltar</Button><Button variant="danger" disabled={busy} onClick={() => void revoke()}>Confirmar encerramento</Button></div>{error && <p role="alert" className="field-error">{error}</p>}</Modal>}
  </div>;
}
