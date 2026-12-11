import {
  chatSuggestionsSchema,
  type ChatInteraction,
  type ChatSuggestion,
} from "./chat-actions";

/** Only the latest completed AI reply can supply the next messages. */
export function conversationSuggestions(
  latest?: {
    status: "pending" | "complete" | "failed";
    interaction?: ChatInteraction | null;
  },
): ChatSuggestion[] {
  // Saving changes the context; suggestions generated before that are stale.
  if (latest?.status !== "complete" || latest.interaction?.applied) return [];
  const result = chatSuggestionsSchema.safeParse(latest.interaction?.suggestions);
  if (!result.success) return [];
  const seen = new Set<string>();
  return result.data.filter(({ message }) => {
    if (seen.has(message)) return false;
    seen.add(message);
    return true;
  });
}
