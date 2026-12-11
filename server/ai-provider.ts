import { AIProviderError, completeWithOpenAI, redactSecrets, type Message } from './openai';
import { providerBaseUrl, providerName, type AIConnection } from '../src/lib/ai-providers';
import { requestCustomAI } from './ai-endpoint';

type Completion = AIConnection & { messages: Message[]; responseFormat?: unknown };
type Format = { json_schema: { name: string; schema: unknown } };
export async function completeWithAI(input: Completion, request: typeof fetch = fetch) {
  if (!input.provider || input.provider === 'openai') return completeWithOpenAI(input, request);
  const name = providerName(input.provider);
  const base = providerBaseUrl(input);
  const schema = (input.responseFormat as Format | undefined)?.json_schema;
  const messages: Message[] = input.messages.map(message => ({ ...message, content: redactSecrets(message.content, input.apiKey) }));
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  let body: Record<string, unknown>, url: string;
  if (input.provider === 'anthropic') {
    headers['x-api-key'] = input.apiKey;
    headers['anthropic-version'] = '2026-10-21';
    url = `${base}/messages`;
    body = { model: input.model, max_tokens: schema ? 4096 : 1200,
      system: messages.filter(message => message.role === 'system').map(message => message.content).join('\n\n'),
      messages: messages.filter(message => message.role !== 'system'),
      ...(schema ? { tools: [{ name: schema.name, description: 'Retorne a resposta da Nala no formato solicitado. Não executa ações.', input_schema: schema.schema }],
        tool_choice: { type: 'tool', name: schema.name, disable_parallel_tool_use: true } } : {}),
    };
  } else {
    if (input.apiKey) headers.Authorization = `Bearer ${input.apiKey}`;
    url = `${base}/chat/completions`;
    const format = input.provider === 'gemini' ? 'schema' : input.provider === 'compatible' ? input.format || 'json' : 'json';
    if (schema) messages.unshift({ role: 'system', content: `Responda somente com um objeto JSON, sem Markdown, respeitando este JSON Schema: ${JSON.stringify(schema.schema)}` });
    body = { model: input.model, max_tokens: schema ? 4096 : 1200, messages,
      ...(schema && format !== 'prompt' ? { response_format: format === 'schema' ? input.responseFormat : { type: 'json_object' } } : {}),
    };
  }
  let response: Response;
  try {
    const options: RequestInit = { method: 'POST', headers, body: JSON.stringify(body), redirect: 'error', signal: AbortSignal.timeout(45000) };
    response = input.provider === 'compatible' && request === fetch ? await requestCustomAI(url, options) : await request(url, options);
  } catch {
    throw new AIProviderError(`Não foi possível consultar ${name}. Confira a URL e a disponibilidade do provedor.`, 502);
  }
  if (!response.ok) {
    await response.body?.cancel();
    const message = response.status === 401 || response.status === 403 ? 'A credencial ou suas permissões foram recusadas. Confira a chave local.'
      : response.status === 429 ? 'O provedor atingiu um limite de uso ou de créditos. Confira sua conta e tente novamente.'
      : response.status === 400 || response.status === 404 || response.status === 422 ? 'Confira o modelo e o formato de resposta aceitos pelo provedor.'
      : 'O provedor de IA está indisponível. Tente novamente.';
    throw new AIProviderError(message, 503);
  }
  const output = await response.json().catch(() => null) as {
    content?: { type: string; name?: string; text?: string; input?: unknown }[];
    choices?: { message?: { content?: string } }[];
  } | null;
  const tool = schema && output?.content?.find(item => item.type === 'tool_use' && item.name === schema.name);
  const answer = input.provider === 'anthropic'
    ? tool ? JSON.stringify(tool.input) : output?.content?.filter(item => item.type === 'text').map(item => item.text || '').join('\n')
    : output?.choices?.[0]?.message?.content;
  if (typeof answer !== 'string' || !answer.trim()) throw new AIProviderError('O provedor não retornou uma resposta utilizável. Confira o modelo selecionado.', 502);
  const clean = redactSecrets(answer, input.apiKey).trim();
  // Validation by the chat/monthly-analysis schemas still runs after removing a JSON fence.
  return schema ? clean.replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/, '$1') : clean;
}
export const providerSignatureInput = (config: AIConnection) => JSON.stringify([config.provider || 'openai', providerBaseUrl(config), config.model, config.format, config.apiKey]);
