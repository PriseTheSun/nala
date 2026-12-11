import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Badge, Button, Panel } from '../components/ui';
import { Logo } from '../components/Logo';
import { sharingModuleLabels, type SharingModule } from '../lib/sharing';
let token: string | null = null;
if (typeof window !== 'undefined' && location.pathname === '/compartilhamento/aceitar') {
  const value = new URLSearchParams(location.hash.slice(1)).get('token');
  token = value && /^[0-9a-f]{64}$/.test(value) ? value : null;
  history.replaceState(history.state, '', '/compartilhamento/aceitar');
}
let opening: Promise<unknown> | undefined;
type Preview = { id: string; name: string; modules: SharingModule[]; invitedBy: string; expiresAt: string };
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
      await api('/sharing/invitations/accept', { method: 'POST' });
      try { sessionStorage.removeItem('nala-sharing-return'); } catch { /* Navigation still works. */ }
      navigate(preview?.modules.includes('transactions') || !preview?.modules.length ? '/movimentacoes' : preview.modules.includes('goals') ? '/metas' : '/relatorios', { replace: true });
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return <main className="sharing-invitation financial-page"><Link to="/dashboard" aria-label="Nala"><Logo /></Link>
    <Panel title="Convite de compartilhamento">
      {!ready && <p role="status">Abrindo convite…</p>}
      {ready && !user && !error && <><p>Entre com o e-mail que recebeu o convite para revisar os detalhes. Se ainda não tem uma conta, crie uma usando esse mesmo endereço.</p><Link className="button button-default" to="/">Entrar ou criar conta</Link></>}
      {preview && <><Badge tone="green">Convite de {preview.invitedBy}</Badge><h2>{preview.modules.length ? sharingModuleLabels(preview.modules) : 'Lançamentos selecionados'}</h2><p>Você está entrando como <strong>{user?.email}</strong>.</p><ul className="release-changes">
        {preview.modules.length ? <><li>Os dados existentes e futuros dos módulos acima ficarão visíveis para ambos, nas telas habituais.</li>{preview.modules.includes('transactions') && <li>Receitas e despesas de vocês aparecerão juntas em Lançamentos do mês, com o avatar de cada autor.</li>}{preview.modules.includes('goals') && <li>As metas de vocês aparecerão em Metas financeiras.</li>}{preview.modules.includes('reports') && <li>Relatórios combinará totais, gráficos e categorias. Esse módulo não libera os lançamentos individuais.</li>}</> : <li>Este convite anterior libera somente os lançamentos selecionados. Ele não dá acesso aos módulos completos.</li>}
        <li>Cada pessoa altera e exclui apenas o que criou.</li><li>Configurações, credenciais e conversas de IA permanecem privadas.</li><li>Qualquer participante pode encerrar. Seus próprios registros serão preservados.</li></ul><p>Válido até {new Date(preview.expiresAt).toLocaleString('pt-BR')}.</p><div className="sharing-actions"><Button disabled={busy} onClick={() => void accept()}>{busy ? 'Confirmando…' : 'Confirmar e-mail e aceitar convite'}</Button><Link className="button button-outline" to="/configuracoes#compartilhamento">Agora não</Link></div></>}
      {error && <p className="field-error" role="alert">{error}</p>}
      {ready && user && <Button variant="ghost" disabled={busy} onClick={() => void logout().catch(e => setError(e.message))}>Entrar com outra conta</Button>}
    </Panel>
  </main>;
}
