import { useEffect, useState, type FormEvent } from "react";
import { api } from "../lib/api";
import { Badge, Button, Field, Input } from "./ui";
import { clearLocalAIKey, localAIKeyStatus, setLocalAIKey } from "../lib/local-ai-key";

type Status = { enabled: boolean; configured: boolean; expiresAt: string | null };
export function LocalAIKeySettings() {
  const [status, setStatus] = useState<Status | null>(null);
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    void api<{ enabled: boolean }>("/ai/local-key").then(value => setStatus({ ...value, ...localAIKeyStatus() })).catch(() => {});
    const refresh = () => setStatus(previous => previous ? { ...previous, ...localAIKeyStatus() } : previous);
    window.addEventListener("nala-ai-key-change", refresh);
    return () => window.removeEventListener("nala-ai-key-change", refresh);
  }, []);
  async function save(event?: FormEvent) {
    event?.preventDefault(); setBusy(true); setError("");
    try {
      if (event) setLocalAIKey(key); else clearLocalAIKey();
      setKey("");
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível configurar a chave."); }
    finally { setBusy(false); }
  }
  if (!status?.enabled) return null;
  return <section className="local-ai-settings" aria-label="IA no ambiente local">
    <div className="panel-heading"><h3>Chave de IA para desenvolvimento</h3><Badge tone={status.configured ? "green" : "neutral"}>{status.configured ? "Chave local ativa" : "Ambiente local"}</Badge></div>
    <p>A chave fica somente na memória desta aba, por até 45 minutos. Recarregar, fechar a aba ou sair da conta a remove. Durante uma consulta de IA, ela passa pela API local para autenticar na OpenAI, sem ser salva no servidor. O uso segue a cobrança da sua conta OpenAI.</p>
    <form onSubmit={save}>
      <Field label="Token de API da OpenAI"><Input type="password" autoComplete="off" spellCheck={false} required maxLength={253} value={key} onChange={e => setKey(e.target.value)} placeholder={status.configured ? "Cole outra chave para substituir" : "Cole sua chave de API"} /></Field>
      <div className="instruction-actions"><Button disabled={busy || !key.trim()}>{busy ? "Salvando…" : "Usar nesta sessão"}</Button>{status.configured && <Button type="button" variant="outline" disabled={busy} onClick={() => void save()}>Remover chave local</Button>}</div>
      {status.expiresAt && <small>Ativa até {new Date(status.expiresAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}, ou até o encerramento da sessão. Ao remover, volta a valer a configuração do servidor.</small>}
      {error && <p className="field-error" role="alert">{error}</p>}
    </form>
  </section>;
}
