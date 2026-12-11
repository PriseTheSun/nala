import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from './api';
import type { AppNotice } from './sharing';
type Notices = { items: AppNotice[]; unreadCount: number; error: string; refresh: () => Promise<void>; markRead: (ids?: string[]) => Promise<void> };
const Context = createContext<Notices | null>(null);
export const sharingChanged = () => window.dispatchEvent(new Event('nala-sharing-change'));
export function ServerNotificationsProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<{ items: AppNotice[]; unreadCount: number }>({ items: [], unreadCount: 0 });
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    try { setData(await api('/notifications')); setError(''); }
    catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível atualizar as notificações.'); }
  }, []);
  useEffect(() => {
    const update = () => { if (!document.hidden) void refresh(); };
    update(); const timer = window.setInterval(update, 30000);
    window.addEventListener('focus', update); window.addEventListener('nala-sharing-change', update);
    document.addEventListener('visibilitychange', update);
    return () => { clearInterval(timer); window.removeEventListener('focus', update); window.removeEventListener('nala-sharing-change', update); document.removeEventListener('visibilitychange', update); };
  }, [refresh]);
  return <Context.Provider value={{ ...data, error, refresh, markRead: async ids => { await api('/notifications/read', { method: 'POST', body: JSON.stringify(ids ? { ids } : {}) }); await refresh(); } }}>{children}</Context.Provider>;
}
export const useServerNotifications = () => useContext(Context)!;
