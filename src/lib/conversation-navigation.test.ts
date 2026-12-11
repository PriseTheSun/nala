import { describe, expect, it } from 'vitest';
import { conversationNavigation, selectedConversation } from './conversation-navigation';

const id = '5c9f5947-c081-4f66-a16b-f55f486737ed';
describe('Seleção privada da conversa na navegação', () => {
  it('restaura apenas o identificador associado à conta conectada', () => {
    const state = conversationNavigation(id, 'alice');
    expect(selectedConversation('', state, 'alice')).toBe(id);
    expect(selectedConversation('', state, 'bob')).toBe('');
    expect(selectedConversation('', state, '')).toBe('');
    expect(state).toEqual({ conversation: { id, userId: 'alice' } });
    expect(conversationNavigation('', 'alice')).toBeNull();
  });
  it('aceita links anteriores sem depender do estado da navegação', () => {
    expect(selectedConversation(`?conversa=${id}`, null, 'alice')).toBe(id);
    expect(selectedConversation(`?conversa=${id}`, null, '')).toBe('');
    expect(selectedConversation(`?conversa=${id}&conversa=${id}`, null, 'alice')).toBe('');
  });
  it.each(['../state', 'https://external.invalid', 'not-a-uuid', `${id}/turns`, `${id}?other=value`, ''])('não transforma uma seleção inválida em caminho de API: %s', value => {
    expect(selectedConversation(`?conversa=${encodeURIComponent(value)}`, null, 'alice')).toBe('');
    expect(selectedConversation('', { conversation: { id: value, userId: 'alice' } }, 'alice')).toBe('');
    if (value) expect(() => conversationNavigation(value, 'alice')).toThrow('Conversa inválida');
  });
  it.each([null, undefined, [], 'invalid', { conversation: null }, { conversation: 1 }, { conversation: { id, userId: null } }])('ignora estado incompleto ou adulterado', state => {
    expect(selectedConversation('', state, 'alice')).toBe('');
  });
});
