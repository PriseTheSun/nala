import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
type ConversationNavigation = { conversation: { id: string; userId: string } };

export function conversationNavigation(id: string, userId: string): ConversationNavigation | null {
  if (!id || !userId) return null;
  if (!uuid.test(id)) throw new Error('Conversa inválida.');
  // Only selection metadata belongs in browser history. Authorization stays on the server.
  return { conversation: { id, userId } };
}

export function selectedConversation(search: string, state: unknown, userId: string) {
  if (!userId) return '';
  const legacy = new URLSearchParams(search).getAll('conversa');
  if (legacy.length) return legacy.length === 1 && uuid.test(legacy[0]) ? legacy[0] : '';
  if (!state || typeof state !== 'object' || !('conversation' in state)) return '';
  const entry = state.conversation;
  if (!entry || typeof entry !== 'object' || !('id' in entry) || !('userId' in entry)) return '';
  return entry.userId === userId && typeof entry.id === 'string' && uuid.test(entry.id) ? entry.id : '';
}

export function useConversationNavigation(userId: string) {
  const location = useLocation();
  const navigate = useNavigate();
  const selected = selectedConversation(location.search, location.state, userId);
  useEffect(() => {
    if (!new URLSearchParams(location.search).has('conversa')) return;
    void navigate({ pathname: location.pathname, search: '', hash: '' }, {
      replace: true, state: conversationNavigation(selected, userId),
    });
  }, [location.pathname, location.search, navigate, selected, userId]);

  function select(id: string, replace = false) {
    if (id === selected && !location.search && !location.hash) return;
    void navigate({ pathname: location.pathname, search: '', hash: '' }, {
      replace, state: conversationNavigation(id, userId),
    });
  }
  return { selected, select };
}
