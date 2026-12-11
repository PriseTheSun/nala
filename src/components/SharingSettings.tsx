import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Users, Mail } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { sharingModules, sharingModuleLabels, type SharingModule, type SharedLedgerView } from '../lib/sharing';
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
  const [modules, setModules] = useState<SharingModule[]>(['transactions']);
  const load = useCallback(async () => {
    try { setItems(await api('/sharing')); setError(''); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); window.addEventListener('focus', load); return () => window.removeEventListener('focus', load); }, [load]);
  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget, values = new FormData(form); setBusy(true); setError(''); setNotice('');
    try { const result = await api<{ message: string }>('/sharing', { method: 'POST', body: JSON.stringify({ email: values.get('email'), modules }) }); form.reset(); setModules(['transactions']); await load(); setNotice(result.message); sharingChanged(); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  async function revoke() {
    if (!revoking) return; setBusy(true); setError('');
    try { await api(`/sharing/${revoking.id}`, { method: 'DELETE' }); setRevoking(null); await load(); sharingChanged(); setNotice('Compartilhamento encerrado. O acesso aos dados da outra pessoa foi removido.'); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return <div id="compartilhamento" className="sharing-settings">
    <Panel title="Compartilhamento de módulos" description="Escolha o que vocês acompanharão juntos nas telas habituais da Nala.">
      <div className="sharing-explanation"><Users size={20} /><p>Após o aceite pelo e-mail, os dados existentes e futuros dos módulos escolhidos ficam visíveis para ambos. Cada pessoa altera apenas os próprios registros. Qualquer participante pode encerrar o acesso.</p></div>
      <form onSubmit={invite} className="sharing-invite-form">
        <Field label="E-mail da pessoa convidada"><Input name="email" type="email" required maxLength={254} placeholder="pessoa@exemplo.com" /></Field>
        <fieldset className="sharing-module-options"><legend>Módulos compartilhados</legend>{sharingModules.map(module => <label className="sharing-module-switch" key={module.id}>
          <span><strong>{module.label}</strong><small>{module.description}</small></span>
          <input type="checkbox" role="switch" aria-label={`Compartilhar ${module.label}`} checked={modules.includes(module.id)} disabled={busy} onChange={event => setModules(previous => event.target.checked ? [...previous, module.id] : previous.filter(id => id !== module.id))} />
        </label>)}</fieldset>
        <Button disabled={busy || !modules.length}><Mail size={16} />{busy ? 'Aguarde…' : 'Enviar convite'}</Button>
      </form>
      <p className="field-help">Selecione pelo menos um módulo. O link vale por 72 horas. Para alterar os módulos, encerre o compartilhamento e envie um novo convite. Configurações, credenciais e conversas de IA permanecem privadas.</p>
      {error && <p role="alert" className="field-error">{error} <Button variant="ghost" onClick={() => void load()}>Atualizar lista</Button></p>}
      {notice && <p role="status" className="sharing-feedback">{notice}</p>}
      <div className="sharing-list">
        {items.map(item => <article className="sharing-row" key={item.id}>
          <div className="sharing-row-copy"><h3>{item.ownerId === user?.id ? item.invitedEmail : item.members.find(person => person.id === item.ownerId)?.name || 'Compartilhamento'} <Badge tone={item.status === 'active' ? 'green' : 'neutral'}>{ledgerStatus[item.status] || item.status}</Badge></h3>
            <div className="sharing-members">{item.members.map(person => <span key={person.id}><Avatar profile={person} /><span>{person.name}{person.id === user?.id ? ' (você)' : ''}</span></span>)}</div>
            <p>{item.modules.length ? `Módulos: ${sharingModuleLabels(item.modules)}` : 'Convite anterior: somente os lançamentos selecionados. Para compartilhar módulos completos, encerre e envie um novo convite.'}</p>
            {item.status === 'pending' && <small>Confirme pelo link do e-mail até {new Date(item.expiresAt).toLocaleString('pt-BR')}.</small>}
            {item.status === 'revoked' && <small>O acesso aos dados da outra pessoa foi encerrado. Seus registros foram preservados.</small>}
          </div>
          <div className="sharing-actions">
            {item.status === 'active' && <Link className="button button-outline" to={item.modules.includes('transactions') || !item.modules.length ? '/movimentacoes' : item.modules.includes('goals') ? '/metas' : '/relatorios'}>Abrir módulo</Link>}
            {['active', 'pending', 'sending'].includes(item.status) && <Button variant="ghost" disabled={busy} onClick={() => setRevoking(item)}>{item.status === 'active' ? 'Encerrar compartilhamento' : item.ownerId === user?.id ? 'Cancelar convite' : 'Recusar convite'}</Button>}
          </div>
        </article>)}
      </div>
      {loading && <p role="status">Carregando compartilhamentos…</p>}
      {!loading && !items.length && !error && <Empty title="Seu primeiro compartilhamento" description="Escolha os módulos e envie o convite por e-mail para começar." />}
    </Panel>
    {revoking && <Modal open title={revoking.status === 'active' ? 'Encerrar compartilhamento?' : 'Cancelar este convite?'} description="Os dados da outra pessoa deixarão de aparecer para ambos. Seus próprios registros serão preservados. Cópias já exportadas não podem ser recolhidas." onClose={() => { if (!busy) setRevoking(null); }}><div className="modal-actions"><Button variant="outline" disabled={busy} onClick={() => setRevoking(null)}>Voltar</Button><Button variant="danger" disabled={busy} onClick={() => void revoke()}>Confirmar encerramento</Button></div>{error && <p role="alert" className="field-error">{error}</p>}</Modal>}
  </div>;
}
