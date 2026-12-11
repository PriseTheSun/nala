import { z } from 'zod';

export const aiProviders = [
  { id: 'openai', name: 'OpenAI', baseUrl: 'https://api.openai.com/v1' },
  { id: 'gemini', name: 'Google Gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai' },
  { id: 'anthropic', name: 'Anthropic / Claude', baseUrl: 'https://api.anthropic.com/v1' },
  { id: 'groq', name: 'Groq', baseUrl: 'https://api.groq.com/openai/v1' },
  { id: 'deepseek', name: 'DeepSeek', baseUrl: 'https://api.deepseek.com' },
  { id: 'openrouter', name: 'OpenRouter', baseUrl: 'https://openrouter.ai/api/v1' },
  { id: 'compatible', name: 'Outra API compatível / IA local', baseUrl: '' },
] as const;
export type AIProvider = typeof aiProviders[number]['id'];
// A format hint, not proof of validity. Confirm access only with that provider's catalog.
// Detection never sends requests. Unrecognized sk- formats require a manual choice.
export function detectAIProvider(raw: string): AIProvider | undefined {
  const key = raw.trim();
  if (key.length > 4096) return undefined;
  if (/^sk-(?:proj|svcacct)-[A-Za-z0-9_-]+$/.test(key)) return 'openai';
  if (/^sk-[A-Za-z0-9]{20}T3BlbkFJ[A-Za-z0-9]{20}$/.test(key)) return 'openai';
  if (/^sk-ant-api\d{2}-[A-Za-z0-9_-]+$/.test(key)) return 'anthropic';
  if (/^sk-or-v1-[A-Za-z0-9_-]+$/.test(key)) return 'openrouter';
  // DeepSeek's known format; sk- alone is shared with other providers.
  if (/^sk-[a-z0-9]{32}$/.test(key)) return 'deepseek';
  if (/^gsk_[A-Za-z0-9_-]+$/.test(key)) return 'groq';
  if (/^AIza[A-Za-z0-9_-]+$/.test(key)) return 'gemini';
  if (/^AQ\.[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*={0,2}$/.test(key)) return 'gemini';
  return undefined;
}
export const localEndpoint = (url: URL) => ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
export function normalizeAIBaseUrl(raw: string) {
  const url = new URL(raw);
  if (raw.length > 500 || url.username || url.password || url.search || url.hash ||
      !['https:', 'http:'].includes(url.protocol) || (url.protocol === 'http:' && !localEndpoint(url)))
    throw new Error('Use uma URL HTTPS, sem credenciais ou parâmetros. HTTP é permitido apenas em localhost.');
  if (localEndpoint(url) && (!url.port || Number(url.port) < 1024 || ['3010', '5180'].includes(url.port)))
    throw new Error('Informe a porta do servidor de IA local, por exemplo 11434 ou 1234.');
  return url.href.replace(/\/+$/, '');
}
const credentialFields = z.object({
  provider: z.enum(['openai', 'gemini', 'anthropic', 'groq', 'deepseek', 'openrouter', 'compatible']),
  apiKey: z.string().trim().max(4096).regex(/^[\x21-\x7e]*$/, 'A chave não pode conter espaços ou quebras de linha.'),
  baseUrl: z.string().trim().default(''),
  format: z.enum(['json', 'schema', 'prompt']).default('json'),
}).strict();
function validateCredentials(value: z.infer<typeof credentialFields>, context: z.RefinementCtx) {
  if (value.provider === 'compatible') {
    let url: URL;
    try { url = new URL(normalizeAIBaseUrl(value.baseUrl)); }
    catch (error) { context.addIssue({ code: 'custom', path: ['baseUrl'], message: error instanceof Error ? error.message : 'URL inválida.' }); return; }
    if (!value.apiKey && !localEndpoint(url)) context.addIssue({ code: 'custom', path: ['apiKey'], message: 'Informe a chave deste provedor.' });
  } else {
    if (!value.apiKey) context.addIssue({ code: 'custom', path: ['apiKey'], message: 'Informe a chave deste provedor.' });
    if (value.baseUrl) context.addIssue({ code: 'custom', path: ['baseUrl'], message: 'A URL deste provedor é definida automaticamente.' });
  }
}
function normalizeCredentials<T extends z.infer<typeof credentialFields>>(value: T) {
  return { ...value, baseUrl: value.provider === 'compatible' ? normalizeAIBaseUrl(value.baseUrl) : '' };
}
export const localAIModelId = z.string().trim().min(1, 'Escolha um modelo.').max(150).regex(/^[A-Za-z0-9][A-Za-z0-9._:/-]*$/, 'Modelo inválido.');
export const localAICredentialsSchema = credentialFields.superRefine(validateCredentials).transform(normalizeCredentials);
export const localAIConfigSchema = credentialFields.extend({ model: localAIModelId }).superRefine(validateCredentials).transform(normalizeCredentials);
export type LocalAICredentials = z.infer<typeof localAICredentialsSchema>;
export type LocalAIModel = { id: string; name: string };
export type LocalAIConfig = z.infer<typeof localAIConfigSchema>;
export type AIConnection = { apiKey: string; model: string; provider?: AIProvider; baseUrl?: string; format?: LocalAIConfig['format'] };
export const providerName = (provider: AIProvider = 'openai') => aiProviders.find(item => item.id === provider)!.name;
export const providerBaseUrl = (config: Partial<AIConnection>) => config.provider === 'compatible'
  ? normalizeAIBaseUrl(config.baseUrl || '') : aiProviders.find(item => item.id === (config.provider || 'openai'))!.baseUrl;
export const localAIHeaders = ['X-Nala-Local-AI-Key', 'X-Nala-Local-AI-Provider', 'X-Nala-Local-AI-Model', 'X-Nala-Local-AI-URL', 'X-Nala-Local-AI-Format'] as const;
