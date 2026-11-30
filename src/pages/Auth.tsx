import { useState, type FormEvent } from "react";
import { Check, Eye, EyeOff, Leaf, LockKeyhole, Sparkles } from "lucide-react";
import { Button, Field, Input } from "../components/ui";
import { api } from "../lib/api";
import { useAuth, type User } from "../lib/auth";
export function AuthPage() {
  const [register, setRegister] = useState(false);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { setUser } = useAuth();
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(e.currentTarget);
    try {
      setUser(
        await api<User>(register ? "/auth/register" : "/auth/login", {
          method: "POST",
          body: JSON.stringify({
            name: form.get("name"),
            email: form.get("email"),
            password: form.get("password"),
          }),
        }),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível entrar.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-page">
      <section className="auth-story">
        <a className="brand" href="/">
          <img src="/financefy.svg" alt="" />
          Financefy
        </a>
        <div className="auth-story-content">
          <span className="eyebrow">
            <Leaf size={16} /> MAIS LEVEZA, MAIS POSSIBILIDADES
          </span>
          <h1>
            Uma vida financeira
            <br />
            com mais <em>equilíbrio.</em>
          </h1>
          <p>
            Entenda seu presente. Planeje seus próximos passos.
            <br />A Financefy cuida da organização com você.
          </p>
          <div className="auth-preview">
            <div className="flex-between">
              <span>Seu próximo capítulo</span>
              <Sparkles size={20} />
            </div>
            <h3>Planos que saem do papel.</h3>
            <div className="preview-bars">
              {[32, 48, 42, 67, 61, 82, 94].map((h, i) => (
                <div key={i} style={{ height: `${h}%` }} />
              ))}
            </div>
            <div className="flex-between">
              <span>Um passo de cada vez</span>
              <span>Mais perto de você</span>
            </div>
          </div>
          <div className="auth-benefits">
            <span>
              <Check size={16} /> Tudo em um só lugar
            </span>
            <span>
              <Check size={16} /> No seu ritmo
            </span>
          </div>
        </div>
        <small>Financefy · Controle de Finanças Pessoal</small>
      </section>
      <section className="auth-form-panel">
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand brand">
            <img src="/financefy.svg" alt="" />
            Financefy
          </div>
          <span className="eyebrow">SEU ESPAÇO FINANCEIRO</span>
          <h2>{register ? "Um novo começo." : "Que bom ter você aqui."}</h2>
          <p>
            {register
              ? "Crie sua conta e comece a organizar seus planos."
              : "Entre na sua conta para continuar sua jornada."}
          </p>
          <form onSubmit={submit}>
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
            <Field label="E-mail">
              <Input
                name="email"
                type="email"
                placeholder="voce@exemplo.com"
                autoComplete="email"
                required
                maxLength={254}
              />
            </Field>
            <Field
              label="Senha"
              hint={register ? "Use pelo menos 10 caracteres." : undefined}
            >
              <div className="password-input">
                <Input
                  name="password"
                  type={show ? "text" : "password"}
                  placeholder="Sua senha"
                  autoComplete={register ? "new-password" : "current-password"}
                  required
                  minLength={10}
                  maxLength={128}
                />
                <button
                  type="button"
                  onClick={() => setShow(!show)}
                  aria-label={show ? "Ocultar senha" : "Mostrar senha"}
                >
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </Field>
            {register && (
              <p className="muted">
                Sua conta começa vazia, pronta para seus próprios registros.
              </p>
            )}
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <Button className="full-width" disabled={busy}>
              {busy
                ? "Só um instante…"
                : register
                  ? "Criar minha conta"
                  : "Entrar na Financefy"}
            </Button>
          </form>
          <p className="auth-switch">
            {register ? "Já tem uma conta?" : "Ainda não tem uma conta?"}{" "}
            <button
              onClick={() => {
                setRegister(!register);
                setError("");
              }}
            >
              {register ? "Entrar" : "Comece por aqui"}
            </button>
          </p>
          <div className="auth-security">
            <LockKeyhole size={16} />
            <span>Seu espaço é pessoal. Seus dados ficam na sua conta.</span>
          </div>
        </div>
        <small>Feito para cuidar do que importa para você.</small>
      </section>
    </div>
  );
}
