import { Bot } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  useBotMotion,
  type BotState,
  type BotVariant,
} from "../lib/bot-motion";
export type { BotState } from "../lib/bot-motion";
export const botLabels: Record<BotState, string> = {
  entering: "Iniciando conversa",
  thinking: "Pensando na sua mensagem",
  error: "Não foi possível concluir",
  responding: "Resposta recebida",
  idle: "Aguardando sua mensagem",
};
export function BotStatus({
  state = "idle",
  size = 24,
  className = "",
  variant,
  preview = false,
  paused = false,
}: {
  state?: BotState;
  size?: number;
  className?: string;
  variant?: BotVariant;
  preview?: boolean;
  paused?: boolean;
}) {
  const { preferences } = useBotMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(true);
  useEffect(() => {
    let visible = true;
    const sync = () => setActive(visible && !document.hidden);
    const observer = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      sync();
    });
    if (ref.current) observer.observe(ref.current);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  return (
    <span
      ref={ref}
      className={`bot-status bot-${state} bot-variant-${variant ?? preferences[state]} ${preview ? "bot-preview" : ""} ${active && !paused ? "" : "bot-paused"} ${className}`}
      aria-hidden="true"
    >
      <Bot size={size} strokeWidth={1.7} />
    </span>
  );
}
