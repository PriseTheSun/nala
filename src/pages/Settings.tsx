import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Bell,
  Check,
  Download,
  Upload,
  ShieldCheck,
  LockKeyhole,
  Sparkles,
  History,
  Save,
  RotateCcw,
  Settings2,
  FileText,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useStore } from "../lib/store";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { parseBackup } from "../lib/model";
import { exportFile, notifications, today } from "../lib/finance";
import {
  Badge,
  Button,
  Empty,
  Field,
  Input,
  Modal,
  PageHeading,
  Panel,
} from "../components/ui";
export function Notifications() {
  const { state, month, update, saving } = useStore(),
    items = notifications(state, month);
  return (
    <>
      <PageHeading
        title="Notificações"
        description="O que merece sua atenção, no momento certo."
        action={
          <Button
            variant="outline"
            disabled={saving || !items.length}
            onClick={() =>
              update(
                "Notificações lidas",
                "Todas as notificações do período marcadas como lidas.",
                (s) => ({
                  ...s,
                  readNotifications: [
                    ...new Set([
                      ...s.readNotifications,
                      ...items.map((i) => i.id),
                    ]),
                  ],
                }),
              )
            }
          >
            <Check size={17} />
            Marcar todas como lidas
          </Button>
        }
      />
      <Panel>
        {items.map((n) => (
          <div
            className={`notification-row ${state.readNotifications.includes(n.id) ? "read" : ""}`}
            key={n.id}
          >
            <span className="transaction-icon">
              <Bell size={20} />
            </span>
            <div>
              <h3>{n.title}</h3>
              <p>{n.detail}</p>
              <Link to={n.route} className="text-link">
                Ver detalhes
              </Link>
            </div>
            <Button
              variant="ghost"
              disabled={saving || state.readNotifications.includes(n.id)}
              onClick={() =>
                update("Notificação lida", n.title, (s) => ({
                  ...s,
                  readNotifications: [
                    ...new Set([...s.readNotifications, n.id]),
                  ],
                }))
              }
            >
              {state.readNotifications.includes(n.id)
                ? "Lida"
                : "Marcar como lida"}
            </Button>
          </div>
        ))}
        {!items.length && (
          <Empty
            title="Tudo tranquilo por aqui"
            description={
              state.profile.notifications
                ? "Nenhum alerta para este período."
                : "As notificações estão desativadas nas configurações."
            }
          />
        )}
      </Panel>
    </>
  );
}
const rules = [
  [
    "Dados financeiros verificáveis",
    "Os cálculos são feitos pelo motor financeiro. A IA recebe os resultados estruturados.",
  ],
  [
    "Sem movimentações autônomas",
    "O assistente não possui ferramentas para enviar pagamentos ou alterar lançamentos.",
  ],
  [
    "Sem promessas de rentabilidade",
    "As orientações não devem garantir retorno ou recomendar produtos financeiros específicos.",
  ],
  [
    "Separação entre usuários",
    "Toda leitura e gravação no banco usa a identidade da sessão autenticada.",
  ],
  [
    "Segredos no servidor",
    "A chave do provedor nunca é enviada ao navegador nem incluída nos backups financeiros.",
  ],
  [
    "Instruções com prioridade",
    "Regras do sistema precedem prompts personalizados e mensagens. Limites de entrada e saída são aplicados na API.",
  ],
];
export function AIManager() {
  const { state, update, saving, toast, month } = useStore();
  const [selected, setSelected] = useState(state.prompts[0]?.id || ""),
    [tab, setTab] = useState("prompts"),
    [draft, setDraft] = useState(""),
    [history, setHistory] = useState(false);
  const [provider, setProvider] = useState<{
      configured: boolean;
      connected: boolean;
      error: string | null;
      provider: string;
      model: string | null;
    }>(),
    [test, setTest] = useState(""),
    [testing, setTesting] = useState(false);
  const prompt = state.prompts.find((p) => p.id === selected),
    latest = prompt?.versions.at(-1);
  useEffect(() => {
    api<typeof provider>("/ai/status")
      .then(setProvider)
      .catch(() => {});
  }, []);
  useEffect(() => {
    setDraft(latest?.content || "");
    setTest("");
  }, [selected, latest?.content]);
  async function save(content = draft) {
    if (!prompt || content.trim().length < 10)
      return toast("O prompt precisa ter ao menos 10 caracteres.");
    await update("Nova versão de prompt salva", prompt.name, (s) => ({
      ...s,
      prompts: s.prompts.map((p) =>
        p.id === prompt.id
          ? {
              ...p,
              versions: [
                ...p.versions,
                {
                  version: (p.versions.at(-1)?.version || 0) + 1,
                  content: content.trim(),
                  createdAt: new Date().toISOString(),
                },
              ],
            }
          : p,
      ),
    }));
  }
  async function tryPrompt() {
    setTesting(true);
    try {
      const result = await api<{ answer: string }>("/ai/chat", {
        method: "POST",
        body: JSON.stringify({
          message:
            "Apresente um diagnóstico breve do mês com três próximos passos.",
          month,
          promptId: prompt?.id,
        }),
      });
      setTest(result.answer);
      setProvider(await api<typeof provider>("/ai/status"));
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setTesting(false);
    }
  }
  return (
    <>
      <PageHeading
        title="Gerenciador de IA"
        description="Uma inteligência alinhada ao seu jeito de planejar."
      />
      <div className="provider-banner">
        <span className="sparkle-box">
          <Sparkles size={24} />
        </span>
        <div>
          <h3>
            {provider?.configured
              ? "OpenAI no servidor"
              : "Configure a inteligência Financefy"}
          </h3>
          <p>
            {provider?.error ||
              (provider?.configured
                ? `Modelo configurado: ${provider.model}`
                : "Configure a chave no servidor para usar o chat. Não há respostas demonstrativas.")}
          </p>
        </div>
        <Badge tone={provider?.connected ? "green" : "neutral"}>
          {provider?.connected
            ? "Conexão verificada"
            : provider?.configured
              ? "Chave configurada"
              : "Não configurado"}
        </Badge>
      </div>
      <div className="tabs">
        <button
          className={tab === "prompts" ? "active" : ""}
          onClick={() => setTab("prompts")}
        >
          <FileText size={16} />
          Biblioteca de prompts
        </button>
        <button
          className={tab === "guardrails" ? "active" : ""}
          onClick={() => setTab("guardrails")}
        >
          <ShieldCheck size={16} />
          Guardrails de segurança
        </button>
      </div>
      {tab === "guardrails" ? (
        <Panel
          title="Proteções do sistema"
          description="Estas regras não podem ser alteradas pelos prompts personalizados."
        >
          {rules.map(([title, detail]) => (
            <div className="guardrail-row" key={title}>
              <span className="guardrail-icon">
                <LockKeyhole size={18} />
              </span>
              <div>
                <h3>{title}</h3>
                <p>{detail}</p>
              </div>
              <Badge tone="green">Protegido</Badge>
            </div>
          ))}
          <div className="notice">
            Proteções de aplicação são aplicadas no servidor. Respostas de
            modelos continuam sujeitas a erro e devem ser revisadas.
          </div>
        </Panel>
      ) : (
        <div className="prompt-layout">
          <Panel className="prompt-sidebar">
            {state.prompts.map((p) => (
              <button
                className={`prompt-item ${selected === p.id ? "active" : ""}`}
                key={p.id}
                onClick={() => {
                  if (
                    draft !== latest?.content &&
                    !confirm("Descartar as alterações não salvas?")
                  )
                    return;
                  setSelected(p.id);
                }}
              >
                <Sparkles size={17} />
                <span>
                  <strong>{p.name}</strong>
                  <small>
                    {p.active ? "Ativo" : "Desativado"} · Versão{" "}
                    {p.versions.at(-1)?.version}
                  </small>
                </span>
              </button>
            ))}
          </Panel>
          {prompt && (
            <Panel
              title={prompt.name}
              description={prompt.description}
              action={
                <Badge tone={prompt.active ? "green" : "neutral"}>
                  {prompt.active ? "Ativo" : "Desativado"}
                </Badge>
              }
            >
              <div className="flex-between prompt-meta">
                <span>Instruções personalizáveis</span>
                <Button variant="ghost" onClick={() => setHistory(true)}>
                  <History size={15} />
                  Histórico
                </Button>
              </div>
              <textarea
                className="prompt-editor"
                aria-label="Conteúdo do prompt"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={10000}
              />
              <div className="flex-between prompt-meta">
                <span>{draft.length}/10.000 caracteres</span>
                <span>Versão {latest?.version}</span>
              </div>
              <div className="notice">
                <ShieldCheck size={17} />
                As regras protegidas continuam ativas, independentemente destas
                instruções.
              </div>
              <div className="prompt-actions">
                <Button
                  variant="outline"
                  disabled={saving}
                  onClick={() =>
                    update("Status do prompt atualizado", prompt.name, (s) => ({
                      ...s,
                      prompts: s.prompts.map((p) =>
                        p.id === prompt.id ? { ...p, active: !p.active } : p,
                      ),
                    }))
                  }
                >
                  {prompt.active ? "Desativar" : "Ativar"}
                </Button>
                <Button
                  variant="outline"
                  disabled={
                    testing || !prompt.active || draft !== latest?.content
                  }
                  onClick={tryPrompt}
                >
                  {testing ? "Testando…" : "Testar versão salva"}
                </Button>
                <Button
                  disabled={
                    saving ||
                    draft.trim().length < 10 ||
                    draft === latest?.content
                  }
                  onClick={() => save()}
                >
                  <Save size={16} />
                  Salvar versão
                </Button>
              </div>
              {test && <div className="chat-bubble assistant">{test}</div>}
            </Panel>
          )}
        </div>
      )}
      {history && prompt && (
        <Modal
          open
          title="Histórico do prompt"
          description={prompt.name}
          onClose={() => setHistory(false)}
        >
          {[...prompt.versions].reverse().map((v) => (
            <div className="version-row" key={v.version}>
              <div>
                <strong>Versão {v.version}</strong>
                <small>{new Date(v.createdAt).toLocaleString("pt-BR")}</small>
                <p>{v.content.slice(0, 180)}…</p>
              </div>
              <Button
                variant="outline"
                disabled={saving || v.version === latest?.version}
                onClick={async () => {
                  await save(v.content);
                  setHistory(false);
                }}
              >
                <RotateCcw size={14} />
                Restaurar
              </Button>
            </div>
          ))}
        </Modal>
      )}
    </>
  );
}
export function Audit() {
  const { state } = useStore();
  return (
    <>
      <PageHeading
        title="Auditoria e segurança"
        description="Transparência sobre os movimentos da sua conta."
        action={
          <Badge tone="green">
            <ShieldCheck size={13} />
            Histórico no servidor
          </Badge>
        }
      />
      <Panel
        title="Histórico de atividades"
        description="Os últimos 1.000 eventos. O histórico não é substituído pela importação de dados."
      >
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Quando</th>
                <th>Atividade</th>
                <th>Detalhes</th>
              </tr>
            </thead>
            <tbody>
              {state.audit.map((a) => (
                <tr key={a.id}>
                  <td>{new Date(a.date).toLocaleString("pt-BR")}</td>
                  <td>
                    <strong>{a.action}</strong>
                  </td>
                  <td>{a.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel title="Proteção da conta">
        <div className="guardrail-row">
          <LockKeyhole size={22} />
          <div>
            <h3>Sessão autenticada</h3>
            <p>
              Senha protegida com scrypt, sessão em cookie HttpOnly e dados
              isolados por usuário.
            </p>
          </div>
          <Link to="/configuracoes" className="text-link">
            Gerenciar senha
          </Link>
        </div>
      </Panel>
    </>
  );
}
export function Settings() {
  const { state, update, replace, saving, toast } = useStore(),
    { user } = useAuth(),
    file = useRef<HTMLInputElement>(null);
  const [passwordOpen, setPasswordOpen] = useState(false),
    [passwordError, setPasswordError] = useState(""),
    [busy, setBusy] = useState(false);
  async function profile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    await update(
      "Perfil atualizado",
      "Nome de exibição e notificações atualizados.",
      (s) => ({
        ...s,
        profile: {
          ...s.profile,
          name: String(form.get("name")).trim(),
          notifications: form.get("notifications") === "on",
        },
      }),
    );
  }
  async function importData(f?: File) {
    if (!f) return;
    try {
      if (f.size > 8 * 1024 * 1024)
        throw new Error("O arquivo ultrapassa o limite de 8 MB.");
      const next = parseBackup(JSON.parse(await f.text()));
      if (
        confirm(
          "Substituir os dados financeiros da sua conta pelo backup? O histórico de auditoria será preservado.",
        )
      )
        await replace(next);
    } catch (e) {
      toast(
        e instanceof Error
          ? `Importação recusada: ${e.message.slice(0, 180)}`
          : "Arquivo inválido.",
      );
    }
    if (file.current) file.current.value = "";
  }
  async function password(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setPasswordError("");
    try {
      await api("/auth/password", {
        method: "POST",
        body: JSON.stringify({
          current: f.get("current"),
          password: f.get("password"),
        }),
      });
      toast("Senha alterada. Sessões anteriores encerradas.");
      setPasswordOpen(false);
    } catch (e) {
      setPasswordError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <PageHeading
        title="Configurações"
        description="Seu espaço, do seu jeito."
      />
      <div className="settings-layout">
        <Panel title="Seu perfil" description="Como a Financefy conversa com você.">
          <form onSubmit={profile}>
            <div className="form-grid">
              <Field label="Nome de exibição">
                <Input
                  name="name"
                  defaultValue={state.profile.name}
                  minLength={2}
                  maxLength={80}
                  required
                />
              </Field>
              <Field label="E-mail da conta">
                <Input value={user?.email || ""} disabled />
              </Field>
            </div>
            <label className="checkbox-label">
              <input
                type="checkbox"
                name="notifications"
                defaultChecked={state.profile.notifications}
              />
              Receber alertas financeiros dentro da Financefy
            </label>
            <div className="modal-actions">
              <Button disabled={saving}>
                <Save size={16} />
                Salvar preferências
              </Button>
            </div>
          </form>
        </Panel>
        <Panel title="Segurança" description="Sua conta é um espaço pessoal.">
          <div className="settings-row">
            <LockKeyhole size={22} />
            <div>
              <strong>Senha de acesso</strong>
              <p>Ao alterar a senha, as outras sessões são encerradas.</p>
            </div>
            <Button variant="outline" onClick={() => setPasswordOpen(true)}>
              Alterar senha
            </Button>
          </div>
        </Panel>
        <Panel
          title="Seus dados"
          description="Exporte uma cópia e mantenha seus registros com você."
        >
          <div className="settings-row">
            <Download size={21} />
            <div>
              <strong>Exportar backup</strong>
              <p>
                Contas, lançamentos, metas, investimentos e prompts em JSON.
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() =>
                exportFile(
                  `financefy-backup-${today()}.json`,
                  JSON.stringify(state, null, 2),
                )
              }
            >
              Exportar
            </Button>
          </div>
          <div className="settings-row">
            <Upload size={21} />
            <div>
              <strong>Importar backup</strong>
              <p>Substitui a base financeira após validar o arquivo.</p>
            </div>
            <input
              type="file"
              ref={file}
              hidden
              accept="application/json,.json"
              onChange={(e) => importData(e.target.files?.[0])}
            />
            <Button
              variant="outline"
              disabled={saving}
              onClick={() => file.current?.click()}
            >
              Importar
            </Button>
          </div>
          {state.profile.demo && (
            <div className="settings-row">
              <Settings2 size={21} />
              <div>
                <strong>Começar com seus próprios dados</strong>
                <p>
                  Remove os exemplos fictícios e mantém sua conta e seus
                  prompts.
                </p>
              </div>
              <Button
                variant="outline"
                disabled={saving}
                onClick={() => {
                  if (
                    confirm(
                      "Remover todos os dados financeiros de demonstração? Exporte um backup antes, se quiser preservá-los.",
                    )
                  )
                    void update(
                      "Dados de demonstração removidos",
                      "Conta preparada para uso pessoal.",
                      (s) => ({
                        ...s,
                        profile: { ...s.profile, demo: false },
                        accounts: [],
                        cards: [],
                        transactions: [],
                        recurrences: [],
                        budgets: [],
                        goals: [],
                        investments: [],
                        completedActions: [],
                        readNotifications: [],
                      }),
                    );
                }}
              >
                Remover exemplos
              </Button>
            </div>
          )}
        </Panel>
        <div className="notice">
          Financefy v0.1 · Português (Brasil) · Valores em real · Dados persistidos
          no PostgreSQL.
        </div>
      </div>
      {passwordOpen && (
        <Modal
          open
          title="Alterar senha"
          description="Use pelo menos 10 caracteres para a nova senha."
          onClose={() => setPasswordOpen(false)}
        >
          <form onSubmit={password}>
            <Field label="Senha atual">
              <Input
                name="current"
                type="password"
                autoComplete="current-password"
                required
              />
            </Field>
            <Field label="Nova senha">
              <Input
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={10}
                maxLength={128}
                required
              />
            </Field>
            {passwordError && <p className="form-error">{passwordError}</p>}
            <div className="modal-actions">
              <Button disabled={busy}>Alterar senha</Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
