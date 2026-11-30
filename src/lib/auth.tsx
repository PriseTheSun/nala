import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api } from "./api";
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
  useEffect(() => {
    api<User>("/auth/me")
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);
  const logout = async () => {
    await api("/auth/logout", { method: "POST" });
    setUser(null);
  };
  return (
    <Context.Provider value={{ user, setUser, logout }}>
      {loading ? (
        <div className="loading-screen">
          <img src="/financefy.svg" width="48" alt="Financefy" />
          <p>Bem-vindo à Financefy.</p>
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
