import { createContext, useContext, useState, type ReactNode } from "react";

export type BotState =
  | "entering"
  | "thinking"
  | "error"
  | "responding"
  | "idle";
export type BotVariant = 1 | 2 | 3;
type Preferences = Record<BotState, BotVariant>;
const defaults: Preferences = {
  entering: 1,
  thinking: 1,
  error: 1,
  responding: 1,
  idle: 1,
};
const storageKey = "nala-bot-motion";
const Context = createContext({
  preferences: defaults,
  choose: (_state: BotState, _variant: BotVariant) => {},
});

export const botMotions: {
  state: BotState;
  label: string;
  description: string;
  variants: [string, string, string];
}[] = [
  {
    state: "entering",
    label: "Entrada",
    description: "Ao abrir o chat.",
    variants: ["Boas-vindas", "Desenhar", "Aproximar"],
  },
  {
    state: "thinking",
    label: "Pensando",
    description: "Enquanto prepara uma resposta.",
    variants: ["Analisar", "Processar", "Explorar"],
  },
  {
    state: "error",
    label: "Erro",
    description: "Quando uma resposta não é concluída.",
    variants: ["Negar", "Alertar", "Recuar"],
  },
  {
    state: "responding",
    label: "Respondendo",
    description: "Ao apresentar uma resposta recebida.",
    variants: ["Conversar", "Explicar", "Celebrar"],
  },
  {
    state: "idle",
    label: "Aguardando interação",
    description: "Pronta para a próxima mensagem.",
    variants: ["Respirar", "Observar", "Acenar"],
  },
];

export function BotMotionProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<Preferences>(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) || "{}");
      return Object.fromEntries(
        Object.entries(defaults).map(([state, fallback]) => [
          state,
          [1, 2, 3].includes(stored?.[state]) ? stored[state] : fallback,
        ]),
      ) as Preferences;
    } catch {
      return defaults;
    }
  });
  function choose(state: BotState, variant: BotVariant) {
    setPreferences((current) => {
      const next = { ...current, [state]: variant };
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        /* Keep the choice for this session. */
      }
      return next;
    });
  }
  return (
    <Context.Provider value={{ preferences, choose }}>
      {children}
    </Context.Provider>
  );
}
export const useBotMotion = () => useContext(Context);
