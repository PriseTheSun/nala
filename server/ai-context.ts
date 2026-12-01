import type { State } from "../src/lib/model";
import { monthlyAnalysisGuardrail } from "../src/lib/ai-settings";

// Rebuilt from the authenticated user's current persisted state on every turn.
// Never read preferences from the chat request or reuse a conversation snapshot.
export function personalInstructions(state: State, scope: "chat" | "monthly-analysis" = "chat") {
  return {
    promptLibrary: state.prompts.map((item) => ({
      title: item.name,
      text: item.versions.at(-1)?.content ?? "",
    })),
    guardrails: state.guardrails
      .filter((item) => scope === "monthly-analysis" || item.id !== monthlyAnalysisGuardrail.id)
      .map((item) => ({ title: item.name, text: item.content })),
  };
}
