// Only models whose text Chat Completions interface is supported by this app.
export const modelIds = ["gpt-4.1-mini", "gpt-4.1", "gpt-5.4-mini", "gpt-5.4-nano", "gpt-5.4"] as const;
export type AIModel = (typeof modelIds)[number];
export const aiModels = modelIds.map((id) => ({
  id,
  name: id.replace("gpt-", "GPT-"),
}));
export const defaultGuardrails = [
  { id: "accurate-data", name: "Dados e estimativas", content: "Use apenas os dados financeiros fornecidos. Quando faltar informação, pergunte. Diferencie valores registrados de estimativas e não invente saldos ou lançamentos." },
  { id: "essential-expenses", name: "Despesas essenciais", content: "Ao sugerir cortes e prioridades, preserve moradia, alimentação e saúde. Proponha passos realistas e respeite os limites informados pelo usuário." },
  { id: "clear-guidance", name: "Orientação responsável", content: "Explique riscos e incertezas em linguagem simples. Não prometa rentabilidade nem resultados garantidos. Apresente orientações educativas, sem executar movimentações." },
];
