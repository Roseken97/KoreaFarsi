import { chatStore } from "./store";

export type AiMode = "ask" | "talk" | "coach" | "vocab" | "practice";
type Tokens = { input_tokens?: number | null; output_tokens?: number | null; cache_read_input_tokens?: number | null; cache_creation_input_tokens?: number | null } | null | undefined;

/**
 * Writes one AI call's token counts to ai_usage, for the admin's "AI usage" page. Never throws: a failed write
 * must not break the learner's answer.
 */
export async function recordAiUsage(entry: { mode: AiMode; model: string; usage: Tokens; userId?: string | null; sessionId?: string | null; ok?: boolean }) {
  const store = chatStore();
  if (!store) return;
  const u = entry.usage ?? {};
  try {
    const { error } = await store.from("ai_usage").insert({
      mode: entry.mode,
      model: entry.model,
      user_id: entry.userId ?? null,
      session_id: entry.sessionId ?? null,
      input_tokens: u.input_tokens ?? 0,
      output_tokens: u.output_tokens ?? 0,
      cache_read_tokens: u.cache_read_input_tokens ?? 0,
      cache_write_tokens: u.cache_creation_input_tokens ?? 0,
      ok: entry.ok ?? true,
    });
    if (error) console.error("[ai-usage] failed to record:", error.message);
  } catch (e) {
    console.error("[ai-usage] failed to record:", e);
  }
}
