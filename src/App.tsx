import { useState } from "react";
import {
  BrowserRouter,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  Link,
} from "react-router-dom";
import {
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  CreditCard,
  ChartNoAxesCombined,
  Target,
  TrendingUp,
  Sparkles,
  ChartColumnIncreasing,
  Settings2,
  ShieldCheck,
  Settings,
  Bell,
  ChevronRight,
  ChevronLeft,
  Eye,
  EyeOff,
  LogOut,
  Menu,
  X,
  Leaf,
} from "lucide-react";
import { AuthProvider, useAuth } from "./lib/auth";
import { StoreProvider, useStore } from "./lib/store";
import { monthLabel, shiftMonth, notifications } from "./lib/finance";
import { Button, Badge } from "./components/ui";
import { TransactionForm } from "./components/TransactionForm";
import { AuthPage } from "./pages/Auth";
import { Dashboard } from "./pages/Dashboard";
import { Transactions } from "./pages/Transactions";
import { Accounts, Cards, Budget, Goals, Investments } from "./pages/Planning";
import { Guidance, Reports, CashFlow } from "./pages/Intelligence";
import {
  AIManager,
  Audit,
  Notifications,
  Settings as SettingsPage,
} from "./pages/Settings";
const groups = [
  {
    title: "SEU DIA A DIA",
    items: [
      ["/dashboard", "Visão geral", LayoutDashboard],
      ["/movimentacoes", "Movimentações", ArrowLeftRight],
      ["/contas", "Contas", Wallet],
      ["/cartoes", "Cartões e faturas", CreditCard],
    ],
  },
  {
    title: "SEUS PRÓXIMOS PASSOS",
    items: [
      ["/orcamento", "Orçamento", ChartNoAxesCombined],
      ["/metas", "Metas financeiras", Target],
      ["/investimentos", "Investimentos", TrendingUp],
    ],
  },
  {
    title: "INTELIGÊNCIA FINANCEIRA",
    items: [
      ["/orientacao-financeira", "Chat com a Financefy", Sparkles],
      ["/relatorios", "Relatórios", ChartColumnIncreasing],
      ["/fluxo-de-caixa", "Fluxo de caixa", TrendingUp],
    ],
  },
  {
    title: "SEU ESPAÇO",
    items: [
      ["/gerenciador-ia", "Gerenciador de IA", Settings2],
      ["/auditoria", "Auditoria e segurança", ShieldCheck],
      ["/configuracoes", "Configurações", Settings],
    ],
  },
];
function Shell() {
  const { state, month, setMonth, saving, toast } = useStore(),
    { logout } = useAuth(),
    location = useLocation();
  const [create, setCreate] = useState(false),
    [mobile, setMobile] = useState(false),
    [hidden, setHidden] = useState(false);
  const active =
    groups
      .flatMap((g) => g.items)
      .find((i) => i[0] === location.pathname)?.[1] || "Notificações";
  const unread = notifications(state, month).filter(
    (n) => !state.readNotifications.includes(n.id),
  ).length;
  if (location.pathname === "/orientacao-financeira") {
    return (
      <main id="main" className="chat-page">
        <Guidance />
      </main>
    );
  }
  return (
    <div className={`app ${hidden ? "hide-values" : ""}`}>
      <a className="skip-link" href="#main">
        Pular para o conteúdo
      </a>
      {mobile && (
        <button
          className="sidebar-backdrop"
          aria-label="Fechar menu"
          onClick={() => setMobile(false)}
        />
      )}
      <aside className={`sidebar ${mobile ? "open" : ""}`}>
        <Link to="/dashboard" className="brand">
          <img src="/financefy.svg" alt="" />
          Financefy
        </Link>
        <div className="workspace-badge">
          <span className="workspace-avatar">
            <Leaf size={18} />
          </span>
          <div>
            <strong>Meu espaço pessoal</strong>
            <small>Um futuro mais tranquilo</small>
          </div>
        </div>
        <nav aria-label="Navegação principal">
          {groups.map((g) => (
            <div className="nav-group" key={g.title}>
              <div className="nav-label">{g.title}</div>
              {g.items.map(([path, label, Icon]) => {
                const I = Icon as typeof Wallet;
                return (
                  <NavLink
                    key={String(path)}
                    to={String(path)}
                    onClick={() => setMobile(false)}
                  >
                    <I size={18} strokeWidth={1.7} />
                    <span>{String(label)}</span>
                    {path === "/orientacao-financeira" && (
                      <span className="nav-ai">AI</span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <Sparkles size={19} />
            <strong>
              Pequenos passos.
              <br />
              Grandes possibilidades.
            </strong>
          </div>
          <div className="profile">
            <span className="profile-avatar">
              {state.profile.name.slice(0, 2).toUpperCase()}
            </span>
            <div>
              <strong>{state.profile.name}</strong>
              <small>Conta pessoal</small>
            </div>
            <Button
              variant="ghost"
              className="icon-button"
              aria-label="Sair da conta"
              onClick={() => logout().catch((e) => toast(e.message))}
            >
              <LogOut size={16} />
            </Button>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumbs">
            <Button
              variant="ghost"
              className="mobile-toggle icon-button"
              aria-label="Abrir menu"
              onClick={() => setMobile(!mobile)}
            >
              {mobile ? <X size={20} /> : <Menu size={20} />}
            </Button>
            <span>Meu espaço</span>
            <ChevronRight size={14} />
            <strong>{String(active)}</strong>
          </div>
          <div className="topbar-right">
            {state.profile.demo && <Badge>Dados de exemplo</Badge>}
            <span className="save-status">
              {saving ? "Salvando…" : "Tudo salvo"}
            </span>
            <Button
              variant="ghost"
              className="icon-button"
              aria-label={hidden ? "Mostrar valores" : "Ocultar valores"}
              onClick={() => setHidden(!hidden)}
            >
              {hidden ? <EyeOff size={19} /> : <Eye size={19} />}
            </Button>
            <Link
              to="/notificacoes"
              className="notification-button"
              aria-label={`Notificações, ${unread} não lidas`}
            >
              <Bell size={19} />
              {unread > 0 && <span />}
            </Link>
            <span className="profile-avatar small">
              {state.profile.name[0].toUpperCase()}
            </span>
          </div>
        </header>
        <main id="main">
          <div className="period-row">
            <span className="period-context">CONTROLE DE FINANÇAS PESSOAL</span>
            <div className="month-picker">
              <Button
                variant="ghost"
                className="icon-button"
                aria-label="Mês anterior"
                onClick={() => setMonth(shiftMonth(month, -1))}
              >
                <ChevronLeft size={16} />
              </Button>
              <label className="month-label">
                <span>{monthLabel(month)}</span>
                <input
                  type="month"
                  value={month}
                  aria-label="Período financeiro"
                  onChange={(e) => e.target.value && setMonth(e.target.value)}
                />
              </label>
              <Button
                variant="ghost"
                className="icon-button"
                aria-label="Próximo mês"
                onClick={() => setMonth(shiftMonth(month, 1))}
              >
                <ChevronRight size={16} />
              </Button>
            </div>
          </div>
          <Routes>
            <Route
              path="/dashboard"
              element={<Dashboard onNew={() => setCreate(true)} />}
            />
            <Route
              path="/movimentacoes"
              element={<Transactions onNew={() => setCreate(true)} />}
            />
            <Route path="/contas" element={<Accounts />} />
            <Route path="/cartoes" element={<Cards />} />
            <Route path="/orcamento" element={<Budget />} />
            <Route path="/metas" element={<Goals />} />
            <Route path="/investimentos" element={<Investments />} />
            <Route path="/orientacao-financeira" element={<Guidance />} />
            <Route path="/relatorios" element={<Reports />} />
            <Route path="/fluxo-de-caixa" element={<CashFlow />} />
            <Route path="/gerenciador-ia" element={<AIManager />} />
            <Route path="/auditoria" element={<Audit />} />
            <Route path="/configuracoes" element={<SettingsPage />} />
            <Route path="/notificacoes" element={<Notifications />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </main>
      </div>
      {create && <TransactionForm onClose={() => setCreate(false)} />}
    </div>
  );
}
function Authenticated() {
  const { user } = useAuth();
  return user ? (
    <StoreProvider key={user.id}>
      <Shell />
    </StoreProvider>
  ) : (
    <AuthPage />
  );
}
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Authenticated />
      </AuthProvider>
    </BrowserRouter>
  );
}
