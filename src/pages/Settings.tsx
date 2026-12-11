import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Bell,
  Check,
  Download,
  Upload,
  ShieldCheck,
  LockKeyhole,
  Save,
  Settings2,
} from "lucide-react";
import { ProfilePictureEditor } from "../components/ProfilePictureEditor";
import { AIModelSelector } from "../components/AIModelSelector";
import { BotMotionSettings } from "../components/BotMotionSettings";
import { useTheme, type Theme } from "../lib/theme";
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
export { AIManager } from "./AIManager";
export function Audit() {
  const { state } = useStore();
  return (
    <div className="audit-page financial-page">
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
          <table className="mobile-stacked-table" role="table" aria-label="Histórico de atividades">
            <thead>
              <tr>
                <th scope="col">Quando</th>
                <th scope="col">Atividade</th>
                <th scope="col">Detalhes</th>
              </tr>
            </thead>
            <tbody>
              {state.audit.map((a) => (
                <tr key={a.id}>
                  <td>
                    <span className="mobile-cell-label" aria-hidden="true">Quando</span>
                    <div className="mobile-cell-content">
                      <time className="audit-time" dateTime={a.date}>
                        {new Date(a.date).toLocaleString("pt-BR")}
                      </time>
                    </div>
                  </td>
                  <td>
                    <span className="mobile-cell-label" aria-hidden="true">Atividade</span>
                    <div className="mobile-cell-content">
                      <strong className="audit-activity-tag">{a.action}</strong>
                    </div>
                  </td>
                  <td className="audit-detail-cell">
                    <span className="mobile-cell-label" aria-hidden="true">Detalhes</span>
                    <div className="mobile-cell-content">{a.detail || "—"}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!state.audit.length && (
            <Empty
              title="Nenhuma atividade registrada"
              description="As ações realizadas na sua conta aparecerão aqui."
            />
          )}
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
    </div>
  );
}
export function Settings() {
  const { theme, setTheme } = useTheme();
  const { state, update, replace, saving, toast } = useStore(),
    { user } = useAuth(),
    file = useRef<HTMLInputElement>(null);
  const [passwordOpen, setPasswordOpen] = useState(false),
    [passwordError, setPasswordError] = useState(""),
    [busy, setBusy] = useState(false);
  const [avatar, setAvatar] = useState(state.profile.avatar);
  const [name, setName] = useState(state.profile.name);
  const [imageBusy, setImageBusy] = useState(false);
  useEffect(() => {
    setName(state.profile.name);
    setAvatar(state.profile.avatar);
  }, [state.profile.name, state.profile.avatar]);
  async function profile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    await update(
      "Perfil atualizado",
      "Imagem, nome de exibição e notificações atualizados.",
      (s) => ({
        ...s,
        profile: {
          ...s.profile,
          name: String(form.get("name")).trim(),
          avatar,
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
        <Panel
          title="Aparência"
          description="Escolha como a Nala aparece neste dispositivo."
        >
          <Field label="Tema">
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value as Theme)}
            >
              <option value="system">Usar tema do sistema</option>
              <option value="light">Claro</option>
              <option value="dark">Escuro</option>
            </select>
          </Field>
          <BotMotionSettings />
        </Panel>
        <Panel title="Seu perfil" description="Como a Nala conversa com você.">
          <form onSubmit={profile}>
            <ProfilePictureEditor
              name={name}
              value={avatar}
              onChange={setAvatar}
              disabled={saving}
              onBusyChange={setImageBusy}
            />
            <div className="form-grid">
              <Field label="Nome de exibição">
                <Input
                  name="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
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
              Receber alertas financeiros dentro da Nala
            </label>
            <div className="modal-actions">
              <Button disabled={saving || imageBusy}>
                <Save size={16} />
                Salvar preferências
              </Button>
            </div>
          </form>
        </Panel>
        <Panel
          title="Inteligência artificial"
          description="Personalize o modelo utilizado pela Nala.AI."
        >
          <AIModelSelector />
          <Link className="text-link settings-ai-link" to="/gerenciador-ia">
            Gerenciar biblioteca de prompts e guardrails
          </Link>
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
                Seu perfil, contas, lançamentos, metas, modelo, prompts e
                guardrails em JSON.
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() =>
                exportFile(
                  `nala-backup-${today()}.json`,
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
          Nala · Inteligência em controle financeiro · Português (Brasil)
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
