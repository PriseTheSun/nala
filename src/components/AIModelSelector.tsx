import { useEffect, useId, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { api } from "../lib/api";
import { aiModels, type AIModel } from "../lib/ai-settings";
import { useStore } from "../lib/store";
import { Button } from "./ui";

export function AIModelSelector({ compact = false, disabled = false }: { compact?: boolean; disabled?: boolean }) {
  const { state, update, saving } = useStore();
  const id = useId();
  const [models, setModels] = useState<{ id: string; name: string }[]>(aiModels);
  const [local, setLocal] = useState<{ provider: string; model: string }>();
  const sequence = useRef(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [verified, setVerified] = useState(false);
  async function load() {
    const current = ++sequence.current;
    setLoading(true); setError("");
    try {
      const result = await api<{ models: { id: string; name: string }[]; verified: boolean; localOverride?: boolean; provider: string; model: string }>("/ai/models");
      if (current !== sequence.current) return;
      setModels(result.models); setVerified(result.verified);
      setLocal(result.localOverride ? { provider: result.provider, model: result.model } : undefined);
    } catch (e) { if (current === sequence.current) setError((e as Error).message); }
    finally { if (current === sequence.current) setLoading(false); }
  }
  useEffect(() => {
    const refresh = () => { void load(); };
    refresh();
    window.addEventListener("nala-ai-key-change", refresh);
    return () => { sequence.current++; window.removeEventListener("nala-ai-key-change", refresh); };
  }, []);
  const unavailable = verified && !models.some((model) => model.id === state.ai.model);
  if (local) return <div className="model-selector local-ai-model"><label>Modelo nesta aba</label><strong>{local.provider} · {local.model}</strong><p className="field-help">Configuração temporária. Altere o provedor e o modelo em IA para desenvolvimento local.</p>{error && <p className="field-error" role="status">{error}</p>}</div>;
  return (
    <div className={`model-selector ${compact ? "compact" : ""}`}>
      <label htmlFor={id}>Modelo da Nala.AI</label>
      <div className="model-selector-control">
        <select id={id} value={state.ai.model} disabled={saving || loading || disabled} onChange={(event) => {
          const model = event.target.value as AIModel;
          void update("Modelo de IA atualizado", model, (s) => ({ ...s, ai: { ...s.ai, model } }));
        }}>
          {unavailable && <option value={state.ai.model} disabled>{state.ai.model} · indisponível</option>}
          {models.map((model) => <option key={model.id} value={model.id}>{model.name}</option>)}
        </select>
        {error && <Button type="button" variant="ghost" className="icon-button" aria-label="Atualizar modelos" disabled={loading} onClick={() => void load()}><RefreshCw size={16} /></Button>}
      </div>
      {!compact && <p className="field-help">A escolha é salva na sua conta e vale para as próximas respostas. Cada modelo tem custos de uso próprios.</p>}
      {(error || unavailable) && <p className="field-error" role="status">{error || "Escolha outro modelo disponível para sua conta OpenAI."}</p>}
    </div>
  );
}
