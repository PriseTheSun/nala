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
  Target,
  Bot,
  ChartColumnIncreasing,
  Settings2,
  ShieldCheck,
  Settings,
  Bell,
  ChevronRight,
  Eye,
  EyeOff,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  History,
} from "lucide-react";
import { AuthProvider, useAuth } from "./lib/auth";
import { StoreProvider, useStore } from "./lib/store";
import { ServerNotificationsProvider, useServerNotifications } from "./lib/server-notifications";
import { SharingInvitation } from "./pages/SharingInvitation";
import { notifications } from "./lib/finance";
import { Button, Badge } from "./components/ui";
import { TransactionForm } from "./components/TransactionForm";
import { Avatar } from "./components/Avatar";
import { Logo } from "./components/Logo";
import { ThemeToggle } from "./components/ThemeToggle";
import { ThemeProvider } from "./lib/theme";
import { Toaster } from "./components/Toaster";
import { Tooltip, TooltipProvider } from "./components/Tooltip";
import { BotMotionProvider } from "./lib/bot-motion";
import { AuthPage } from "./pages/Auth";
import { Dashboard } from "./pages/Dashboard";
import { Transactions } from "./pages/Transactions";
import { Changelog } from "./pages/Changelog";
import { Goals } from "./pages/Planning";
import { Guidance, Reports } from "./pages/Intelligence";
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
    ],
  },
  {
    title: "SEUS PRÓXIMOS PASSOS",
    items: [
      ["/metas", "Metas financeiras", Target],
    ],
  },
  {
    title: "INTELIGÊNCIA FINANCEIRA",
    items: [
      ["/orientacao-financeira", "Nala.AI", Bot],
      ["/relatorios", "Relatórios", ChartColumnIncreasing],
    ],
  },
  {
    title: "SEU ESPAÇO",
    items: [
      ["/gerenciador-ia", "Gerenciador de IA", Settings2],
      ["/auditoria", "Auditoria e segurança", ShieldCheck],
      ["/configuracoes", "Configurações", Settings],
      ["/changelog", "Changelog e versão", History],
    ],
  },
];
function Shell() {
  const serverNotices = useServerNotifications();
  const { state, month, toast } = useStore(),
    { logout } = useAuth(),
    location = useLocation();
  const [create, setCreate] = useState(false),
    [mobile, setMobile] = useState(false),
    [hidden, setHidden] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem("nala-sidebar-collapsed") === "true";
    } catch {
      return false;
    }
  });
  function toggleSidebar() {
    setCollapsed((value) => {
      try {
        localStorage.setItem("nala-sidebar-collapsed", String(!value));
      } catch {
        /* Session preference still works. */
      }
      return !value;
    });
  }
  const isChat = location.pathname === "/orientacao-financeira";
  const active =
    groups
      .flatMap((g) => g.items)
      .find((i) => i[0] === location.pathname)?.[1] || "Notificações";
  const unread = notifications(state, month).filter(
    (n) => !state.readNotifications.includes(n.id),
  ).length + serverNotices.unreadCount;
  if (isChat)
    return (
      <main id="main" className="chat-page">
        <Guidance />
      </main>
    );
  return (
    <div
      className={`app ${hidden ? "hide-values" : ""} ${collapsed ? "sidebar-collapsed" : ""}`}
    >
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
      <aside id="main-sidebar" className={`sidebar ${mobile ? "open" : ""}`}>
        <div className="sidebar-brand-row">
          <Link
            to="/dashboard"
            className="brand"
            aria-label="Nala — Visão geral"
            onClick={() => setMobile(false)}
          >
            <Logo className="sidebar-logo-full" />
            <Logo compact className="sidebar-logo-compact" />
          </Link>
          <Button
            variant="ghost"
            className="icon-button sidebar-mobile-close"
            aria-label="Fechar menu"
            onClick={() => setMobile(false)}
          >
            <X size={20} />
          </Button>
        </div>
        <nav id="main-navigation" aria-label="Navegação principal">
          {groups.map((g) => (
            <div className="nav-group" key={g.title}>
              <div className="nav-label">{g.title}</div>
              {g.items.map(([path, label, Icon]) => {
                const I = Icon as typeof Wallet;
                return (
                  <Tooltip
                    key={String(path)}
                    content={String(label)}
                    side="right"
                  >
                    <NavLink
                      to={String(path)}
                      aria-label={String(label)}
                      onClick={() => setMobile(false)}
                    >
                      <I size={18} strokeWidth={1.7} />
                      <span>{String(label)}</span>
                      {path === "/orientacao-financeira" && (
                        <span className="nav-ai">AI</span>
                      )}
                    </NavLink>
                  </Tooltip>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="profile">
            <Tooltip content="Configurações do perfil" side="right">
              <Link
                to="/configuracoes"
                className="sidebar-profile-link"
                aria-label={`Perfil de ${state.profile.name}`}
                onClick={() => setMobile(false)}
              >
                <Avatar profile={state.profile} />
                <div className="sidebar-profile-copy">
                  <strong>{state.profile.name}</strong>
                  <small>Conta pessoal</small>
                </div>
              </Link>
            </Tooltip>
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
            <Button
              variant="ghost"
              className="icon-button sidebar-collapse"
              aria-label={
                collapsed ? "Expandir menu lateral" : "Recolher menu lateral"
              }
              aria-expanded={!collapsed}
              aria-controls="main-navigation"
              onClick={toggleSidebar}
            >
              {collapsed ? (
                <PanelLeftOpen size={19} />
              ) : (
                <PanelLeftClose size={19} />
              )}
            </Button>
            <nav aria-label="Breadcrumb">
              <ol className="breadcrumb-list">
                <li>
                  {location.pathname === "/dashboard" ? (
                    <span aria-current="page">Visão geral</span>
                  ) : (
                    <Link to="/dashboard">Visão geral</Link>
                  )}
                </li>
                {location.pathname !== "/dashboard" && (
                  <>
                    <li aria-hidden="true">
                      <ChevronRight size={14} />
                    </li>
                    <li>
                      <span aria-current="page">{String(active)}</span>
                    </li>
                  </>
                )}
              </ol>
            </nav>
          </div>
          <div className="topbar-right">
            <ThemeToggle />
            {state.profile.demo && <Badge>Dados de exemplo</Badge>}
            <Button
              variant="ghost"
              className="icon-button"
              aria-label={hidden ? "Mostrar valores" : "Ocultar valores"}
              onClick={() => setHidden(!hidden)}
            >
              {hidden ? <EyeOff size={19} /> : <Eye size={19} />}
            </Button>
            <Tooltip content="Notificações">
              <Link
                to="/notificacoes"
                className="notification-button"
                aria-label={`Notificações, ${unread} não lidas`}
              >
                <Bell size={19} />
                {unread > 0 && <span />}
              </Link>
            </Tooltip>
          </div>
        </header>
        <main id="main">
          {
            <div className="period-row">
              <span className="period-context">
                INTELIGÊNCIA EM CONTROLE FINANCEIRO
              </span>
            </div>
          }
          <Routes>
            <Route
              path="/dashboard"
              element={<Dashboard onNew={() => setCreate(true)} />}
            />
            <Route
              path="/movimentacoes"
              element={<Transactions onNew={() => setCreate(true)} />}
            />
            <Route path="/metas" element={<Goals />} />
            <Route path="/orientacao-financeira" element={<Guidance />} />
            <Route path="/relatorios" element={<Reports />} />
            <Route path="/fluxo-de-caixa" element={<Navigate to="/movimentacoes?view=year" replace />} />
            <Route path="/gerenciador-ia" element={<AIManager />} />
            <Route path="/auditoria" element={<Audit />} />
            <Route path="/configuracoes" element={<SettingsPage />} />
            <Route path="/notificacoes" element={<Notifications />} />
            <Route path="/changelog" element={<Changelog />} />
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
  const { pathname } = useLocation();
  if (pathname === "/compartilhamento/aceitar") return <SharingInvitation />;
  if (pathname === "/cadastro" || pathname === "/cadastro/verificar") return <AuthPage />;
  return user ? (
    <StoreProvider key={user.id}>
      <ServerNotificationsProvider>
      <Shell />
      </ServerNotificationsProvider>
    </StoreProvider>
  ) : (
    <AuthPage />
  );
}
export default function App() {
  return (
    <ThemeProvider>
      <BotMotionProvider>
        <TooltipProvider delayDuration={350} skipDelayDuration={100}>
          <BrowserRouter>
            <AuthProvider>
              <Authenticated />
            </AuthProvider>
            <Toaster />
          </BrowserRouter>
        </TooltipProvider>
      </BotMotionProvider>
    </ThemeProvider>
  );
}
