import { useState, type FormEvent } from "react";
import { FileText, ShieldCheck, Plus, Pencil, Trash2, Save, X } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { useStore } from "../lib/store";
import { uid } from "../lib/model";
import { monthlyAnalysisGuardrail } from "../lib/ai-settings";
import { AIModelSelector } from "../components/AIModelSelector";
import { LocalAIKeySettings } from "../components/LocalAIKeySettings";
import { Badge, Button, Empty, Field, Input, PageHeading, Panel, Modal } from "../components/ui";

type Kind = "prompts" | "guardrails";
type Entry = { id: string; name: string; content: string };
export function AIManager() {
  const { state, update, saving } = useStore();
  const [params] = useSearchParams();
  const [kind, setKind] = useState<Kind>(params.get("tab") === "guardrails" ? "guardrails" : "prompts");
  const [draft, setDraft] = useState<Entry | null>(null);
  const [deleting, setDeleting] = useState<Entry | null>(null);
  const [error, setError] = useState("");
  const entries: Entry[] = kind === "guardrails" ? state.guardrails : state.prompts.map((p) => ({ id: p.id, name: p.name, content: p.versions.at(-1)?.content || "" }));
  const noun = kind === "prompts" ? "prompt" : "guardrail";
  function changeKind(next: Kind) {
    if (draft && !confirm("Descartar o texto que está sendo editado?")) return;
    setKind(next); setDraft(null); setError("");
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!draft) return;
    const item = { ...draft, id: draft.id || uid(), name: draft.name.trim(), content: draft.content.trim() };
    if (!item.name || !item.content) return setError("Preencha o título e o texto.");
    const total = [...state.prompts.map((p) => ({ id: p.id, content: p.versions.at(-1)?.content || "" })), ...state.guardrails].filter((p) => p.id !== item.id).reduce((sum, p) => sum + p.content.length, item.content.length);
    if (total > 40000) return setError("A biblioteca completa pode ter até 40.000 caracteres. Reduza o texto antes de salvar.");
    const ok = await update(`${kind === "prompts" ? "Prompt" : "Guardrail"} salvo`, item.name, (s) => {
      if (kind === "guardrails") return { ...s, guardrails: s.guardrails.some((g) => g.id === item.id) ? s.guardrails.map((p) => p.id === item.id ? item : p) : [...s.guardrails, item] };
      const previous = s.prompts.find((p) => p.id === item.id);
      const next = { id: item.id, name: item.name, description: previous?.description ?? "", active: true, versions: [...(previous?.versions ?? []), { version: (previous?.versions.at(-1)?.version ?? 0) + 1, content: item.content, createdAt: new Date().toISOString() }] };
      return { ...s, prompts: previous ? s.prompts.map((p) => p.id === item.id ? next : p) : [...s.prompts, next] };
    });
    if (ok) { setDraft(null); setError(""); }
  }
  async function remove() {
    if (!deleting) return;
    const ok = await update(`${kind === "prompts" ? "Prompt" : "Guardrail"} excluído`, deleting.name, (s) => ({ ...s, [kind]: s[kind].filter((p) => p.id !== deleting.id) }));
    if (ok) { if (draft?.id === deleting.id) setDraft(null); setDeleting(null); }
  }
  return <div className="ai-manager-page">
    <PageHeading title="Gerenciador de IA" description="Defina como a Nala.AI conversa e orienta você." action={<Link className="button button-outline" to="/orientacao-financeira">Abrir Nala.AI</Link>} />
    <Panel title="Modelo de inteligência" description="Escolha o modelo usado nas conversas e na análise mensal."><AIModelSelector /><LocalAIKeySettings /></Panel>
    <div className="tabs" role="tablist" aria-label="Instruções da Nala.AI">
      <button role="tab" id="prompts-tab" aria-controls="instructions-panel" aria-selected={kind === "prompts"} className={kind === "prompts" ? "active" : ""} onClick={() => changeKind("prompts")}><FileText size={17} />Biblioteca de prompts <span>{state.prompts.length}</span></button>
      <button role="tab" id="guardrails-tab" aria-controls="instructions-panel" aria-selected={kind === "guardrails"} className={kind === "guardrails" ? "active" : ""} onClick={() => changeKind("guardrails")}><ShieldCheck size={17} />Guardrails <span>{state.guardrails.length}</span></button>
    </div>
    <div role="tabpanel" id="instructions-panel" aria-labelledby={`${kind}-tab`}>
      <Panel title={kind === "prompts" ? "Sua biblioteca de prompts" : "Seus guardrails"} description={kind === "prompts" ? "Textos que orientam o contexto, o tom e as prioridades das respostas." : "Regras em texto para orientar limites e cuidados nas respostas."} action={<Button disabled={saving || !!draft || entries.length >= 100} onClick={() => { setDraft({ id: "", name: "", content: "" }); setError(""); }}><Plus size={16} />{kind === "prompts" ? "Novo prompt" : "Novo guardrail"}</Button>}>
        <p className="library-notice">Os textos gerais orientam o chat e a análise mensal. O guardrail “Análise mensal de movimentações” orienta especificamente essa análise. Alterações passam a valer na próxima geração.</p>
        {kind === "guardrails" && <p className="library-notice">Na análise mensal, você pode pedir gráficos de progresso das metas cadastradas. Após editar a instrução, use Atualizar análise em Movimentações; as versões já salvas preservam o conteúdo anterior.</p>}
        {kind === "guardrails" && !state.guardrails.some((g) => g.id === monthlyAnalysisGuardrail.id) && !draft && <Button variant="outline" disabled={saving || entries.length >= 100} onClick={() => setDraft({ ...monthlyAnalysisGuardrail })}>Criar instrução da análise mensal</Button>}
        {draft && <form className="instruction-editor" onSubmit={save}>
          <h3>{draft.id ? "Editar" : "Criar"} {noun}</h3>
          <Field label="Título"><Input autoFocus required maxLength={100} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></Field>
          <Field label="Texto"><textarea required maxLength={10000} rows={8} value={draft.content} placeholder={kind === "prompts" ? "Descreva como você quer que a Nala responda…" : "Descreva a regra que a Nala deve considerar…"} onChange={(e) => setDraft({ ...draft, content: e.target.value })} /></Field>
          <div className="instruction-editor-footer"><small>{draft.content.length.toLocaleString("pt-BR")} / 10.000 caracteres</small><div className="instruction-actions"><Button type="button" variant="outline" disabled={saving} onClick={() => setDraft(null)}><X size={15} />Cancelar</Button><Button disabled={saving}><Save size={16} />{saving ? "Salvando…" : "Salvar texto"}</Button></div></div>
          {error && <p className="field-error" role="alert">{error}</p>}
        </form>}
        <div className="instruction-list">
          {entries.map((item) => <article className="instruction-row" key={item.id}><div className="instruction-copy"><h3>{item.name} {item.id === monthlyAnalysisGuardrail.id && <Badge tone="green">Movimentações</Badge>}</h3><p>{item.content}</p></div><div className="instruction-actions"><Button variant="ghost" disabled={saving || !!draft} aria-label={`Editar ${item.name}`} onClick={() => { setDraft(item); setError(""); }}><Pencil size={16} /><span>Editar</span></Button><Button variant="ghost" disabled={saving} aria-label={`Excluir ${item.name}`} onClick={() => setDeleting(item)}><Trash2 size={16} /><span>Excluir</span></Button></div></article>)}
        </div>
        {!entries.length && !draft && <Empty title={`Nenhum ${noun} cadastrado`} description="Crie seu primeiro texto para personalizar as próximas respostas." />}
      </Panel>
    </div>
    <div className="notice"><ShieldCheck size={18} /><span>Seus textos personalizam a conversa. Privacidade, isolamento da conta e proteção de credenciais continuam ativos.</span><Badge tone="green">Conta pessoal</Badge></div>
    {deleting && <Modal open title={`Excluir ${noun}?`} description={`“${deleting.name}” deixará de orientar as próximas respostas. O histórico das conversas será mantido.`} onClose={() => { if (!saving) setDeleting(null); }}><div className="modal-actions"><Button variant="outline" disabled={saving} onClick={() => setDeleting(null)}>Cancelar</Button><Button variant="danger" disabled={saving} onClick={() => void remove()}>Excluir texto</Button></div></Modal>}
  </div>;
}
