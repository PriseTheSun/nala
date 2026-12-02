import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import * as Dialog from "@radix-ui/react-dialog";
import { CircleAlert, RefreshCw, Settings2, X } from "lucide-react";
import { useStore } from "../lib/store";
import { useToday } from "../lib/use-today";
import { monthLabel } from "../lib/finance";
import { api } from "../lib/api";
import {
  monthlyAnalysisSignature, monthlyAnalysisSnapshot,
  type MonthlyAnalysisHistory, type SavedMonthlyAnalysis,
} from "../lib/monthly-analysis";
import { BotStatus } from "./BotStatus";
import { Button, Field } from "./ui";
import { Tooltip } from "./Tooltip";
import { MonthlyGoalCharts } from "./MonthlyGoalCharts";

type CheckedAnalysis = SavedMonthlyAnalysis & { checkedSignature: string };
const analysisDate = (value: string) => new Date(value).toLocaleString("pt-BR", {
  timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "medium",
});

export function MonthlyAnalysis() {
  const { state, month, saving } = useStore();
  const today = useToday();
  const snapshot = useMemo(() => monthlyAnalysisSnapshot(state, month, today), [state, month, today]);
  const signature = useMemo(() => monthlyAnalysisSignature(state, month, today), [state, month, today]);
  const current = useRef({ month, signature });
  current.current = { month, signature };
  const request = useRef<AbortController | null>(null);
  const historyRequest = useRef<AbortController | null>(null);
  const attempt = useRef<{ month: string; signature: string; id: string } | null>(null);
  const heading = useRef<HTMLHeadingElement | null>(null);
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState<CheckedAnalysis[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<{ kind: "history" | "generate"; message: string } | null>(null);
  const entries = history.filter((entry) => entry.month === month);
  const analysis = entries.find((entry) => entry.id === selectedId) ?? entries[0];
  const outdated = analysis && (analysis.outdated || analysis.checkedSignature !== signature);

  useEffect(() => {
    setHistory([]); setSelectedId(""); setNextCursor(null); setError(null);
    setLoading(false); setReading(false); attempt.current = null;
    return () => {
      request.current?.abort(); historyRequest.current?.abort();
      request.current = null; historyRequest.current = null;
    };
  }, [month]);
  useEffect(() => {
    if (open) void loadHistory(true);
  }, [open, month]);

  async function generate(retry = false) {
    if (request.current || saving || !snapshot.transactionCount) return;
    const controller = new AbortController();
    request.current = controller;
    const atRequest = { month, signature };
    if (!retry || attempt.current?.month !== month || attempt.current.signature !== signature)
      attempt.current = { month, signature, id: crypto.randomUUID() };
    setLoading(true); setError(null);
    try {
      const result = await api<SavedMonthlyAnalysis>("/ai/monthly-analysis", {
        method: "POST", body: JSON.stringify({ month, requestId: attempt.current!.id }), signal: controller.signal,
      });
      if (!controller.signal.aborted && current.current.month === atRequest.month) {
        setHistory((previous) => [{ ...result, checkedSignature: atRequest.signature }, ...previous.filter((entry) => entry.id !== result.id)]);
        setSelectedId(result.id);
      }
    } catch (error) {
      if (!controller.signal.aborted && current.current.month === atRequest.month)
        setError({ kind: "generate", message: error instanceof Error ? error.message : "Não foi possível concluir e salvar a análise." });
    } finally {
      if (request.current === controller) { request.current = null; setLoading(false); }
    }
  }

  async function loadHistory(autoGenerate = false, append = false) {
    if (historyRequest.current || request.current) return;
    const controller = new AbortController();
    historyRequest.current = controller;
    const atRequest = { month, signature };
    let shouldGenerate = false;
    setReading(true); setError(null);
    try {
      const page = await api<MonthlyAnalysisHistory>(`/ai/monthly-analysis/${month}${append && nextCursor ? `?cursor=${nextCursor}` : ""}`, { signal: controller.signal });
      if (!controller.signal.aborted && current.current.month === atRequest.month) {
        const items = page.items.map((entry) => ({ ...entry, checkedSignature: atRequest.signature }));
        setHistory((previous) => append ? [...previous, ...items.filter((entry) => !previous.some((old) => old.id === entry.id))] : items);
        if (!append) setSelectedId(items[0]?.id ?? "");
        setNextCursor(page.nextCursor);
        shouldGenerate = !append && !items.length && autoGenerate && !!snapshot.transactionCount && !saving && current.current.signature === atRequest.signature;
      }
    } catch (error) {
      if (!controller.signal.aborted && current.current.month === atRequest.month)
        setError({ kind: "history", message: error instanceof Error ? error.message : "Não foi possível carregar as análises salvas." });
    } finally {
      if (historyRequest.current === controller) { historyRequest.current = null; setReading(false); }
    }
    if (shouldGenerate) void generate();
  }

  return <Dialog.Root open={open} onOpenChange={setOpen}>
    <Dialog.Trigger asChild>
      <Button variant="outline" className="monthly-analysis-trigger" disabled={saving}>
        <BotStatus state={loading ? "thinking" : "idle"} size={19} />
        Analisar com IA
      </Button>
    </Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className="modal-overlay analysis-drawer-overlay" />
      <Dialog.Content className="analysis-drawer" onOpenAutoFocus={(event) => {
        event.preventDefault(); heading.current?.focus();
      }}>
        <header className="analysis-drawer-header">
          <div>
            <Dialog.Title ref={heading} tabIndex={-1}>Análise do mês com a Nala</Dialog.Title>
            <Dialog.Description>{monthLabel(month)} · {analysis ? "Análises salvas na sua conta" : `${snapshot.transactionCount} lançamentos de entrada e saída`}</Dialog.Description>
          </div>
          <Dialog.Close asChild>
            <Button variant="ghost" className="icon-button" aria-label="Fechar análise"><X size={20} /></Button>
          </Dialog.Close>
        </header>
        <div className="analysis-drawer-body">
          {entries.length > 0 && <div className="monthly-analysis-history">
            <Field label="Análises salvas">
              <select value={analysis?.id ?? ""} onChange={(event) => setSelectedId(event.target.value)} disabled={loading || reading}>
                {entries.map((entry, index) => <option key={entry.id} value={entry.id}>{analysisDate(entry.generatedAt)} · {entry.model}{index === 0 ? " · Mais recente" : ""}</option>)}
              </select>
            </Field>
            {nextCursor && <Button variant="ghost" disabled={reading || loading} onClick={() => void loadHistory(false, true)}>Carregar análises anteriores</Button>}
          </div>}
          {(loading || reading) && <div className="monthly-analysis-state" role="status">
            <BotStatus state="thinking" size={28} />
            <p>{loading ? `A Nala está analisando ${monthLabel(month)}. A resposta será salva automaticamente.` : "Carregando análises salvas…"}</p>
          </div>}
          {error && <p className="form-error" role="alert">{error.message}</p>}
          {!analysis && !loading && !reading && !error && <p className="muted">
            {snapshot.transactionCount
              ? "Nenhuma análise salva para este mês. Gere uma análise para consultar depois."
              : "Ainda não há análise salva para este mês. Adicione receitas ou despesas para começar."}
          </p>}
          {analysis && !loading && <div className="monthly-analysis-content" aria-live="polite">
            {outdated && <div className="monthly-analysis-notice" role="status"><CircleAlert size={18} /><p>Os dados, metas ou instruções mudaram desde esta análise. Esta versão foi preservada; clique em Atualizar análise para usar as informações atuais.</p></div>}
            <p>{analysis.summary}</p>
            <div className="monthly-analysis-sections">
              {analysis.observations.length > 0 && <section><h3>O que merece atenção</h3><ul>{analysis.observations.map((text, i) => <li key={i}>{text}</li>)}</ul></section>}
              {analysis.nextSteps.length > 0 && <section><h3>Próximos passos</h3><ol>{analysis.nextSteps.map((text, i) => <li key={i}>{text}</li>)}</ol></section>}
            </div>
            {analysis.goalPlan && <MonthlyGoalCharts key={analysis.id} plan={analysis.goalPlan} />}
            <small className="muted">Salva automaticamente em {analysisDate(analysis.generatedAt)} · {analysis.model} · {analysis.transactionCount} {analysis.transactionCount === 1 ? "lançamento analisado" : "lançamentos analisados"}. Confira as informações.</small>
          </div>}
          {analysis && !loading && !reading && <p className="monthly-analysis-version-note muted"><small>Atualizar salva uma nova versão, mantendo as anteriores.</small></p>}
        </div>
        <footer className="monthly-analysis-footer">
          <span>Considera os totais de Movimentações, incluindo vencimentos anteriores trazidos para este mês, sem os filtros da lista.</span>
          <div className="monthly-analysis-footer-actions">
            <Link className="text-link" to="/gerenciador-ia?tab=guardrails"><Settings2 size={15} /><span>Instruções da análise</span></Link>
            <Tooltip content={error?.kind === "history" ? "Tentar carregar novamente" : analysis ? "Atualizar análise" : "Analisar mês"}>
              <button type="button" className="text-link"
                disabled={loading || reading || (error?.kind !== "history" && (saving || !snapshot.transactionCount))}
                onClick={() => error?.kind === "history" ? void loadHistory() : void generate(error?.kind === "generate")}>
                <RefreshCw size={15} />
                <span>{loading ? "Analisando…" : reading ? "Carregando…" : error?.kind === "history" ? "Tentar carregar novamente" : error ? "Tentar novamente" : analysis ? "Atualizar análise" : "Analisar mês"}</span>
              </button>
            </Tooltip>
          </div>
        </footer>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
