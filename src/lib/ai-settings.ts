// Only models whose text Chat Completions interface is supported by this app.
export const modelIds = ["gpt-4.1-mini", "gpt-4.1", "gpt-5.4-mini", "gpt-5.4-nano", "gpt-5.4"] as const;
export type AIModel = (typeof modelIds)[number];
export const aiModels = modelIds.map((id) => ({
  id,
  name: id.replace("gpt-", "GPT-"),
}));
export const monthlyAnalysisGuardrail = {
  id: "monthly-movements-analysis",
  name: "Análise mensal de movimentações",
  content: "Ao analisar o mês em Movimentações, use exclusivamente as receitas e despesas ativas do recorte de Movimentações: vencimentos do mês, pendências anteriores no mês atual e baixas de vencimentos anteriores realizadas no mês. Discrimine os valores anteriores informados em carried; eles já fazem parte dos totais, portanto não os some novamente. Separe valores confirmados de valores a pagar e a receber. Use os totais calculados pelo sistema; não invente transações, saldos, tendências ou comparações. Cite as categorias de maior impacto e os compromissos em atraso, lembrando que falta de confirmação não prova inadimplência. Apresente o resultado previsto e o confirmado sem chamá-los de saldo disponível. Meses sem registros ou sem receitas são informações incompletas, não prova de equilíbrio. Produza uma síntese de até três frases, até três observações e até três próximos passos práticos. Preserve despesas essenciais sem presumir essencialidade, prioridade ou penalidades pelo nome da categoria. Não recomende investimentos, crédito, produtos financeiros ou decisões tributárias. Não peça contas, cartões, orçamentos ou investimentos: esses módulos não fazem parte do aplicativo. Se houver poucos dados, explicite os limites da análise. Responda em português, com valores em reais.",
};
export const defaultGuardrails = [
  { id: "accurate-data", name: "Dados e estimativas", content: "Use apenas os dados financeiros fornecidos. Quando faltar informação, pergunte. Diferencie valores registrados de estimativas e não invente saldos ou lançamentos." },
  { id: "essential-expenses", name: "Despesas essenciais", content: "Ao sugerir cortes e prioridades, preserve moradia, alimentação e saúde. Proponha passos realistas e respeite os limites informados pelo usuário." },
  { id: "clear-guidance", name: "Orientação responsável", content: "Explique riscos e incertezas em linguagem simples. Não prometa rentabilidade nem resultados garantidos. Apresente orientações educativas, sem executar movimentações." },
  monthlyAnalysisGuardrail,
];
