import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import * as Dialog from "@radix-ui/react-dialog";
import { RefreshCw, Settings2, X } from "lucide-react";
import { useStore } from "../lib/store";
import { useToday } from "../lib/use-today";
import { monthLabel } from "../lib/finance";
import { api } from "../lib/api";
import { monthlyAnalysisSnapshot, type MonthlyAnalysis as Analysis } from "../lib/monthly-analysis";
import { BotStatus } from "./BotStatus";
import { Button } from "./ui";

export function MonthlyAnalysis() {
  const { state, month, saving } = useStore();
  const today = useToday();
  const snapshot = useMemo(() => monthlyAnalysisSnapshot(state, month, today), [state, month, today]);
  const signature = JSON.stringify([snapshot, state.ai.model, state.guardrails, state.prompts]);
  const currentSignature = useRef(signature);
  currentSignature.current = signature;
  const request = useRef<AbortController | null>(null);
  const heading = useRef<HTMLHeadingElement | null>(null);
  const [open, setOpen] = useState(false);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    request.current?.abort();
    setAnalysis(null); setError(""); setLoading(false);
    return () => request.current?.abort();
  }, [signature]);
  async function generate() {
    if (request.current && !request.current.signal.aborted && loading) return;
    const controller = new AbortController();
    request.current = controller;
    const atRequest = signature;
    setLoading(true); setError("");
    try {
      const result = await api<Analysis>("/ai/monthly-analysis", {
        method: "POST", body: JSON.stringify({ month }), signal: controller.signal,
      });
      if (!controller.signal.aborted && currentSignature.current === atRequest) setAnalysis(result);
    } catch (error) {
      if (!controller.signal.aborted && currentSignature.current === atRequest)
        setError(error instanceof Error ? error.message : "Não foi possível analisar o mês.");
    } finally {
      if (!controller.signal.aborted && currentSignature.current === atRequest) setLoading(false);
    }
  }
  function changeOpen(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen && !analysis && !loading && !error && !saving && snapshot.transactionCount)
      void generate();
  }
  return <Dialog.Root open={open} onOpenChange={changeOpen}>
    <Dialog.Trigger asChild>
      <Button variant="outline" className="monthly-analysis-trigger" disabled={saving}>
        <BotStatus state={loading ? "thinking" : "idle"} size={19} />
        Analisar com IA
      </Button>
    </Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className="modal-overlay analysis-drawer-overlay" />
      <Dialog.Content className="analysis-drawer" onOpenAutoFocus={(event) => {
        event.preventDefault();
        heading.current?.focus();
      }}>
        <header className="analysis-drawer-header">
          <div>
            <Dialog.Title ref={heading} tabIndex={-1}>Análise do mês com a Nala</Dialog.Title>
            <Dialog.Description>{monthLabel(month)} · {snapshot.transactionCount} {snapshot.transactionCount === 1 ? "lançamento" : "lançamentos"} de entrada e saída</Dialog.Description>
          </div>
          <Dialog.Close asChild>
            <Button variant="ghost" className="icon-button" aria-label="Fechar análise"><X size={20} /></Button>
          </Dialog.Close>
        </header>
        <div className="analysis-drawer-body">
          {loading && <div className="monthly-analysis-state" role="status">
            <BotStatus state="thinking" size={28} />
            <p>A Nala está analisando as movimentações de {monthLabel(month)}.</p>
          </div>}
          {error && <p className="form-error" role="alert">{error}</p>}
          {!analysis && !loading && !error && <p className="muted">
            {snapshot.transactionCount
              ? "Entenda o resultado do mês, as categorias de maior impacto e os próximos passos, com base nos seus lançamentos."
              : "Adicione receitas ou despesas neste mês para solicitar uma análise dos seus registros."}
          </p>}
          {analysis && !loading && <div className="monthly-analysis-content" aria-live="polite">
            <p>{analysis.summary}</p>
            <div className="monthly-analysis-sections">
              {analysis.observations.length > 0 && <section><h3>O que merece atenção</h3><ul>{analysis.observations.map((text, i) => <li key={i}>{text}</li>)}</ul></section>}
              {analysis.nextSteps.length > 0 && <section><h3>Próximos passos</h3><ol>{analysis.nextSteps.map((text, i) => <li key={i}>{text}</li>)}</ol></section>}
            </div>
            <small className="muted">Gerada em {new Date(analysis.generatedAt).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" })} · {analysis.model}. Confira as informações.</small>
          </div>}
          {!loading && <div className="analysis-drawer-actions">
            <Button variant="outline" disabled={saving || !snapshot.transactionCount} onClick={() => void generate()}>
              {analysis && !error && <RefreshCw size={16} />}
              {error ? "Tentar novamente" : analysis ? "Atualizar análise" : "Analisar mês"}
            </Button>
          </div>}
        </div>
        <footer className="monthly-analysis-footer">
          <span>Considera o mês completo, independentemente dos filtros da lista.</span>
          <Link className="text-link" to="/gerenciador-ia?tab=guardrails"><Settings2 size={15} /> Instruções da análise</Link>
        </footer>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
