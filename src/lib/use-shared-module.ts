import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api';
import { useStore } from './store';
import type { SharedModuleData, SharingModule } from './sharing';
export function useSharedModule<M extends SharingModule>(module: M) {
  const { month } = useStore();
  const [data, setData] = useState<SharedModuleData[M] | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const sequence = useRef(0);
  const refresh = useCallback(async () => {
    const request = ++sequence.current;
    try {
      const result = await api<SharedModuleData[M]>(`/sharing/content/${module}?month=${month}`);
      if (request === sequence.current) { setData(result); setError(''); }
    } catch (e) {
      if (request === sequence.current) { setData(null); setError(e instanceof Error ? e.message : 'Não foi possível atualizar o compartilhamento.'); }
    } finally { if (request === sequence.current) setLoading(false); }
  }, [module, month]);
  useEffect(() => {
    setData(null); setLoading(true); void refresh();
    const update = () => { if (!document.hidden) void refresh(); };
    const timer = window.setInterval(update, 15000);
    window.addEventListener('focus', update); window.addEventListener('nala-sharing-change', update); document.addEventListener('visibilitychange', update);
    return () => { sequence.current++; clearInterval(timer); window.removeEventListener('focus', update); window.removeEventListener('nala-sharing-change', update); document.removeEventListener('visibilitychange', update); };
  }, [refresh]);
  return { data, error, loading, refresh };
}
