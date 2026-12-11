import { useEffect, useRef, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { api } from '../lib/api';
import { useStore } from '../lib/store';
import { Badge, Button, Field, Input } from './ui';
import { clearLocalAIKey, localAIKeyStatus, localAIModels, selectLocalAIModel, setLocalAIKey } from '../lib/local-ai-key';
import { aiProviders, detectAIProvider, localAICredentialsSchema, localEndpoint, providerName, type AIProvider, type LocalAIConfig, type LocalAIModel } from '../lib/ai-providers';

type Status = ReturnType<typeof localAIKeyStatus> & { enabled: boolean };
const modelNoticeId = 'local-ai-model-selection';
export function LocalAIKeySettings() {
  const { state } = useStore();
  const initial = localAIKeyStatus();
  const [status, setStatus] = useState<Status | null>(null);
  const [manual, setManual] = useState(false);
  const [provider, setProvider] = useState<AIProvider | ''>('');
  const [models, setModels] = useState(localAIModels);
  const [baseUrl, setBaseUrl] = useState(initial.baseUrl || '');
  const [format, setFormat] = useState<LocalAIConfig['format']>(initial.format || 'json');
  const [key, setKey] = useState('');
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const selector = useRef<HTMLSelectElement>(null);
  const detected = detectAIProvider(key);
  const selectedProvider = manual ? provider || undefined : detected;
  useEffect(() => {
    let mounted = true;
    void api<{ enabled: boolean }>('/ai/local-key').then(value => { if (mounted) setStatus({ ...value, ...localAIKeyStatus() }); }).catch(() => {});
    const refresh = () => {
      const current = localAIKeyStatus();
      setStatus(previous => previous ? { ...previous, ...current } : previous);
      setModels(localAIModels());
      if (!current.configured) { toast.dismiss(modelNoticeId); pending.current?.abort(); setKey(''); setLoading(false); setEditing(false); setManual(false); setProvider(''); setBaseUrl(''); setFormat('json'); }
    };
    window.addEventListener('nala-ai-key-change', refresh);
    return () => { mounted = false; pending.current?.abort(); toast.dismiss(modelNoticeId); window.removeEventListener('nala-ai-key-change', refresh); };
  }, []);
  function chooseProvider(value: AIProvider | '') {
    setProvider(value); setError('');
    setBaseUrl(value === 'compatible' ? 'http://127.0.0.1:11434/v1' : '');
    setFormat('json');
  }
  function cancel() {
    pending.current?.abort(); pending.current = null;
    setKey(''); setError(''); setLoading(false); setEditing(false);
    setManual(false); setProvider(''); setBaseUrl(''); setFormat('json');
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (loading) return;
    setError('');
    if (!selectedProvider) { setManual(true); setProvider(''); setError('Não foi possível identificar. Escolha o provedor.'); return; }
    const parsed = localAICredentialsSchema.safeParse({ provider: selectedProvider, apiKey: key, baseUrl: selectedProvider === 'compatible' ? baseUrl : '', format });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message || 'Confira a chave e o provedor.'); return; }
    const controller = new AbortController(); pending.current = controller; setLoading(true);
    try {
      const result = await api<{ models: LocalAIModel[] }>('/ai/local-models', { localAICredentials: parsed.data, signal: controller.signal });
      if (controller.signal.aborted) return;
      if (!result.models.length) throw new Error('Nenhum modelo disponível neste provedor.');
      const preferred = status?.provider === selectedProvider ? status.model : selectedProvider === 'openai' ? state.ai.model : undefined;
      const model = result.models.find(item => item.id === preferred)?.id || result.models[0].id;
      setLocalAIKey({ ...parsed.data, model }, result.models);
      setKey(''); setEditing(false);
      toast.success('API configurada', {
        id: modelNoticeId,
        description: 'Selecione o modelo que deseja usar no campo Modelo da IA.',
        duration: 8000,
      });
      requestAnimationFrame(() => selector.current?.focus());
    } catch (e) { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Não foi possível carregar os modelos.'); }
    finally { if (pending.current === controller) { pending.current = null; setLoading(false); } }
  }
  let optionalKey = false;
  try { optionalKey = selectedProvider === 'compatible' && localEndpoint(new URL(baseUrl)); } catch { /* Validated on submission. */ }
  if (!status?.enabled) return null;
  const activeName = status.provider === 'compatible' && status.baseUrl ? new URL(status.baseUrl).host : providerName(status.provider);
  return <section className="local-ai-settings" aria-label="IA no ambiente local">
    <div className="panel-heading"><h3>IA para desenvolvimento local</h3></div>
    <p>Use sua chave para testar a IA. Ela fica apenas nesta aba.</p>
    {status.configured && !editing ? <div className="local-ai-selection">
      <div className="local-ai-fields">
      <Field label="Provedor de IA"><output className="local-ai-provider" aria-label="Provedor ativo"><Badge tone="green">{activeName}</Badge></output></Field>
      <Field label="Modelo da IA"><select ref={selector} aria-label="Modelo da IA" value={status.model} onChange={event => {
        try { selectLocalAIModel(event.target.value); toast.dismiss(modelNoticeId); setError(''); } catch (e) { setError((e as Error).message); }
      }}>{(models.length ? models : [{ id: status.model!, name: status.model! }]).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
      </div>
      <div className="instruction-actions"><Button type="button" variant="outline" onClick={() => {
        const custom = status.provider === 'compatible';
        setManual(custom); setProvider(custom ? 'compatible' : ''); setBaseUrl(custom ? status.baseUrl || '' : ''); setFormat(custom ? status.format || 'json' : 'json'); setEditing(true); setError('');
      }}>Trocar chave</Button><Button type="button" variant="ghost" onClick={() => { clearLocalAIKey(); setError(''); }}>Remover</Button></div>
    </div> : <form onSubmit={save} aria-busy={loading}>
      <div className="local-ai-fields">
        <Field label={optionalKey ? 'Chave da API (opcional)' : 'Chave da API'}><Input type="password" disabled={loading} autoComplete="off" spellCheck={false} required={!optionalKey} maxLength={4096} value={key} onChange={event => {
          const value = event.target.value; setKey(value); setError('');
          // A newly pasted recognizable key supersedes a previous provider choice.
          // Preserve an explicitly configured custom endpoint (for proxies/local AI).
          if (detectAIProvider(value) && !(manual && provider === 'compatible')) {
            setManual(false); setProvider(''); setBaseUrl(''); setFormat('json');
          }
        }} placeholder="Cole sua chave" /></Field>
        {manual ? <Field label="Provedor de IA"><select aria-label="Provedor de IA" required disabled={loading} value={provider} onChange={event => chooseProvider(event.target.value as AIProvider | '')}><option value="" disabled>Selecione o provedor</option>{aiProviders.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
          : <Field label="Provedor de IA"><output className="local-ai-provider" aria-label="Provedor identificado" aria-live="polite">{detected ? <Badge>{providerName(detected)}</Badge> : <span>Automático</span>}</output></Field>}
      </div>
      {selectedProvider === 'compatible' && <>
        <Field label="URL base da API"><Input type="url" disabled={loading} required maxLength={500} value={baseUrl} onChange={event => { setBaseUrl(event.target.value); setKey(''); setError(''); }} placeholder="https://seu-provedor.com/v1" autoComplete="off" spellCheck={false} /></Field>
        <details><summary>Opções avançadas</summary><Field label="Formato de resposta"><select disabled={loading} value={format} onChange={event => setFormat(event.target.value as LocalAIConfig['format'])}><option value="json">JSON (padrão)</option><option value="schema">JSON Schema</option><option value="prompt">Somente instruções de formato</option></select></Field></details>
      </>}
      <div className="instruction-actions"><Button disabled={loading || (manual && !provider) || (!optionalKey && !key.trim())}>{loading ? 'Carregando modelos…' : 'Usar chave'}</Button><Button type="button" variant="ghost" disabled={loading} onClick={() => {
        setManual(!manual); setProvider(manual ? '' : detected || ''); setBaseUrl(''); setFormat('json'); setError('');
      }}>{manual ? 'Identificar automaticamente' : 'Escolher provedor'}</Button>{(status.configured || loading) && <Button type="button" variant="ghost" onClick={cancel}>Cancelar</Button>}</div>
    </form>}
    {error && <p className="field-error" role="alert">{error}</p>}
  </section>;
}
