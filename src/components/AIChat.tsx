import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import {
  ArrowUp,
  Plus,
  MessageSquare,
  History,
  RefreshCw,
  ShieldCheck,
  LogOut,
  X,
  Star,
  ChevronRight,
} from "lucide-react";
import { api } from "../lib/api";
import { useStore } from "../lib/store";
import { useAuth } from "../lib/auth";
import { useConversationNavigation } from "../lib/conversation-navigation";
import {
  financialSuggestions,
  type FinancialSuggestion,
} from "../lib/chat-suggestions";
import { Button, Field, Input, Modal } from "./ui";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { BotStatus, botLabels, type BotState } from "./BotStatus";
import { ConversationActions } from "./ConversationActions";
import { Tooltip } from "./Tooltip";
import { monthLabel } from "../lib/finance";
import { toast } from "sonner";
import { Avatar } from "./Avatar";
import { ChatDraftForm } from "./ChatDraftForm";
import type { ChatDraft, ChatInteraction } from "../lib/chat-actions";

type Conversation = {
  id: string;
  title: string;
  favorite: boolean;
  updatedAt: string;
};
type Turn = {
  id: string;
  requestId: string;
  question: string;
  answer: string | null;
  month: string;
  status: "pending" | "complete" | "failed";
  error: string | null;
  interaction?: ChatInteraction | null;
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
    : "Não foi possível conversar com a Nala. Tente novamente.";

function SuggestionTags({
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
      className="conversation-suggestion-tags"
      aria-label="Sugestões para continuar a conversa"
    >
      {items.map((item) => (
        <li key={item.id}>
          <Tooltip content={item.detail || item.message}>
            <button
              type="button"
              data-tone={item.tone}
              disabled={disabled}
              onClick={() => onSelect(item.message)}
            >
              {item.title}
            </button>
          </Tooltip>
        </li>
      ))}
    </ul>
  );
}

export function AIChat() {
  const { state, month, saving } = useStore();
  const { user } = useAuth();
  const { selected, select } = useConversationNavigation(user?.id || '');
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversation, setConversation] = useState<Detail | null>(null);
  const [status, setStatus] = useState<AIStatus | null>(null);
  const [draft, setDraft] = useState("");
  const [includeDetails, setIncludeDetails] = useState(false);
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [outbox, setOutbox] = useState<Turn | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [editing, setEditing] = useState<Conversation | null>(null);
  const [deleting, setDeleting] = useState<Conversation | null>(null);
  const [title, setTitle] = useState("");
  const [mutationError, setMutationError] = useState("");
  const [mutating, setMutating] = useState(false);
  const [entering, setEntering] = useState(true);
  const [responding, setResponding] = useState(false);
  const [editingDraft, setEditingDraft] = useState<{
    turnId: string;
    draft: ChatDraft;
  } | null>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const inFlight = useRef(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setEntering(false), 1100);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!responding) return;
    const timer = window.setTimeout(() => setResponding(false), 2600);
    return () => clearTimeout(timer);
  }, [responding]);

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
    const refresh = () => { void refreshStatus().catch(e => setError(errorText(e))); };
    window.addEventListener('nala-ai-key-change', refresh);
    return () => window.removeEventListener('nala-ai-key-change', refresh);
  }, [state.ai.model]);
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
  const busy = sending || pending || saving || mutating;
  const latest = turns.at(-1);
  const nextSuggestions = latest?.interaction?.applied
    ? [
        {
          label: "Continuar organizando",
          message:
            "Salvei o registro. Qual é o próximo passo para organizar minhas finanças?",
        },
        {
          label: "Conferir o que mudou",
          message:
            "Acabei de salvar o registro pelo formulário. Confira os dados atuais e me explique o que mudou.",
        },
      ]
    : latest?.interaction?.suggestions;
  const suggestions: FinancialSuggestion[] = nextSuggestions
    ? nextSuggestions.map((s, i) => ({
        id: `${latest?.id}-${i}`,
        title: s.label,
        message: s.message,
        detail: "",
        tone: "neutral",
      }))
    : financialSuggestions(state, month);
  const botState: BotState =
    sending || pending
      ? "thinking"
      : error || turns.at(-1)?.status === "failed" || status?.error
        ? "error"
        : entering
          ? "entering"
          : responding
            ? "responding"
            : "idle";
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
          if (result.turns.at(-1)?.status === "complete") setResponding(true);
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
    select(id);
    setOutbox(null);
    setError("");
    setDraft("");
    setShowHistory(false);
    setResponding(false);
    setEditingDraft(null);
    composer.current?.focus();
  }

  async function changeConversation(
    item: Conversation,
    changes: { title?: string; favorite?: boolean },
  ) {
    setMutating(true);
    setMutationError("");
    try {
      const updated = await api<Conversation>(`/ai/conversations/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify(changes),
      });
      setConversations((list) =>
        list
          .map((value) => (value.id === item.id ? updated : value))
          .sort(
            (a, b) =>
              Number(b.favorite) - Number(a.favorite) ||
              b.updatedAt.localeCompare(a.updatedAt),
          ),
      );
      setConversation((value) =>
        value?.id === item.id ? { ...value, ...updated } : value,
      );
      setEditing(null);
      toast.success(
        changes.title !== undefined
          ? "Conversa renomeada"
          : changes.favorite
            ? "Conversa favoritada"
            : "Conversa removida dos favoritos",
      );
    } catch (e) {
      const message = errorText(e);
      setMutationError(message);
      toast.error(message);
    } finally {
      setMutating(false);
    }
  }

  async function removeConversation() {
    if (!deleting) return;
    setMutating(true);
    setMutationError("");
    try {
      await api(`/ai/conversations/${deleting.id}`, { method: "DELETE" });
      setConversations((list) =>
        list.filter((item) => item.id !== deleting.id),
      );
      if (selected === deleting.id) {
        select('', true);
        setConversation(null);
        setOutbox(null);
        setDraft("");
        setError("");
      }
      setDeleting(null);
      toast.success("Conversa excluída");
    } catch (e) {
      const message = errorText(e);
      setMutationError(message);
      toast.error(message);
    } finally {
      setMutating(false);
    }
  }

  useEffect(() => { setIncludeDetails(false); }, [selected]);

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
    const includeFinancialDetails = includeDetails;
    setIncludeDetails(false);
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
        select(id, true);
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
          includeFinancialDetails,
          month: turn.month,
          conversationId: id,
          requestId,
          ...(editingDraft && editingDraft.turnId === latest?.id
            ? { editingDraft }
            : {}),
        }),
      });
      const saved = await api<Detail>(`/ai/conversations/${id}`);
      setConversation(saved);
      setOutbox(null);
      setResponding(true);
      setEditingDraft(null);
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
    <section className="nala-chat" aria-label="Chat com a Nala">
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
          <Link to="/dashboard" aria-label="Nala — voltar à Visão geral">
            <Logo />
          </Link>
          <Tooltip content="Fechar lista de conversas">
            <button
              className="chat-close-history"
              aria-label="Fechar lista de conversas"
              onClick={() => setShowHistory(false)}
            >
              <X size={18} />
            </button>
          </Tooltip>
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
              <div
                key={item.id}
                className={`conversation-item ${selected === item.id ? "selected" : ""}`}
              >
                <Tooltip content={item.title} side="right">
                  <button
                    disabled={busy}
                    onClick={() => selectConversation(item.id)}
                    className={selected === item.id ? "selected" : ""}
                    aria-current={selected === item.id ? "page" : undefined}
                  >
                    {item.favorite ? (
                      <Star
                        size={15}
                        fill="currentColor"
                        aria-label="Favorita"
                      />
                    ) : (
                      <MessageSquare size={15} />
                    )}
                    <span>{item.title}</span>
                  </button>
                </Tooltip>
                <ConversationActions
                  title={item.title}
                  favorite={item.favorite}
                  disabled={busy}
                  onFavorite={() =>
                    void changeConversation(item, { favorite: !item.favorite })
                  }
                  onRename={() => {
                    setEditing(item);
                    setTitle(item.title);
                    setMutationError("");
                  }}
                  onDelete={() => {
                    setDeleting(item);
                    setMutationError("");
                  }}
                />
              </div>
            ))}
          </nav>
        </div>
        <div className="chat-sidebar-profile">
          <Tooltip content="Seu perfil" side="right">
            <Link
              to="/configuracoes"
              className="sidebar-profile-link"
              aria-label="Configurações do perfil"
            >
              <Avatar profile={state.profile} />
              <span className="sidebar-profile-copy">
                <strong>{state.profile.name}</strong>
                <small>Conta pessoal</small>
              </span>
            </Link>
          </Tooltip>
          <Tooltip content="Voltar às finanças" side="right">
            <Link
              to="/dashboard"
              className="chat-return-finances"
              aria-label="Voltar às finanças"
            >
              <LogOut size={19} aria-hidden="true" />
            </Link>
          </Tooltip>
        </div>
      </aside>
      <div className="conversation-main">
        <header className="conversation-header">
          <div className="conversation-identity">
            <Tooltip content="Abrir histórico de conversas">
              <button
                className="history-toggle"
                aria-label="Abrir histórico de conversas"
                aria-controls="conversation-sidebar"
                aria-expanded={showHistory}
                onClick={() => setShowHistory(!showHistory)}
              >
                <History size={20} />
              </button>
            </Tooltip>
            <div className="chat-heading-copy">
              <nav aria-label="Breadcrumb">
                <ol className="breadcrumb-list">
                  <li>
                    <Link to="/dashboard">Visão geral</Link>
                  </li>
                  <li aria-hidden="true">
                    <ChevronRight size={12} />
                  </li>
                  <li>
                    {selected ? (
                      <Link
                        to="/orientacao-financeira"
                        onClick={(e) => {
                          e.preventDefault();
                          selectConversation("");
                        }}
                        aria-disabled={busy}
                      >
                        Nala.AI
                      </Link>
                    ) : (
                      <span aria-current="page">Nala.AI</span>
                    )}
                  </li>
                </ol>
              </nav>
              <h1 title={conversation?.title || "Nova conversa"}>
                {conversation?.title || "Nova conversa"}
              </h1>
            </div>
          </div>
          <div className="chat-header-actions">
            <span
              className="bot-feedback"
              role="status"
              aria-live="polite"
              aria-label={botLabels[botState]}
            >
              <BotStatus state={botState} size={30} />
              <span>{botLabels[botState]}</span>
            </span>
            <ThemeToggle />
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
                <BotStatus state={botState} size={40} />
              </span>
              <h2>Como posso ajudar, {state.profile.name.split(" ")[0]}?</h2>
              <p>
                Vamos organizar suas finanças juntos. Me conte o que você quer
                registrar ou entender.
              </p>
              <div className="welcome-suggestions">
                <SuggestionTags
                  items={suggestions}
                  disabled={busy || !status?.configured}
                  onSelect={(text) => { setDraft(text); composer.current?.focus(); }}
                />
              </div>
            </div>
          )}
          {turns.map((turn, index) => (
            <div key={turn.requestId} className="conversation-turn">
              <div className="message-row from-user">
                <div className="message-content">
                  <span className="sr-only">Você:</span>
                  <p>{turn.question}</p>
                </div>
              </div>
              <div className="message-row from-nala">
                <span className="nala-avatar">
                  <BotStatus
                    state={
                      turn.status === "pending"
                        ? "thinking"
                        : turn.status === "failed"
                          ? "error"
                          : index === turns.length - 1 && responding
                            ? "responding"
                            : "idle"
                    }
                    size={21}
                    className={
                      turn.status === "complete" && !responding
                        ? "bot-static"
                        : ""
                    }
                  />
                </span>
                <div className="message-content">
                  <span className="sr-only">Nala:</span>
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
                  {turn.status === "complete" && turn.interaction?.draft && (
                    <ChatDraftForm
                      key={turn.id}
                      conversationId={selected}
                      turnId={turn.id}
                      interaction={{
                        ...turn.interaction,
                        draft: turn.interaction.draft,
                      }}
                      active={index === turns.length - 1}
                      disabled={busy}
                      onChange={(value) =>
                        setEditingDraft({ turnId: turn.id, draft: value })
                      }
                      onSaved={(interaction) => {
                        setConversation(
                          (value) =>
                            value && {
                              ...value,
                              turns: value.turns.map((t) =>
                                t.id === turn.id ? { ...t, interaction } : t,
                              ),
                            },
                        );
                        setEditingDraft(null);
                      }}
                    />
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
          {turns.length > 0 && !loading && !pending && (
            <div className="conversation-next-steps">
              <SuggestionTags
                items={suggestions}
                disabled={busy || loading || !status?.configured}
                onSelect={(text) => { setDraft(text); composer.current?.focus(); }}
              />
            </div>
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
              Configure um provedor de IA nas configurações locais ou no servidor para começar. A Nala não
              usará respostas demonstrativas.
            </p>
          )}
          <form
            className="conversation-composer"
            onSubmit={(e: FormEvent) => {
              e.preventDefault();
              void send();
            }}
          >
            <label className="chat-sharing-choice">
              <input type="checkbox" checked={includeDetails} disabled={busy || sending}
                onChange={(event) => setIncludeDetails(event.target.checked)} />
              Incluir metas, recorrências e até 60 lançamentos nesta mensagem
            </label>
            <textarea
              ref={composer}
              aria-label="Mensagem para a Nala"
              placeholder="Escreva sua mensagem…"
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
            <p>{status?.provider || 'O provedor selecionado'} recebe sua mensagem, histórico recente, instruções pessoais e totais financeiros.</p>
            <details className="chat-info">
              <summary>
                <ShieldCheck size={13} />
                Sobre este chat
              </summary>
              <div className="chat-info-content">
                <p>
                  O contexto inclui até 20 trocas anteriores e os rascunhos da conversa.
                  Ao marcar a opção acima, a próxima mensagem também inclui descrições, datas,
                  valores e categorias de lançamentos, metas e recorrências.
                </p>
                <p>
                  Período de referência: <strong>{monthLabel(month)}</strong>.{" "}
                  <Link to="/dashboard">Alterar na Visão geral</Link>
                </p>
              </div>
            </details>
          </div>
        </div>
      </div>
      {editing && (
        <Modal
          open
          onClose={() => !mutating && setEditing(null)}
          title="Renomear conversa"
          description="Escolha um nome para encontrar esta conversa depois."
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (title.trim())
                void changeConversation(editing, { title: title.trim() });
            }}
          >
            <Field label="Nome da conversa">
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                maxLength={100}
                autoFocus
                disabled={mutating}
              />
            </Field>
            {mutationError && (
              <p className="field-error" role="alert">
                {mutationError}
              </p>
            )}
            <div className="modal-actions">
              <Button
                type="button"
                variant="ghost"
                disabled={mutating}
                onClick={() => setEditing(null)}
              >
                Cancelar
              </Button>
              <Button disabled={mutating || !title.trim()}>
                {mutating ? "Salvando…" : "Salvar nome"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
      {deleting && (
        <Modal
          open
          onClose={() => !mutating && setDeleting(null)}
          title="Excluir conversa?"
          description={`“${deleting.title}” e suas mensagens serão excluídas. Esta ação não pode ser desfeita.`}
        >
          {mutationError && (
            <p className="field-error" role="alert">
              {mutationError}
            </p>
          )}
          <div className="modal-actions">
            <Button
              variant="ghost"
              disabled={mutating}
              onClick={() => setDeleting(null)}
            >
              Cancelar
            </Button>
            <Button
              variant="danger"
              disabled={mutating}
              onClick={() => void removeConversation()}
            >
              {mutating ? "Excluindo…" : "Excluir conversa"}
            </Button>
          </div>
        </Modal>
      )}
    </section>
  );
}
