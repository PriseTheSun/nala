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
};
const createStoreContext = () => createContext<Store | null>(null);
const Context: ReturnType<typeof createStoreContext> =
  import.meta.hot?.data.storeContext ?? createStoreContext();
if (import.meta.hot) import.meta.hot.data.storeContext = Context;
type Record = { data: State; revision: number };
export function StoreProvider({ children }: { children: ReactNode }) {
  const [record, setRecord] = useState<Record | null>(null);
  const [error, setError] = useState("");
  const [month, setMonth] = useState(currentMonth);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  useEffect(() => {
    api<Record>("/state")
      .then(setRecord)
      .catch((e) => setError(e.message));
  }, []);
  const toast = (text: string) => {
    setMessage(text);
    window.setTimeout(() => setMessage((m) => (m === text ? "" : m)), 5000);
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
      toast(action);
      return true;
    } catch (e) {
      toast(e instanceof Error ? e.message : "Falha ao salvar.");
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
        <h2>Não foi possível carregar o Financefy</h2>
        <p>{error}</p>
        <button onClick={() => location.reload()}>Tentar novamente</button>
      </div>
    );
  if (!record)
    return (
      <div className="loading-screen">
        <img src="/financefy.svg" width="48" alt="Financefy" />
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
      }}
    >
      {children}
      {message && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
    </Context.Provider>
  );
}
export function useStore() {
  const store = useContext(Context);
  if (!store) throw new Error("StoreProvider ausente");
  return store;
}
