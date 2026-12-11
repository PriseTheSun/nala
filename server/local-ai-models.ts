import { localAIModelId, providerBaseUrl, type LocalAICredentials, type LocalAIModel } from '../src/lib/ai-providers';
import { requestCustomAI } from './ai-endpoint';
import { AIProviderError } from './openai';

type CatalogItem = { id?: unknown; name?: unknown; display_name?: unknown; active?: boolean; lifecycle?: string; architecture?: { output_modalities?: string[] }; output_modalities?: string[] };
function textModel(item: CatalogItem, provider: LocalAICredentials['provider']) {
  if (!localAIModelId.safeParse(item.id).success || item.active === false || item.lifecycle === 'retired') return false;
  const modalities = item.architecture?.output_modalities || item.output_modalities;
  if (Array.isArray(modalities) && !modalities.includes('text')) return false;
  const id = item.id as string;
  if (provider === 'openai' && (!/^(gpt-|chatgpt-|o\d|ft:(gpt-|o\d))/.test(id) || /instruct|(?:^|-)pro(?:-|$)|codex/.test(id))) return false;
  return !/(embedding|whisper|transcri(?:be|ption)|tts|moderation|rerank|realtime|image|audio|deep-research)/i.test(id);
}
async function readCatalog(response: Response) {
  if (!response.body) throw new Error('Empty catalog');
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = []; let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 8 * 1024 * 1024) { await reader.cancel(); throw new Error('Catalog too large'); }
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as { data?: CatalogItem[]; has_more?: boolean; last_id?: string };
  } finally { reader.releaseLock(); }
}

// No server-side credential/catalog cache. Only IDs and display names leave this request.
export async function availableLocalModels(config: LocalAICredentials, request: typeof fetch = fetch) {
  const base = providerBaseUrl(config);
  const endpoint = `${base}/models${config.provider === 'openrouter' ? '/user' : ''}`;
  const headers = new Headers({ Accept: 'application/json' });
  if (config.provider === 'anthropic') {
    headers.set('x-api-key', config.apiKey); headers.set('anthropic-version', '2026-10-21');
  } else if (config.apiKey) headers.set('Authorization', `Bearer ${config.apiKey}`);
  const models = new Map<string, LocalAIModel>();
  const signal = AbortSignal.timeout(15000);
  let cursor = '';
  try {
    for (let page = 0; page < 5; page++) {
      const url = config.provider === 'anthropic' ? `${endpoint}?limit=1000${cursor ? `&after_id=${encodeURIComponent(cursor)}` : ''}` : endpoint;
      const options: RequestInit = { method: 'GET', headers, redirect: 'error', signal, cache: 'no-store' };
      const response = config.provider === 'compatible' && request === fetch ? await requestCustomAI(url, options) : await request(url, options);
      if (!response.ok) {
        await response.body?.cancel();
        if ([401, 403].includes(response.status)) throw new AIProviderError('Confira a chave e o acesso aos modelos deste provedor.', 400);
        throw new Error('Catalog unavailable');
      }
      const body = await readCatalog(response);
      if (!Array.isArray(body.data) || body.data.length > 10000) throw new Error('Invalid catalog');
      for (const item of body.data) {
        if (!item || !textModel(item, config.provider)) continue;
        const id = item.id as string;
        const label = item.display_name || item.name;
        const name = typeof label === 'string' && label.trim() ? label.trim().slice(0, 180) : id;
        models.set(id, { id, name });
      }
      if (config.provider !== 'anthropic' || !body.has_more) break;
      if (!localAIModelId.safeParse(body.last_id).success || cursor === body.last_id || page === 4) throw new Error('Invalid pagination');
      cursor = body.last_id!;
    }
    if (!models.size) throw new AIProviderError('Nenhum modelo de conversa disponível neste provedor.', 400);
    return { models: [...models.values()].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')) };
  } catch (error) {
    if (error instanceof AIProviderError) throw error;
    throw new AIProviderError('Não foi possível carregar os modelos. Confira a conexão e tente novamente.', 503);
  }
}
