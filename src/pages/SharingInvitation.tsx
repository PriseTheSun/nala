import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Badge, Button, Panel } from '../components/ui';
import { Logo } from '../components/Logo';
let token: string | null = null;
if (typeof window !== 'undefined' && location.pathname === '/compartilhamento/aceitar') {
  const value = new URLSearchParams(location.hash.slice(1)).get('token');
  token = value && /^[0-9a-f]{64}$/.test(value) ? value : null;
  history.replaceState(history.state, '', '/compartilhamento/aceitar');
}
let opening: Promise<unknown> | undefined;
type Preview = { id: string; name: string; invitedBy: string; expiresAt: string };
export function SharingInvitation() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [preview, setPreview] = useState<Preview | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        // Keep only a non-secret return marker in this tab; the invitation lives in an HttpOnly cookie.
        try { sessionStorage.setItem('nala-sharing-return', 'true'); } catch { /* User can reopen the original email. */ }
        if (token && !opening) opening = api('/sharing/invitations/open', { method: 'POST', body: JSON.stringify({ token }) }).then(() => { token = null; });
        if (opening) await opening;
        if (user) { const data = await api<Preview>('/sharing/invitations/current'); if (mounted) setPreview(data); }
        if (mounted) setReady(true);
      } catch (e) { if (mounted) { setError((e as Error).message); setReady(true); } opening = undefined; }
    }
    void load(); return () => { mounted = false; };
  }, [user]);
  async function accept() {
    setBusy(true); setError('');
    try {
      const result = await api<{ id: string }>('/sharing/invitations/accept', { method: 'POST' });
      try { sessionStorage.removeItem('nala-sharing-return'); } catch { /* Navigation still works. */ }
      navigate(`/movimentacoes?view=shared&ledger=${result.id}`, { replace: true });
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return <main className="sharing-invitation financial-page"><Link to="/dashboard" aria-label="Nala"><Logo /></Link>
    <Panel title="Convite para compartilhar movimentações">
      {!ready && <p role="status">Abrindo convite…</p>}
      {ready && !user && !error && <><p>Entre com o e-mail que recebeu o convite para revisar os detalhes. Se ainda não tem uma conta, crie uma usando esse mesmo endereço.</p><Link className="button button-default" to="/">Entrar ou criar conta</Link></>}
      {preview && <><Badge tone="green">Convite de {preview.invitedBy}</Badge><h2>{preview.name}</h2><p>Você está entrando como <strong>{user?.email}</strong>.</p><ul className="release-changes"><li>Vocês terão uma área separada das movimentações pessoais.</li><li>Somente os lançamentos que cada pessoa incluir ficarão visíveis.</li><li>Cada pessoa altera e exclui apenas o que criou.</li><li>Qualquer participante pode encerrar. Depois disso, cada um consulta somente os próprios registros.</li></ul><p>Válido até {new Date(preview.expiresAt).toLocaleString('pt-BR')}.</p><div className="sharing-actions"><Button disabled={busy} onClick={() => void accept()}>{busy ? 'Confirmando…' : 'Confirmar e-mail e aceitar convite'}</Button><Link className="button button-outline" to="/configuracoes#compartilhamento">Agora não</Link></div></>}
      {error && <p className="field-error" role="alert">{error}</p>}
      {ready && user && <Button variant="ghost" disabled={busy} onClick={() => void logout().catch(e => setError(e.message))}>Entrar com outra conta</Button>}
    </Panel>
  </main>;
}
