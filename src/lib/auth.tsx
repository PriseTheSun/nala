import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { api, bindDocumentUser, invalidateDocument } from "./api";
import { clearLocalAIKey } from "./local-ai-key";
export type User = { id: string; name: string; email: string };
type AuthContext = {
  user: User | null;
  setUser: (user: User | null) => void;
  logout: () => Promise<void>;
};
// Preserve context identity when Vite refreshes modules that export hooks too.
const createAuthContext = () => createContext<AuthContext | null>(null);
const Context: ReturnType<typeof createAuthContext> =
  import.meta.hot?.data.authContext ?? createAuthContext();
if (import.meta.hot) import.meta.hot.data.authContext = Context;
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const signalKey = "nala-session-change";
  const channel = useRef<BroadcastChannel | null>(null);
  useEffect(() => {
    let mounted = true;
    api<User>("/auth/me").then((authenticated) => {
      if (mounted) {
        bindDocumentUser(authenticated.id);
        setUser(authenticated);
      }
    }).catch(() => {}).finally(() => { if (mounted) setLoading(false); });
    const changed = (event: StorageEvent) => { if (event.key === signalKey) invalidateDocument(); };
    window.addEventListener("storage", changed);
    try {
      channel.current = new BroadcastChannel(signalKey);
      channel.current.onmessage = invalidateDocument;
    } catch { /* The storage and session checks also cover this browser. */ }
    return () => {
      mounted = false;
      window.removeEventListener("storage", changed);
      channel.current?.close();
      channel.current = null;
    };
  }, []);
  useEffect(() => {
    if (!user) return;
    const verify = () => {
      if (!document.hidden) void api<User>("/auth/me").then((current) => {
        if (current.id !== user.id) invalidateDocument();
      }).catch(() => {});
    };
    window.addEventListener("pageshow", verify);
    window.addEventListener("focus", verify);
    document.addEventListener("visibilitychange", verify);
    return () => {
      window.removeEventListener("pageshow", verify);
      window.removeEventListener("focus", verify);
      document.removeEventListener("visibilitychange", verify);
    };
  }, [user]);
  function changeSession() {
    channel.current?.postMessage("change");
    try { localStorage.setItem(signalKey, crypto.randomUUID()); } catch { /* Server binding remains active. */ }
    invalidateDocument();
  }
  const logout = async () => {
    clearLocalAIKey();
    await api("/auth/logout", { method: "POST" });
    changeSession();
  };
  return (
    <Context.Provider value={{ user, setUser: changeSession, logout }}>
      {loading ? (
        <div className="loading-screen">
          <img src="/nala.svg" width="48" alt="Nala" />
          <p>Bem-vindo à Nala.</p>
        </div>
      ) : (
        children
      )}
    </Context.Provider>
  );
}
export function useAuth() {
  return useContext(Context)!;
}
