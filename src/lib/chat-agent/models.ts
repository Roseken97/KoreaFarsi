import { chatConfig } from "./config";
import { chatStore } from "./store";
import type { AiMode } from "./usage";

/**
 * The model each part of the app uses. The admin picks them on Admin → AI usage (table ai_models); without a choice
 * the env defaults apply (CHAT_MODEL for the learner features, VOCAB_MODEL for vocabulary drafts).
 */
export const defaultModel = (mode: AiMode) => (mode === "vocab" ? process.env.VOCAB_MODEL || "claude-opus-5-5" : chatConfig.model);

// Read at most every 30 seconds per server instance; the admin's own change clears it right away.
let memo: { at: number; models: Partial<Record<AiMode, string>> } | null = null;
export function forgetModels() {
  memo = null;
}

export async function chosenModels(): Promise<Partial<Record<AiMode, string>>> {
  if (memo && Date.now() - memo.at < 30_000) return memo.models;
  const store = chatStore();
  if (!store) return {};
  const { data, error } = await store.from("ai_models").select("mode, model");
  if (error) return memo?.models ?? {};
  const models: Partial<Record<AiMode, string>> = {};
  for (const r of (data ?? []) as { mode: AiMode; model: string }[]) models[r.mode] = r.model;
  memo = { at: Date.now(), models };
  return models;
}

export async function modelFor(mode: AiMode): Promise<string> {
  return (await chosenModels())[mode] || defaultModel(mode);
}
