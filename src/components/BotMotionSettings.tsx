import { useState } from "react";
import { Check, Pause, Play, RotateCcw } from "lucide-react";
import { botMotions, useBotMotion, type BotVariant } from "../lib/bot-motion";
import { BotStatus } from "./BotStatus";
import { Button } from "./ui";
import { useStore } from "../lib/store";

export function BotMotionSettings() {
  const { preferences, choose } = useBotMotion();
  const { toast } = useStore();
  const [playing, setPlaying] = useState(true);
  const [replay, setReplay] = useState(0);
  return (
    <details className="bot-motion-settings">
      <summary>
        Animações da Nala.AI <span>3 variações por estado</span>
      </summary>
      <div className="bot-motion-intro">
        <p>
          Compare os movimentos e selecione uma opção por estado. A escolha é
          aplicada ao chat e salva neste navegador.
        </p>
        <div className="bot-motion-controls">
          <Button
            type="button"
            variant="outline"
            onClick={() => setPlaying(!playing)}
          >
            {playing ? <Pause size={15} /> : <Play size={15} />}
            {playing ? "Pausar prévias" : "Reproduzir prévias"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setReplay((n) => n + 1);
              setPlaying(true);
            }}
          >
            <RotateCcw size={15} />
            Repetir
          </Button>
        </div>
      </div>
      <p className="bot-reduced-motion-note">
        O movimento reduzido está ativo no sistema. Os ícones mantêm o estado e
        a cor, sem animações.
      </p>
      {botMotions.map(({ state, label, description, variants }) => (
        <fieldset className="bot-motion-row" key={state}>
          <legend>{label}</legend>
          <p>{description}</p>
          <div className="bot-variant-options">
            {variants.map((name, index) => {
              const variant = (index + 1) as BotVariant;
              const selected = preferences[state] === variant;
              return (
                <label
                  className={`bot-variant-option ${selected ? "selected" : ""}`}
                  key={variant}
                >
                  <input
                    type="radio"
                    name={`bot-motion-${state}`}
                    value={variant}
                    checked={selected}
                    onChange={() => {
                      choose(state, variant);
                      toast(`${label}: ${name} selecionado.`);
                    }}
                  />
                  <span className="bot-preview-stage">
                    <BotStatus
                      key={replay}
                      state={state}
                      variant={variant}
                      size={48}
                      preview
                      paused={!playing}
                    />
                  </span>
                  <span className="bot-variant-caption">
                    {name}
                    {selected && <Check size={15} aria-hidden="true" />}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
    </details>
  );
}
