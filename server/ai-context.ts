import type { State } from "../src/lib/model";

// Rebuilt from the authenticated user's current persisted state on every turn.
// Never read preferences from the chat request or reuse a conversation snapshot.
export function personalInstructions(state: State) {
  return {
    promptLibrary: state.prompts.map((item) => ({
      title: item.name,
      text: item.versions.at(-1)?.content ?? "",
    })),
    guardrails: state.guardrails.map((item) => ({ title: item.name, text: item.content })),
  };
}
