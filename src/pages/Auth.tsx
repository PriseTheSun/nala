import { useEffect, useState, type FormEvent } from "react";
import { Eye, EyeOff, LoaderCircle, LockKeyhole, MailCheck } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button, Field, Input } from "../components/ui";
import { api, ApiError } from "../lib/api";
import { captureRegistrationLink } from "../lib/registration-link";
import { useAuth, type User } from "../lib/auth";
import "./Auth.css";
import { Logo } from "../components/Logo";
import { ThemeToggle } from "../components/ThemeToggle";
import { Tooltip } from "../components/Tooltip";

let entryToken = typeof window === "undefined" ? null : captureRegistrationLink(window.location, window.history);
type Mode = "login" | "email" | "sent" | "verify" | "register" | "expired" | "loading";
type Registration = { email: string; expiresAt: string };

function PasswordField({
  name,
  label,
  autoComplete,
  hint,
  error,
  onChange,
}: {
  name: string;
  label: string;
  autoComplete: "new-password" | "current-password";
  hint?: string;
  error?: string;
  onChange?: () => void;
}) {
  const [visible, setVisible] = useState(false);
  const id = `auth-${name}`;
  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <div className="auth-password">
        <Input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          placeholder={
            name === "confirmPassword" ? "Repita sua senha" : "Sua senha"
          }
          autoComplete={autoComplete}
          required
          minLength={10}
          maxLength={128}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${id}-hint` : undefined}
          onChange={onChange}
        />
        <Tooltip content={`${visible ? "Ocultar" : "Mostrar"} senha`}>
          <button
            type="button"
            onClick={() => setVisible(!visible)}
            aria-label={`${visible ? "Ocultar" : "Mostrar"} ${name === "confirmPassword" ? "confirmação de senha" : "senha"}`}
            aria-pressed={visible}
            aria-controls={id}
          >
            {visible ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </Tooltip>
      </div>
      {(error || hint) && (
        <small
          id={`${id}-hint`}
          className={error ? "auth-field-error" : undefined}
          role={error ? "alert" : undefined}
        >
          {error || hint}
        </small>
      )}
    </div>
  );
}

export function AuthPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>(() => location.pathname === "/cadastro/verificar"
    ? entryToken ? "verify" : "expired" : location.pathname === "/cadastro" ? "loading" : "login");
  const [token, setToken] = useState(entryToken);
  const [email, setEmail] = useState("");
  const [expiresAt, setExpiresAt] = useState(0);
  const [retryAt, setRetryAt] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const { setUser } = useAuth();
  const register = mode === "register";
  const remaining = Math.max(0, Math.ceil((retryAt - now) / 1000));

  useEffect(() => {
    if (location.pathname !== "/cadastro") return;
    let active = true;
    setMode("loading");
    void api<Registration>("/auth/registration").then(result => {
      if (!active) return;
      setEmail(result.email);
      setExpiresAt(Date.parse(result.expiresAt));
      setMode("register");
    }).catch(error => {
      if (!active) return;
      setMode("email");
      if (!(error instanceof ApiError && error.code === "REGISTRATION_EXPIRED"))
        setError("Não foi possível conferir o cadastro. Tente novamente.");
    });
    return () => { active = false; };
  }, [location.pathname]);

  useEffect(() => {
    if (mode !== "sent" && mode !== "register") return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [mode]);
  useEffect(() => {
    if (mode === "register" && expiresAt && now >= expiresAt) setMode("expired");
  }, [mode, now, expiresAt]);

  async function sendEmail() {
    const result = await api<{ message: string }>("/auth/registration/request", {
      method: "POST", body: JSON.stringify({ email }),
    });
    setNotice(result.message);
    setRetryAt(Date.now() + 60000);
    setNow(Date.now());
    setMode("sent");
  }

  async function restart(target: "login" | "email") {
    setBusy(true);
    setError("");
    try {
      await api("/auth/registration/cancel", { method: "POST" });
      entryToken = null;
      setToken(null);
      setPasswordError("");
      setNotice("");
      setExpiresAt(0);
      navigate(target === "login" ? "/" : "/cadastro", { replace: true });
      setMode(target);
    } catch { setError("Não foi possível reiniciar. Tente novamente."); }
    finally { setBusy(false); }
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const formElement = e.currentTarget;
    const form = new FormData(formElement);
    setError("");
    setPasswordError("");
    if (register && form.get("password") !== form.get("confirmPassword")) {
      setPasswordError("As senhas não coincidem. Confira e tente novamente.");
      (
        formElement.elements.namedItem("confirmPassword") as HTMLInputElement
      )?.focus();
      return;
    }
    setBusy(true);
    try {
      if (mode === "email" || mode === "sent") {
        await sendEmail();
        return;
      }
      if (mode === "verify") {
        const result = await api<Registration & { existingAccount: boolean }>("/auth/registration/verify", {
          method: "POST", body: JSON.stringify({ token }),
        });
        entryToken = null;
        setToken(null);
        setEmail(result.email);
        if (result.existingAccount) {
          setNotice("Este e-mail já tem uma conta. Entre com sua senha.");
          navigate("/", { replace: true });
          setMode("login");
        } else {
          setExpiresAt(Date.parse(result.expiresAt));
          setMode("register");
          navigate("/cadastro", { replace: true });
        }
        return;
      }
      if (mode !== "login" && mode !== "register") return;
      const authenticated = await api<User>(register ? "/auth/register" : "/auth/login", {
        method: "POST",
        body: JSON.stringify({ name: form.get("name"), email, password: form.get("password") }),
      });
      navigate("/dashboard", { replace: true });
      setUser(
        authenticated,
      );
    } catch (e) {
      if (e instanceof ApiError && e.code === "REGISTRATION_EXPIRED") setMode("expired");
      setError(
        e instanceof Error
          ? e.message
          : "Não foi possível continuar. Tente novamente.",
      );
    } finally {
      setBusy(false);
    }
  }

  const headings: Record<Mode, [string, string]> = {
    login: ["Que bom ter você aqui.", "Entre na sua conta e dê o próximo passo para uma vida financeira mais leve."],
    email: ["Vamos começar pelo seu e-mail.", "Enviaremos um link para confirmar que este endereço é seu."],
    sent: ["Confira seu e-mail.", "Abra a mensagem da Nala e confirme seu endereço para continuar o cadastro."],
    verify: ["Confirme seu e-mail.", "Continue para validar seu endereço e abrir o formulário de cadastro."],
    register: ["Crie sua conta na Nala.", "E-mail confirmado. Agora escolha como podemos te chamar e crie sua senha."],
    expired: ["Vamos enviar um novo link.", "O link expirou, já foi utilizado ou não está disponível nesta página."],
    loading: ["Conferindo seu cadastro…", "Só um instante."],
  };
  const buttons: Partial<Record<Mode, string>> = {
    login: "Entrar na Nala", email: "Enviar link de confirmação", sent: remaining ? `Reenviar em ${remaining}s` : "Reenviar e-mail",
    verify: "Confirmar e-mail e continuar", register: "Criar conta",
  };

  return (
    <main className="auth-page">
      <div className="auth-theme-toggle">
        <ThemeToggle />
      </div>
      <aside
        className="auth-art"
        aria-label="Nala · Inteligência em controle financeiro"
      >
        <img
          className="auth-art-image"
          src="/images/auth-growth.jpg"
          alt=""
          width="1122"
          height="1402"
          fetchPriority="high"
        />
        <img
          className="auth-art-image auth-art-card"
          src="/images/auth-growth-card.png"
          alt=""
          width="1122"
          height="1402"
        />
        <div className="auth-brand-lockup">
          <a className="auth-brand" href="/" aria-label="Nala, início">
            <Logo inverse />
          </a>
          <span className="auth-brand-description">
            Inteligência em
            <br />
            controle financeiro
          </span>
        </div>
      </aside>
      <section className="auth-form-panel" aria-labelledby="auth-heading">
        <div className={`auth-form-wrap${register ? " auth-register" : ""}`}>
          <header className="auth-heading">
            <h1 id="auth-heading">
              {headings[mode][0]}
            </h1>
            <p>
              {headings[mode][1]}
            </p>
          </header>
          <form onSubmit={submit} aria-busy={busy}>
            <fieldset
              key={mode}
              disabled={busy}
              className="auth-fields"
            >
              <legend className="sr-only">
                {headings[mode][0]}
              </legend>
              {register && (
                <Field label="Como podemos te chamar?">
                  <Input
                    name="name"
                    placeholder="Seu nome"
                    autoComplete="given-name"
                    required
                    minLength={2}
                    maxLength={80}
                  />
                </Field>
              )}
              {(mode === "login" || mode === "email" || register) && <Field label={register ? "E-mail confirmado" : "E-mail"}>
                <Input
                  name="email"
                  type="email"
                  placeholder="voce@exemplo.com"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  maxLength={254}
                  value={email}
                  onChange={event => setEmail(event.target.value)}
                  readOnly={register}
                />
              </Field>}
              {(mode === "login" || register) && <PasswordField
                name="password"
                label="Senha"
                autoComplete={register ? "new-password" : "current-password"}
                hint={register ? "Use pelo menos 10 caracteres." : undefined}
                onChange={() => setPasswordError("")}
              />}
              {register && (
                <PasswordField
                  name="confirmPassword"
                  label="Confirmar senha"
                  autoComplete="new-password"
                  error={passwordError}
                  onChange={() => setPasswordError("")}
                />
              )}
            </fieldset>
            {mode === "sent" && <div className="auth-email-status" role="status">
              <MailCheck size={24} aria-hidden="true" />
              <strong>{email}</strong>
              <p>{notice}</p>
            </div>}
            {mode === "login" && notice && <p className="auth-email-status" role="status">{notice}</p>}
            {error && (
              <p className="auth-form-error" role="alert">
                {error}
              </p>
            )}
            {buttons[mode] && <Button className="auth-submit" type="submit" disabled={busy || (mode === "sent" && remaining > 0)}>
              {busy && (
                <LoaderCircle
                  size={18}
                  className="auth-spinner"
                  aria-hidden="true"
                />
              )}
              {busy
                ? "Só um instante…"
                : buttons[mode]}
            </Button>}
          </form>
          {(mode === "sent" || mode === "register" || mode === "expired") && <p className="auth-switch">
            <button type="button" disabled={busy} onClick={() => void restart("email")}>
              {mode === "expired" ? "Solicitar novo link" : "Usar outro e-mail"}
            </button>
          </p>}
          <p className="auth-switch">
            {mode !== "login" ? "Já tem uma conta?" : "Ainda não tem uma conta?"}{" "}
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setError("");
                setPasswordError("");
                if (mode === "login") { setNotice(""); navigate("/cadastro"); }
                else void restart("login");
              }}
            >
              {mode !== "login" ? "Entrar" : "Comece por aqui"}
            </button>
          </p>
          <div className="auth-security">
            <LockKeyhole size={17} aria-hidden="true" />
            <p>
              Seu espaço é pessoal.
              <br className="auth-mobile-break" /> Seus dados ficam na sua
              conta.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
