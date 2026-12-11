import { describe, expect, it, vi } from 'vitest';
import { completeWithAI } from './ai-provider';
import { providerBaseUrl, type AIProvider } from '../src/lib/ai-providers';
import { analyzeMonth } from './monthly-analysis';
import { createSeed } from '../src/lib/seed';
import { chatContextMessage } from './ai-context';
import { activeChatRules, chatResponseFormat, parseChatResponse } from './chat-actions';
const responseFormat = { type: 'json_schema', json_schema: { name: 'nala_test', strict: true, schema: { type: 'object', properties: { answer: { type: 'string' } }, required: ['answer'], additionalProperties: false } } };
const apiKey = 'AIza-provider-fixture-secret';
const messages = [{ role: 'system' as const, content: 'Regras' }, { role: 'user' as const, content: `Pergunta ${apiKey}` }];
describe('Provedores de IA para chat e análise', () => {
  it('entrega os registros atuais ao provedor no chat, protegendo a chave também nas descrições', async () => {
    const state = createSeed();
    state.recurrences = [{ id: 'private-rule', description: `Aluguel ${apiKey}`, kind: 'expense', amount: 120000, category: 'Moradia', firstDate: '2026-01-05' }];
    const send = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ choices: [{ message: { content: JSON.stringify({
      answer: 'Há uma recorrência de aluguel registrada.', draft: null,
      suggestions: [{ label: 'Ver minhas metas', message: 'Quais metas tenho registradas?' }],
    }) } }] }));
    const raw = await completeWithAI({ apiKey, provider: 'gemini', model: 'gemini-fixture', responseFormat: chatResponseFormat, messages: [
      { role: 'system', content: activeChatRules },
      { role: 'assistant', content: 'Não tenho acesso à lista detalhada.' },
      chatContextMessage(state, '2026-12'),
      { role: 'user', content: 'Quais recorrências já tenho registradas?' },
    ] }, send);
    const body = JSON.parse(String(send.mock.calls[0][1]?.body));
    const current = body.messages.at(-2);
    expect(current.role).toBe('user');
    const payload = JSON.parse(current.content.slice(current.content.indexOf('\n') + 1));
    expect(payload.financialData.recurrences).toEqual([{ description: 'Aluguel [segredo removido]', kind: 'expense', amount: 120000, category: 'Moradia', firstDate: '2026-01-05' }]);
    expect(payload.financialData.coverage.recurrences).toEqual({ total: 1, included: 1, truncated: false });
    expect(JSON.stringify(body)).not.toContain('private-rule');
    expect(JSON.stringify(body)).not.toContain(apiKey);
    expect(parseChatResponse(raw).draft).toBeNull();
    expect(send).toHaveBeenCalledOnce();
  });
  it.each(['gemini', 'groq', 'deepseek', 'openrouter'] as AIProvider[])('envia credencial e modelo somente a %s, com o formato compatível', async provider => {
    const send = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ choices: [{ message: { content: '{"answer":"ok"}' } }] }));
    await completeWithAI({ apiKey, provider, model: 'chosen-model', messages, responseFormat }, send);
    const [url, options] = send.mock.calls[0]; const body = JSON.parse(String(options?.body));
    expect(url).toBe(providerBaseUrl({ apiKey, provider, model: 'chosen-model' }) + '/chat/completions');
    expect(new Headers(options?.headers).get('Authorization')).toBe(`Bearer ${apiKey}`);
    expect(options?.redirect).toBe('error'); expect(body.model).toBe('chosen-model');
    expect(body.response_format.type).toBe(provider === 'gemini' ? 'json_schema' : 'json_object');
    expect(body.max_completion_tokens).toBeUndefined(); expect(body.store).toBeUndefined();
    expect(JSON.stringify(body)).not.toContain(apiKey);
  });
  it('adapta Claude à API Messages e extrai somente a resposta estruturada', async () => {
    const send = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ content: [{ type: 'tool_use', name: 'nala_test', input: { answer: 'ok' } }] }));
    expect(await completeWithAI({ apiKey, provider: 'anthropic', model: 'claude-fixture', messages, responseFormat }, send)).toBe('{"answer":"ok"}');
    const [url, options] = send.mock.calls[0]; const body = JSON.parse(String(options?.body));
    expect(url).toBe('https://api.anthropic.com/v1/messages');
    expect(new Headers(options?.headers).get('x-api-key')).toBe(apiKey);
    expect(new Headers(options?.headers).has('Authorization')).toBe(false);
    expect(body.system).toBe('Regras'); expect(body.messages.map((item: { role: string }) => item.role)).toEqual(['user']);
    expect(body.tools[0].input_schema).toEqual(responseFormat.json_schema.schema); expect(body.tool_choice.name).toBe('nala_test');
  });
  it('não envia credenciais de outro provedor em fallback nem devolve erros externos', async () => {
    const send = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ error: { message: apiKey } }, { status: 401 }));
    await expect(completeWithAI({ apiKey, provider: 'gemini', model: 'chosen-model', messages }, send)).rejects.toMatchObject({ status: 503, message: expect.not.stringContaining(apiKey) });
    expect(send).toHaveBeenCalledOnce();
  });
  it('suporta APIs compatíveis sem exigir JSON Schema ou chave em servidor local', async () => {
    const send = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ choices: [{ message: { content: '```json\n{"answer":"ok"}\n```' } }] }));
    expect(await completeWithAI({ apiKey: '', provider: 'compatible', baseUrl: 'http://127.0.0.1:11434/v1', model: 'local-model', format: 'prompt', messages, responseFormat }, send)).toBe('{"answer":"ok"}');
    expect(new Headers(send.mock.calls[0][1]?.headers).has('Authorization')).toBe(false);
    expect(JSON.parse(String(send.mock.calls[0][1]?.body)).response_format).toBeUndefined();
  });
  it('usa o provedor e modelo temporários na análise mensal sem alterar a configuração salva', async () => {
    const state = createSeed(); state.recurrences = [];
    state.transactions = [{ id: 'fixture', kind: 'income', description: 'Receita', category: 'Receita', amount: 10000, date: '2026-12-10', status: 'paid' }];
    const oldModel = state.ai.model;
    const send = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ choices: [{ message: { content: JSON.stringify({ summary: 'Receita registrada no mês.', observations: [], nextSteps: [], goalIds: [] }) } }] }));
    const result = await analyzeMonth(state, '2026-12', { apiKey, provider: 'gemini', model: 'gemini-fixture' }, send, '2026-12-11');
    expect(result.model).toBe('gemini-fixture'); expect(state.ai.model).toBe(oldModel);
    expect(String(send.mock.calls[0][0])).toContain('generativelanguage.googleapis.com');
  });
});
