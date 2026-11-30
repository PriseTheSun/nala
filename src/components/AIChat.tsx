import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import {
  ArrowUp,
  Sparkles,
  Plus,
  MessageSquare,
  History,
  RefreshCw,
  ShieldCheck,
  ArrowLeft,
  X,
} from "lucide-react";
import { api } from "../lib/api";
import { useStore } from "../lib/store";
import {
  financialSuggestions,
  type FinancialSuggestion,
} from "../lib/chat-suggestions";
import { Button } from "./ui";

type Conversation = { id: string; title: string; updatedAt: string };
type Turn = {
  id: string;
  requestId: string;
  question: string;
  answer: string | null;
  month: string;
  status: "pending" | "complete" | "failed";
  error: string | null;
};
type Detail = Conversation & { turns: Turn[] };
export type AIStatus = {
  configured: boolean;
  connected: boolean;
  provider: string;
  model: string | null;
  error: string | null;
};
const errorText = (error: unknown) =>
  error instanceof Error
    ? error.message
    : "Não foi possível conversar com a Financefy. Tente novamente.";

function SuggestionBullets({
  items,
  disabled,
  onSelect,
}: {
  items: FinancialSuggestion[];
  disabled: boolean;
  onSelect: (message: string) => void;
}) {
  return (
    <ul
      className="financial-bullets"
      aria-label="Sugestões para sua situação financeira"
    >
      {items.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onSelect(item.message)}
          >
            <span
              className={`financial-bullet-dot ${item.tone}`}
              aria-hidden="true"
            />
            <span className="financial-bullet-text">
              <strong>{item.title}</strong>
              <small>{item.detail}</small>
            </span>
            <ArrowUp size={15} aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
}

export function AIChat() {
  const { state, month, setMonth } = useStore();
  const suggestions = financialSuggestions(state, month);
  const [params, setParams] = useSearchParams();
  const selected = params.get("conversa") || "";
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversation, setConversation] = useState<Detail | null>(null);
  const [status, setStatus] = useState<AIStatus | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [outbox, setOutbox] = useState<Turn | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const scroll = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const inFlight = useRef(false);

  useEffect(() => {
    if (composer.current) {
      composer.current.style.height = "auto";
      composer.current.style.height = `${Math.min(composer.current.scrollHeight, 160)}px`;
    }
  }, [draft]);

  async function refreshStatus() {
    const result = await api<AIStatus>("/ai/status");
    setStatus(result);
  }
  async function refreshList() {
    setConversations(await api<Conversation[]>("/ai/conversations"));
  }
  useEffect(() => {
    Promise.all([refreshStatus(), refreshList()]).catch((e) =>
      setError(errorText(e)),
    );
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    setConversation(null);
    if (!selected) {
      setLoading(false);
      return;
    }
    setLoading(true);
    api<Detail>(`/ai/conversations/${selected}`, { signal: controller.signal })
      .then(setConversation)
      .catch((e) => {
        if (!controller.signal.aborted) setError(errorText(e));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [selected]);

  const savedTurns = conversation?.id === selected ? conversation.turns : [];
  const turns =
    outbox && !savedTurns.some((t) => t.requestId === outbox.requestId)
      ? [...savedTurns, outbox]
      : savedTurns;
  const pending = turns.some((t) => t.status === "pending");
  const busy = sending || pending;
  // A request continues on the server when the page is reloaded or revisited.
  useEffect(() => {
    if (!pending || sending || !selected) return;
    const controller = new AbortController();
    const timer = window.setInterval(() => {
      api<Detail>(`/ai/conversations/${selected}`, {
        signal: controller.signal,
      })
        .then((result) => {
          setConversation(result);
          setOutbox(null);
        })
        .catch((e) => {
          if (!controller.signal.aborted) setError(errorText(e));
        });
    }, 2500);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [pending, sending, selected]);
  useEffect(() => {
    if (scroll.current && turns.length)
      scroll.current.scrollTop = scroll.current.scrollHeight;
  }, [selected, turns.length, pending, sending, error]);

  function selectConversation(id: string) {
    if (busy) return;
    setParams(id ? { conversa: id } : {});
    setOutbox(null);
    setError("");
    setDraft("");
    setShowHistory(false);
    composer.current?.focus();
  }

  async function send(text = draft, retry?: Turn) {
    if (
      !text.trim() ||
      inFlight.current ||
      loading ||
      busy ||
      !status?.configured
    )
      return;
    inFlight.current = true;
    setSending(true);
    setError("");
    let id = selected;
    const requestId = retry?.requestId || crypto.randomUUID();
    const turn: Turn = {
      id: requestId,
      requestId,
      question: text.trim(),
      month: retry?.month || month,
      answer: null,
      error: null,
      status: "pending",
    };
    try {
      if (!id) {
        const created = await api<Conversation>("/ai/conversations", {
          method: "POST",
        });
        id = created.id;
        setConversations((list) => [created, ...list]);
        setParams({ conversa: id });
      }
      setDraft("");
      setOutbox(turn);
      if (retry)
        setConversation(
          (value) =>
            value && {
              ...value,
              turns: value.turns.map((t) =>
                t.requestId === requestId ? turn : t,
              ),
            },
        );
      await api("/ai/chat", {
        method: "POST",
        signal: AbortSignal.timeout(65000),
        body: JSON.stringify({
          message: turn.question,
          month: turn.month,
          conversationId: id,
          requestId,
        }),
      });
      const saved = await api<Detail>(`/ai/conversations/${id}`);
      setConversation(saved);
      setOutbox(null);
    } catch (e) {
      const message =
        e instanceof DOMException && e.name === "TimeoutError"
          ? "A resposta está demorando. Consulte esta conversa novamente em instantes."
          : errorText(e);
      if (id) {
        const saved = await api<Detail>(`/ai/conversations/${id}`).catch(
          () => null,
        );
        if (saved) setConversation(saved);
        if (saved?.turns.some((t) => t.requestId === requestId))
          setOutbox(null);
        else setOutbox({ ...turn, status: "failed", error: message });
      } else {
        setDraft(text);
      }
      setError(message);
    } finally {
      await Promise.allSettled([refreshList(), refreshStatus()]);
      inFlight.current = false;
      setSending(false);
      composer.current?.focus();
    }
  }

  return (
    <section className="financefy-chat" aria-label="Chat com a Financefy">
      {showHistory && (
        <button
          className="chat-history-backdrop"
          aria-label="Fechar histórico"
          onClick={() => setShowHistory(false)}
        />
      )}
      <aside
        id="conversation-sidebar"
        className={`conversation-sidebar ${showHistory ? "expanded" : ""}`}
      >
        <div className="chat-sidebar-heading">
          <Link
            to="/dashboard"
            className="chat-brand"
            aria-label="Financefy — voltar às finanças"
          >
            <img src="/financefy.svg" alt="" />
            Financefy
          </Link>
          <button
            className="chat-close-history"
            aria-label="Fechar lista de conversas"
            onClick={() => setShowHistory(false)}
          >
            <X size={18} />
          </button>
        </div>
        <Button
          variant="outline"
          disabled={busy}
          onClick={() => selectConversation("")}
        >
          <Plus size={16} />
          Nova conversa
        </Button>
        <div className="conversation-history">
          <span className="conversation-label">SUAS CONVERSAS</span>
          {conversations.length === 0 && (
            <p>Suas conversas ficam salvas aqui.</p>
          )}
          <nav aria-label="Histórico de conversas">
            {conversations.map((item) => (
              <button
                key={item.id}
                disabled={busy}
                onClick={() => selectConversation(item.id)}
                className={selected === item.id ? "selected" : ""}
                aria-current={selected === item.id ? "page" : undefined}
                title={item.title}
              >
                <MessageSquare size={15} />
                <span>{item.title}</span>
              </button>
            ))}
          </nav>
        </div>
        <Link to="/dashboard" className="chat-back-link">
          <ArrowLeft size={16} />
          Voltar às finanças
        </Link>
      </aside>
      <div className="conversation-main">
        <header className="conversation-header">
          <div className="conversation-identity">
            <button
              className="history-toggle"
              aria-label="Abrir histórico de conversas"
              aria-controls="conversation-sidebar"
              aria-expanded={showHistory}
              onClick={() => setShowHistory(!showHistory)}
            >
              <History size={20} />
            </button>
            <div>
              <h1>Financefy</h1>
            </div>
          </div>
          <div className="chat-header-actions">
            <span className="chat-connection" role="status">
              <span
                className={`connection-dot ${status?.connected ? "online" : ""}`}
              />
              {!status
                ? "Verificando conexão"
                : status.connected
                  ? "Online"
                  : status.error
                    ? "Conexão indisponível"
                    : status.configured
                      ? "Pronta para conversar"
                      : "IA não configurada"}
            </span>
            <Button
              className="chat-mobile-new"
              variant="ghost"
              disabled={busy}
              aria-label="Nova conversa"
              onClick={() => selectConversation("")}
            >
              <Plus size={20} />
            </Button>
          </div>
        </header>
        <div
          className="conversation-scroll"
          ref={scroll}
          role="log"
          aria-label="Mensagens da conversa"
          aria-live="polite"
          aria-relevant="additions text"
        >
          {loading && (
            <p className="conversation-loading" role="status">
              Carregando conversa…
            </p>
          )}
          {!loading && turns.length === 0 && (
            <div className="conversation-welcome">
              <span className="welcome-orbit">
                <Sparkles size={34} strokeWidth={1.5} />
              </span>
              <h2>Como posso ajudar, {state.profile.name.split(" ")[0]}?</h2>
              <p>Uma conversa de cada vez, no seu ritmo.</p>
              <div className="welcome-suggestions">
                <span className="suggestions-label">
                  ALGUNS PONTOS PARA CONVERSAR
                </span>
                <SuggestionBullets
                  items={suggestions}
                  disabled={busy || !status?.configured}
                  onSelect={(text) => void send(text)}
                />
              </div>
            </div>
          )}
          {turns.map((turn, index) => (
            <div key={turn.requestId} className="conversation-turn">
              <div className="message-row from-user">
                <div className="message-content">
                  <span className="message-author">Você</span>
                  <p>{turn.question}</p>
                </div>
              </div>
              <div className="message-row from-financefy">
                <span className="financefy-avatar">
                  <Sparkles size={17} />
                </span>
                <div className="message-content">
                  <span className="message-author">Financefy</span>
                  {turn.status === "complete" && (
                    <div className="message-markdown">
                      <ReactMarkdown
                        skipHtml
                        components={{
                          img: () => null,
                          a: ({ children }) => <span>{children}</span>,
                        }}
                      >
                        {turn.answer}
                      </ReactMarkdown>
                    </div>
                  )}
                  {turn.status === "pending" && (
                    <p className="typing-status" role="status">
                      <span />
                      <span />
                      <span />
                      Pensando na sua mensagem…
                    </p>
                  )}
                  {turn.status === "failed" && (
                    <div className="message-failed">
                      <p>{turn.error || "A resposta não foi concluída."}</p>
                      {index === turns.length - 1 && (
                        <Button
                          variant="outline"
                          disabled={busy}
                          onClick={() => void send(turn.question, turn)}
                        >
                          <RefreshCw size={14} />
                          Tentar novamente
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="conversation-bottom">
          {turns.length > 0 && (
            <details className="followup-suggestions">
              <summary>Sugestões para o seu momento</summary>
              <SuggestionBullets
                items={suggestions}
                disabled={busy || loading || !status?.configured}
                onSelect={(text) => void send(text)}
              />
            </details>
          )}
          {error &&
            !turns.some((t) => t.status === "failed" && t.error === error) && (
              <div className="conversation-error" role="alert">
                {error}
                <Button
                  variant="ghost"
                  disabled={busy}
                  onClick={() => {
                    setError("");
                    void Promise.all([refreshStatus(), refreshList()]).catch(
                      (e) => setError(errorText(e)),
                    );
                  }}
                >
                  <RefreshCw size={14} />
                  Verificar
                </Button>
              </div>
            )}
          {status && !status.configured && (
            <p className="conversation-error" role="alert">
              Configure a chave da OpenAI no servidor para começar. A Financefy
              não usará respostas demonstrativas.
            </p>
          )}
          <form
            className="conversation-composer"
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              void send();
            }}
          >
            <textarea
              ref={composer}
              aria-label="Mensagem para a Financefy"
              placeholder="Escreva sua mensagem para a Financefy…"
              rows={2}
              value={draft}
              maxLength={2000}
              disabled={loading}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  void send();
                }
              }}
            />
            <div className="composer-footer">
              <span>Enter para enviar · Shift + Enter para nova linha</span>
              <Button
                aria-label="Enviar mensagem"
                disabled={
                  busy || loading || !draft.trim() || !status?.configured
                }
              >
                <ArrowUp size={19} />
              </Button>
            </div>
          </form>
          <div className="chat-footnote">
            <p>A Financefy pode cometer erros. Confira as informações.</p>
            <details className="chat-info">
              <summary>
                <ShieldCheck size={13} />
                Sobre este chat
              </summary>
              <div className="chat-info-content">
                <p>
                  As mensagens e um resumo financeiro são enviados à OpenAI para
                  responder. Seu histórico fica salvo na sua conta; a Financefy
                  considera as últimas 20 trocas.
                </p>
                <label>
                  Período dos dados financeiros
                  <input
                    type="month"
                    aria-label="Período dos dados financeiros"
                    value={month}
                    onChange={(e) => e.target.value && setMonth(e.target.value)}
                  />
                </label>
              </div>
            </details>
          </div>
        </div>
      </div>
    </section>
  );
}
