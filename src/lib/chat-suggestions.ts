import type { State } from "./model";
import {
  categoryTotals,
  money,
  monthLabel,
  monthSummary,
  monthTransactions,
  sum,
  today,
  totalBalance,
} from "./finance";

export type FinancialSuggestion = {
  id: string;
  title: string;
  detail: string;
  message: string;
  tone: "neutral" | "attention";
};

export function financialSuggestions(
  state: State,
  month: string,
  asOf = today(),
): FinancialSuggestion[] {
  const period = monthLabel(month);
  const tx = monthTransactions(state, month).filter(
    (t) => t.kind === "income" || t.kind === "expense",
  );
  const summary = monthSummary(state, month);
  const categories = categoryTotals(state, month);
  const suggestions: FinancialSuggestion[] = [];
  const anyRecords =
    state.accounts.length ||
    state.cards.length ||
    state.transactions.some((t) => t.status !== "canceled") ||
    state.recurrences.length ||
    state.budgets.length ||
    state.goals.length ||
    state.investments.length;

  if (!anyRecords)
    return [
      {
        id: "start",
        title: "Por onde começar?",
        detail: "Você ainda não tem registros financeiros.",
        message:
          "Ainda não tenho registros financeiros na Financefy. Me ajude a começar meu controle, um passo de cada vez.",
        tone: "neutral",
      },
      {
        id: "first-records",
        title: "Organizar receitas e despesas",
        detail: "Saiba o que registrar primeiro.",
        message:
          "Ainda não cadastrei receitas ou despesas. O que preciso reunir para organizar meu primeiro mês?",
        tone: "neutral",
      },
      {
        id: "first-goal",
        title: "Definir minha primeira meta",
        detail: "Vamos conversar sobre seu próximo objetivo.",
        message:
          "Quero definir minha primeira meta financeira. Ainda não tenho valores registrados; me faça uma pergunta para começarmos.",
        tone: "neutral",
      },
    ];

  const overdue = tx.filter(
    (t) =>
      t.kind === "expense" &&
      t.status === "planned" &&
      !t.cardId &&
      t.date < asOf,
  );
  if (overdue.length) {
    const value = money(sum(overdue, (t) => t.amount));
    suggestions.push({
      id: "overdue",
      title: "Revisar pagamentos em atraso",
      detail: `${overdue.length} ${overdue.length === 1 ? "despesa registrada soma" : "despesas registradas somam"} ${value} em ${period}.`,
      message: `Em ${period}, tenho ${overdue.length} despesas registradas ainda não confirmadas, com vencimento anterior a hoje, somando ${value}. Como posso revisar esses pagamentos? Considere que posso ter esquecido de confirmar algum deles.`,
      tone: "attention",
    });
  }
  const balance = totalBalance(state);
  if (balance < 0)
    suggestions.push({
      id: "negative-balance",
      title: "Revisar meu saldo atual",
      detail: `Saldo consolidado registrado de ${money(balance)}.`,
      message: `Meu saldo atual consolidado registrado é ${money(balance)}. Como posso conferir esse saldo e organizar meus próximos compromissos?`,
      tone: "attention",
    });
  if (summary.result < 0)
    suggestions.push({
      id: "deficit",
      title: "Equilibrar meu mês",
      detail: `Despesas previstas superam as receitas em ${money(-summary.result)}.`,
      message: `Em ${period}, as despesas previstas superam as receitas registradas em ${money(-summary.result)}. Ajude-me a entender esse resultado e pensar em próximos passos, preservando despesas essenciais.`,
      tone: "attention",
    });

  const exceeded = state.budgets
    .filter((b) => b.month === month)
    .map((b) => ({
      ...b,
      excess:
        (categories.find((c) => c.name === b.category)?.value || 0) - b.limit,
    }))
    .filter((b) => b.excess > 0)
    .sort((a, b) => b.excess - a.excess)[0];
  if (exceeded)
    suggestions.push({
      id: "budget",
      title: `Rever o orçamento de ${exceeded.category}`,
      detail: `${money(exceeded.excess)} acima do limite em ${period}.`,
      message: `Meu orçamento de ${exceeded.category} foi ultrapassado em ${money(exceeded.excess)} em ${period}. Como posso revisar esse limite e meus gastos?`,
      tone: "attention",
    });

  if (!tx.length)
    suggestions.push({
      id: "missing-month",
      title: "Completar os registros deste mês",
      detail: `Não há receitas ou despesas registradas em ${period}.`,
      message: `Não tenho receitas ou despesas registradas em ${period}. Me ajude a conferir o que falta cadastrar antes de analisar minha situação.`,
      tone: "neutral",
    });
  else if (summary.result > 0)
    suggestions.push({
      id: "surplus",
      title: "Planejar a sobra prevista",
      detail: `Resultado previsto de ${money(summary.result)} em ${period}.`,
      message: `O resultado previsto de ${period} é ${money(summary.result)}. O que devo conferir antes de planejar o uso dessa sobra? Não trate a projeção como dinheiro disponível ou garantido.`,
      tone: "neutral",
    });

  if (categories[0])
    suggestions.push({
      id: "category",
      title: `Entender meus gastos com ${categories[0].name}`,
      detail: `Maior categoria do mês: ${money(categories[0].value)}.`,
      message: `${categories[0].name} é minha maior categoria de despesas em ${period}, com ${money(categories[0].value)} registrados. Ajude-me a entender esses gastos sem presumir que sejam dispensáveis.`,
      tone: "neutral",
    });
  const goal = state.goals
    .filter((g) => g.saved < g.target)
    .sort((a, b) => a.deadline.localeCompare(b.deadline))[0];
  if (goal)
    suggestions.push({
      id: "goal",
      title: `Planejar a meta ${goal.name}`,
      detail: `Faltam ${money(goal.target - goal.saved)} para o valor desejado.`,
      message: `Quero conversar sobre minha meta ${goal.name}. Ainda faltam ${money(goal.target - goal.saved)} para o valor desejado. Como posso avaliar os próximos passos considerando meus compromissos?`,
      tone: "neutral",
    });
  if (suggestions.length < 3)
    suggestions.push({
      id: "review",
      title: "Conferir meu planejamento",
      detail: "Revise os registros antes de tomar decisões.",
      message: `Vamos revisar meus registros de ${period}? Me ajude a identificar informações que ainda preciso cadastrar antes de concluir como estão minhas finanças.`,
      tone: "neutral",
    });
  if (suggestions.length < 3 && !goal)
    suggestions.push({
      id: "plan-goal",
      title: "Conversar sobre meus objetivos",
      detail: "Organize uma prioridade para os próximos meses.",
      message:
        "Quero organizar minhas prioridades financeiras. Me faça uma pergunta sobre meus objetivos antes de sugerir um plano.",
      tone: "neutral",
    });
  return suggestions.slice(0, 3);
}
