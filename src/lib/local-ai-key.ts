import { localAIConfigSchema, type LocalAIConfig, type LocalAIModel } from './ai-providers';
const lifetime = 45 * 60 * 1000;
let credential: (LocalAIConfig & { expiresAt: number }) | undefined;
let models: LocalAIModel[] = [];
let expiration: ReturnType<typeof setTimeout> | undefined;
const changed = () => { if (typeof window !== 'undefined') window.dispatchEvent(new Event('nala-ai-key-change')); };
export function clearLocalAIKey() {
  credential = undefined;
  models = [];
  clearTimeout(expiration);
  changed();
}
export function localAIKeyStatus() {
  if (credential && credential.expiresAt <= Date.now()) clearLocalAIKey();
  return { configured: !!credential, expiresAt: credential ? new Date(credential.expiresAt).toISOString() : null,
    provider: credential?.provider, model: credential?.model, baseUrl: credential?.baseUrl, format: credential?.format };
}
export function setLocalAIKey(raw: string | LocalAIConfig, catalog: LocalAIModel[] = []) {
  // Keep the existing internal helper compatible with OpenAI callers.
  const parsed = localAIConfigSchema.safeParse(typeof raw === 'string'
    ? { provider: 'openai', apiKey: raw, model: 'gpt-4.1-mini', baseUrl: '', format: 'schema' } : raw);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message || 'Confira a configuração de IA.');
  clearTimeout(expiration);
  credential = { ...parsed.data, expiresAt: Date.now() + lifetime };
  models = catalog.map(item => ({ ...item }));
  expiration = setTimeout(clearLocalAIKey, lifetime);
  changed();
}
export function localAIModels() {
  localAIKeyStatus();
  return models.map(item => ({ ...item }));
}
export function selectLocalAIModel(model: string) {
  localAIKeyStatus();
  if (!credential || !models.some(item => item.id === model)) throw new Error('Escolha um modelo disponível.');
  // Changing models does not extend the lifetime of the credential.
  credential = { ...credential, model };
  changed();
}
export function localAIConfigForRequest(path: string, method = 'GET') {
  localAIKeyStatus();
  if (typeof location === 'undefined' || !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) return undefined;
  const eligible = (method === 'GET' && ['/ai/status', '/ai/models'].includes(path)) ||
    (method === 'POST' && ['/ai/chat', '/ai/monthly-analysis'].includes(path));
  return eligible && credential ? { ...credential } : undefined;
}
export const localAIKeyForRequest = (path: string, method = 'GET') => localAIConfigForRequest(path, method)?.apiKey;
if (typeof window !== 'undefined') window.addEventListener('pagehide', clearLocalAIKey);
