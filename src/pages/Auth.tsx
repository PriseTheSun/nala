import { useState, type FormEvent } from "react";
import { Eye, EyeOff, LoaderCircle, LockKeyhole } from "lucide-react";
import { Button, Field, Input } from "../components/ui";
import { api } from "../lib/api";
import { useAuth, type User } from "../lib/auth";
import "./Auth.css";
import { Logo } from "../components/Logo";
import { ThemeToggle } from "../components/ThemeToggle";
import { Tooltip } from "../components/Tooltip";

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
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const { setUser } = useAuth();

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
      setUser(
        await api<User>(register ? "/auth/register" : "/auth/login", {
          method: "POST",
          body: JSON.stringify({
            name: form.get("name"),
            ...(register ? { invite: String(form.get("invite")).trim() } : {}),
            email: form.get("email"),
            password: form.get("password"),
          }),
        }),
      );
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Não foi possível continuar. Tente novamente.",
      );
    } finally {
      setBusy(false);
    }
  }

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
              {register ? "Crie sua conta na Nala." : "Que bom ter você aqui."}
            </h1>
            <p>
              {register
                ? "Organize seu presente. Dê espaço aos seus planos."
                : "Entre na sua conta e dê o próximo passo para uma vida financeira mais leve."}
            </p>
          </header>
          <form onSubmit={submit} aria-busy={busy}>
            <fieldset
              key={register ? "register" : "login"}
              disabled={busy}
              className="auth-fields"
            >
              <legend className="sr-only">
                {register ? "Criar conta" : "Entrar na conta"}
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
              {register && (
                <Field label="Convite de cadastro" hint="Use o convite que o administrador gerou para seu e-mail.">
                  <Input name="invite" required autoComplete="off" spellCheck={false} maxLength={64} />
                </Field>
              )}
              <Field label="E-mail">
                <Input
                  name="email"
                  type="email"
                  placeholder="voce@exemplo.com"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  maxLength={254}
                />
              </Field>
              <PasswordField
                name="password"
                label="Senha"
                autoComplete={register ? "new-password" : "current-password"}
                hint={register ? "Use pelo menos 10 caracteres." : undefined}
                onChange={() => setPasswordError("")}
              />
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
            {error && (
              <p className="auth-form-error" role="alert">
                {error}
              </p>
            )}
            <Button className="auth-submit" type="submit" disabled={busy}>
              {busy && (
                <LoaderCircle
                  size={18}
                  className="auth-spinner"
                  aria-hidden="true"
                />
              )}
              {busy
                ? "Só um instante…"
                : register
                  ? "Criar conta"
                  : "Entrar na Nala"}
            </Button>
          </form>
          <p className="auth-switch">
            {register ? "Já tem uma conta?" : "Ainda não tem uma conta?"}{" "}
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setRegister(!register);
                setError("");
                setPasswordError("");
              }}
            >
              {register ? "Entrar" : "Comece por aqui"}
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
