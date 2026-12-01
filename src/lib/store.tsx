import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { type State } from "./model";
import { currentMonth } from "./finance";
import { api } from "./api";
import { toast as notify } from "sonner";
import { useAuth } from "./auth";
import type { ChatDraft, ChatInteraction } from "./chat-actions";
type Store = {
  state: State;
  month: string;
  setMonth: (month: string) => void;
  update: (
    action: string,
    detail: string,
    mutate: (state: State) => State,
  ) => Promise<boolean>;
  replace: (state: State) => Promise<void>;
  toast: (message: string) => void;
  saving: boolean;
  saveChatDraft: (
    conversationId: string,
    turnId: string,
    draft: ChatDraft,
  ) => Promise<ChatInteraction>;
};
const createStoreContext = () => createContext<Store | null>(null);
const Context: ReturnType<typeof createStoreContext> =
  import.meta.hot?.data.storeContext ?? createStoreContext();
if (import.meta.hot) import.meta.hot.data.storeContext = Context;
type Record = { data: State; revision: number };
export function StoreProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const monthKey = `nala-month:${user!.id}`;
  const [record, setRecord] = useState<Record | null>(null);
  const [error, setError] = useState("");
  const [month, changeMonth] = useState(() => {
    try {
      const value = localStorage.getItem(monthKey);
      if (value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value)) return value;
    } catch {
      /* Use current month. */
    }
    return currentMonth();
  });
  const setMonth = (value: string) => {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) return;
    changeMonth(value);
    try {
      localStorage.setItem(monthKey, value);
    } catch {
      /* Keep this session's selection. */
    }
  };
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  useEffect(() => {
    api<Record>("/state")
      .then(setRecord)
      .catch((e) => setError(e.message));
  }, []);
  const toast = (text: string) => {
    notify(text);
  };
  const update: Store["update"] = async (action, detail, mutate) => {
    if (!record || busy.current) return false;
    busy.current = true;
    setSaving(true);
    try {
      const next = await api<Record>("/state", {
        method: "PUT",
        body: JSON.stringify({
          data: mutate(structuredClone(record.data)),
          revision: record.revision,
          action,
          detail,
        }),
      });
      setRecord(next);
      notify.success(action);
      return true;
    } catch (e) {
      notify.error(e instanceof Error ? e.message : "Falha ao salvar.");
      try {
        setRecord(await api<Record>("/state"));
      } catch {
        /* Keep last confirmed state. */
      }
      return false;
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };
  if (error)
    return (
      <div className="loading-screen">
        <h2>Não foi possível carregar o Nala</h2>
        <p>{error}</p>
        <button onClick={() => location.reload()}>Tentar novamente</button>
      </div>
    );
  if (!record)
    return (
      <div className="loading-screen">
        <img src="/nala.svg" width="48" alt="Nala" />
        <p>Organizando suas finanças…</p>
      </div>
    );
  return (
    <Context.Provider
      value={{
        state: record.data,
        month,
        setMonth,
        update,
        replace: async (next) => {
          await update(
            "Dados importados",
            "Base financeira substituída pelo usuário.",
            () => next,
          );
        },
        toast,
        saving,
        saveChatDraft: async (conversationId, turnId, draft) => {
          if (busy.current)
            throw new Error("Aguarde o registro atual terminar de salvar.");
          busy.current = true;
          setSaving(true);
          try {
            const result = await api<{
              state: Record;
              turn: { interaction: ChatInteraction };
            }>(`/ai/conversations/${conversationId}/turns/${turnId}/apply`, {
              method: "POST",
              body: JSON.stringify(draft),
            });
            setRecord(result.state);
            notify.success("Registro salvo nas suas finanças");
            return result.turn.interaction;
          } catch (error) {
            try {
              setRecord(await api<Record>("/state"));
            } catch {
              /* Keep confirmed state. */
            }
            throw error;
          } finally {
            busy.current = false;
            setSaving(false);
          }
        },
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useStore() {
  const store = useContext(Context);
  if (!store) throw new Error("StoreProvider ausente");
  return store;
}
