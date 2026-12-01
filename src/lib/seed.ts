import { type State, type Transaction } from "./model";
import { defaultGuardrails } from "./ai-settings";
import { currentMonth, shiftMonth, today, expandRecurrences } from "./finance";

export function createSeed(): State {
  const month = currentMonth();
  const transactions: Transaction[] = [];
  const add = (
    id: string,
    description: string,
    amount: number,
    category: string,
    date: string,
    kind: Transaction["kind"] = "expense",
    extra: Partial<Transaction> = {},
  ) =>
    transactions.push({
      id,
      description,
      amount,
      category,
      date,
      kind,
      accountId: "nubank",
      status: date <= today() ? "paid" : "planned",
      ...extra,
    });
  for (let offset = -5; offset <= 0; offset++) {
    const m = shiftMonth(month, offset);
    add(`salary:${m}`, "Salário", 850000, "Salário", `${m}-05`, "income", {
      recurrenceId: "salary",
    });
    add(`rent:${m}`, "Aluguel", 220000, "Moradia", `${m}-10`, "expense", {
      recurrenceId: "rent",
    });
    add(
      `market:${m}`,
      "Supermercado",
      65380 + offset * 2200,
      "Alimentação",
      `${m}-22`,
    );
    add(`restaurant:${m}`, "Restaurante", 18500, "Alimentação", `${m}-26`);
    add(`transport:${m}`, "Transporte do mês", 34200, "Transporte", `${m}-20`);
    add(`health:${m}`, "Plano de saúde", 48000, "Saúde", `${m}-15`, "expense", {
      recurrenceId: "health",
    });
    add(`internet:${m}`, "Internet", 12990, "Moradia", `${m}-12`, "expense", {
      recurrenceId: "internet",
    });
    add(
      `streaming:${m}`,
      "Assinaturas digitais",
      8990,
      "Assinaturas",
      `${m}-18`,
      "expense",
      { recurrenceId: "streaming" },
    );
    add(
      `leisure:${m}`,
      "Passeios e lazer",
      42800 + offset * 1700,
      "Lazer",
      `${m}-27`,
    );
    add(
      `freelance:${m}`,
      "Projeto freelance",
      150000 + offset * 10000,
      "Freelance",
      `${m}-25`,
      "income",
    );
  }
  for (let i = 0; i < 6; i++)
    add(
      `notebook:${i}`,
      "Notebook",
      34990,
      "Compras",
      `${shiftMonth(month, i)}-10`,
      "expense",
      {
        cardId: "nu-card",
        status: "planned",
        groupId: "notebook",
        installment: i + 1,
        installments: 6,
      },
    );
  add(
    "card-course",
    "Curso de inglês",
    24900,
    "Educação",
    `${month}-10`,
    "expense",
    { cardId: "nu-card", status: "planned" },
  );
  add(
    "electricity",
    "Conta de energia",
    18670,
    "Moradia",
    `${month}-30`,
    "expense",
    { status: "planned" },
  );
  // Clamp the final day for February and other short months.
  transactions.find((t) => t.id === "electricity")!.date =
    `${month}-${new Date(Number(month.slice(0, 4)), Number(month.slice(5)), 0).getDate()}`;
  const prompt = (
    id: string,
    name: string,
    description: string,
    content: string,
  ) => ({
    id,
    name,
    description,
    active: true,
    versions: [{ version: 1, content, createdAt: new Date().toISOString() }],
  });
  return expandRecurrences({
    version: 1,
    profile: { name: "Erik", currency: "BRL", notifications: true, demo: true },
    ai: { model: "gpt-4.1-mini" },
    guardrails: structuredClone(defaultGuardrails),
    accounts: [
      {
        id: "nubank",
        name: "Conta principal",
        institution: "Nubank",
        type: "Conta corrente",
        openingBalance: 250000,
        color: "#8252ad",
      },
      {
        id: "inter",
        name: "Minha reserva",
        institution: "Inter",
        type: "Conta poupança",
        openingBalance: 680000,
        color: "#d98244",
      },
      {
        id: "wallet",
        name: "Carteira",
        institution: "Dinheiro em espécie",
        type: "Carteira",
        openingBalance: 25000,
        color: "#205d48",
      },
    ],
    cards: [
      {
        id: "nu-card",
        name: "Nubank",
        last4: "4582",
        limit: 800000,
        closingDay: 3,
        dueDay: 10,
        accountId: "nubank",
        color: "#294c42",
      },
    ],
    transactions,
    recurrences: [
      {
        id: "salary",
        description: "Salário",
        kind: "income",
        amount: 850000,
        category: "Salário",
        accountId: "nubank",
        firstDate: `${shiftMonth(month, -5)}-05`,
      },
      {
        id: "rent",
        description: "Aluguel",
        kind: "expense",
        amount: 220000,
        category: "Moradia",
        accountId: "nubank",
        firstDate: `${shiftMonth(month, -5)}-10`,
      },
      {
        id: "health",
        description: "Plano de saúde",
        kind: "expense",
        amount: 48000,
        category: "Saúde",
        accountId: "nubank",
        firstDate: `${shiftMonth(month, -5)}-15`,
      },
      {
        id: "internet",
        description: "Internet",
        kind: "expense",
        amount: 12990,
        category: "Moradia",
        accountId: "nubank",
        firstDate: `${shiftMonth(month, -5)}-12`,
      },
      {
        id: "streaming",
        description: "Assinaturas digitais",
        kind: "expense",
        amount: 8990,
        category: "Assinaturas",
        accountId: "nubank",
        firstDate: `${shiftMonth(month, -5)}-18`,
      },
    ],
    budgets: [
      { category: "Moradia", limit: 280000 },
      { category: "Alimentação", limit: 100000 },
      { category: "Transporte", limit: 45000 },
      { category: "Saúde", limit: 55000 },
      { category: "Lazer", limit: 40000 },
      { category: "Compras", limit: 60000 },
      { category: "Educação", limit: 30000 },
      { category: "Assinaturas", limit: 12000 },
    ].map((b) => ({ ...b, month })),
    goals: [
      {
        id: "emergency",
        name: "Reserva de emergência",
        target: 3000000,
        saved: 1860000,
        deadline: `${shiftMonth(month, 12)}-15`,
        icon: "shield",
        color: "#205d48",
        contributions: [],
      },
      {
        id: "travel",
        name: "Próxima viagem",
        target: 1200000,
        saved: 480000,
        deadline: `${shiftMonth(month, 8)}-15`,
        icon: "plane",
        color: "#78968b",
        contributions: [],
      },
      {
        id: "home",
        name: "Meu cantinho",
        target: 6000000,
        saved: 900000,
        deadline: `${shiftMonth(month, 36)}-15`,
        icon: "home",
        color: "#c3a46a",
        contributions: [],
      },
    ],
    investments: [
      {
        id: "cdb",
        name: "CDB de liquidez diária",
        type: "Renda fixa",
        invested: 2500000,
        current: 2685000,
      },
      {
        id: "treasury",
        name: "Tesouro Selic",
        type: "Tesouro direto",
        invested: 1200000,
        current: 1287000,
      },
      {
        id: "fund",
        name: "Fundo de índice",
        type: "Renda variável",
        invested: 500000,
        current: 553000,
      },
    ],
    prompts: [
      prompt(
        "diagnosis",
        "Diagnóstico financeiro",
        "Analisa receitas, despesas e compromissos do período.",
        "Você é a Nala, uma assistente acolhedora de organização financeira. Use somente os dados estruturados fornecidos. Explique o resultado do mês com clareza, identifique despesas essenciais e apresente até três ações práticas, respeitando a realidade do usuário.",
      ),
      prompt(
        "recovery",
        "Plano de recuperação",
        "Orienta a organização de um mês com saldo negativo.",
        "Ajude o usuário a organizar compromissos sem comprometer moradia, alimentação e saúde. Priorize revisão de gastos opcionais, explique os limites das estimativas e proponha passos pequenos e verificáveis. Nunca faça movimentações financeiras.",
      ),
      prompt(
        "goals",
        "Planejamento de metas",
        "Ajuda a organizar aportes e prioridades.",
        "Considere saldo disponível, compromissos previstos e prazo das metas. Apresente cenários como estimativas, sem prometer resultados. Não recomende produtos de investimento específicos.",
      ),
    ],
    completedActions: [],
    readNotifications: [],
    audit: [
      {
        id: "init",
        date: new Date().toISOString(),
        action: "Ambiente iniciado",
        detail: "Dados fictícios de demonstração carregados.",
      },
    ],
  });
}
