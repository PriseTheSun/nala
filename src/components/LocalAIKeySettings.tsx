import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api } from '../lib/api';
import { useStore } from '../lib/store';
import { Badge, Button, Field, Input } from './ui';
import { clearLocalAIKey, localAIKeyStatus, localAIModels, selectLocalAIModel, setLocalAIKey } from '../lib/local-ai-key';
import { aiProviders, localAICredentialsSchema, localEndpoint, providerName, type AIProvider, type LocalAIConfig, type LocalAIModel } from '../lib/ai-providers';

type Status = ReturnType<typeof localAIKeyStatus> & { enabled: boolean };
export function LocalAIKeySettings() {
  const { state } = useStore();
  const initial = localAIKeyStatus();
  const [status, setStatus] = useState<Status | null>(null);
  const [provider, setProvider] = useState<AIProvider>(initial.provider || 'openai');
  const [models, setModels] = useState(localAIModels);
  const [baseUrl, setBaseUrl] = useState(initial.baseUrl || '');
  const [format, setFormat] = useState<LocalAIConfig['format']>(initial.format || 'json');
  const [key, setKey] = useState('');
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const selector = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    let mounted = true;
    void api<{ enabled: boolean }>('/ai/local-key').then(value => { if (mounted) setStatus({ ...value, ...localAIKeyStatus() }); }).catch(() => {});
    const refresh = () => {
      const current = localAIKeyStatus();
      setStatus(previous => previous ? { ...previous, ...current } : previous);
      setModels(localAIModels());
      if (!current.configured) { pending.current?.abort(); setKey(''); setLoading(false); setEditing(false); }
    };
    window.addEventListener('nala-ai-key-change', refresh);
    return () => { mounted = false; pending.current?.abort(); window.removeEventListener('nala-ai-key-change', refresh); };
  }, []);
  function chooseProvider(value: AIProvider) {
    setProvider(value); setKey(''); setError('');
    setBaseUrl(value === 'compatible' ? 'http://127.0.0.1:11434/v1' : '');
    setFormat('json');
  }
  function cancel() {
    pending.current?.abort(); pending.current = null;
    setKey(''); setError(''); setLoading(false); setEditing(false);
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (loading) return;
    setError('');
    const parsed = localAICredentialsSchema.safeParse({ provider, apiKey: key, baseUrl: provider === 'compatible' ? baseUrl : '', format });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message || 'Confira a chave e o provedor.'); return; }
    const controller = new AbortController(); pending.current = controller; setLoading(true);
    try {
      const result = await api<{ models: LocalAIModel[] }>('/ai/local-models', { localAICredentials: parsed.data, signal: controller.signal });
      if (controller.signal.aborted) return;
      if (!result.models.length) throw new Error('Nenhum modelo disponível neste provedor.');
      const preferred = status?.provider === provider ? status.model : provider === 'openai' ? state.ai.model : undefined;
      const model = result.models.find(item => item.id === preferred)?.id || result.models[0].id;
      setLocalAIKey({ ...parsed.data, model }, result.models);
      setKey(''); setEditing(false);
      requestAnimationFrame(() => selector.current?.focus());
    } catch (e) { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Não foi possível carregar os modelos.'); }
    finally { if (pending.current === controller) { pending.current = null; setLoading(false); } }
  }
  let optionalKey = false;
  try { optionalKey = provider === 'compatible' && localEndpoint(new URL(baseUrl)); } catch { /* Validated on submission. */ }
  if (!status?.enabled) return null;
  const activeName = status.provider === 'compatible' && status.baseUrl ? new URL(status.baseUrl).host : providerName(status.provider);
  return <section className="local-ai-settings" aria-label="IA no ambiente local">
    <div className="panel-heading"><h3>IA para desenvolvimento local</h3>{status.configured && <Badge tone="green">{activeName}</Badge>}</div>
    <p>Use sua chave para testar a IA. Ela fica apenas nesta aba.</p>
    {status.configured && !editing ? <div className="local-ai-selection">
      <Field label="Modelo da IA"><select ref={selector} aria-label="Modelo da IA" value={status.model} onChange={event => {
        try { selectLocalAIModel(event.target.value); setError(''); } catch (e) { setError((e as Error).message); }
      }}>{(models.length ? models : [{ id: status.model!, name: status.model! }]).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
      <div className="instruction-actions"><Button type="button" variant="outline" onClick={() => {
        setProvider(status.provider!); setBaseUrl(status.baseUrl || ''); setFormat(status.format || 'json'); setEditing(true); setError('');
      }}>Trocar chave</Button><Button type="button" variant="ghost" onClick={() => { clearLocalAIKey(); setError(''); }}>Remover</Button></div>
    </div> : <form onSubmit={save} aria-busy={loading}>
      <Field label="Provedor de IA"><select disabled={loading} value={provider} onChange={event => chooseProvider(event.target.value as AIProvider)}>{aiProviders.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
      {provider === 'compatible' && <>
        <Field label="URL base da API"><Input type="url" disabled={loading} required maxLength={500} value={baseUrl} onChange={event => { setBaseUrl(event.target.value); setKey(''); setError(''); }} placeholder="https://seu-provedor.com/v1" autoComplete="off" spellCheck={false} /></Field>
        <details><summary>Opções avançadas</summary><Field label="Formato de resposta"><select disabled={loading} value={format} onChange={event => setFormat(event.target.value as LocalAIConfig['format'])}><option value="json">JSON (padrão)</option><option value="schema">JSON Schema</option><option value="prompt">Somente instruções de formato</option></select></Field></details>
      </>}
      <Field label={optionalKey ? 'Chave da API (opcional)' : 'Chave da API'}><Input type="password" disabled={loading} autoComplete="off" spellCheck={false} required={!optionalKey} maxLength={4096} value={key} onChange={event => { setKey(event.target.value); setError(''); }} placeholder="Cole sua chave" /></Field>
      <div className="instruction-actions"><Button disabled={loading || (!optionalKey && !key.trim())}>{loading ? 'Carregando modelos…' : 'Usar chave'}</Button>{(status.configured || loading) && <Button type="button" variant="ghost" onClick={cancel}>Cancelar</Button>}</div>
    </form>}
    {error && <p className="field-error" role="alert">{error}</p>}
  </section>;
}
