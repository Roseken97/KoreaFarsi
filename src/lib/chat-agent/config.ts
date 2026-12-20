/**
 * Chat-agent configuration. This folder is a self-contained module
 * (PROJECT_BRIEF §4b): no Next.js imports, so it can later move to its own
 * service (e.g. a Telegram bot) unchanged. Everything comes from env vars.
 */
export const chatConfig = {
  // Trimmed: a pasted key often carries a stray space or line break, which the provider rejects.
  anthropicApiKey: (process.env.ANTHROPIC_API_KEY ?? "").trim(),
  openaiApiKey: (process.env.OPENAI_API_KEY ?? "").trim(),
  openaiModel: process.env.OPENAI_MODEL || "gpt-4o-mini",
  wordrestApiUrl: (process.env.WORDREST_API_URL ?? "").trim().replace(/\/$/, ""),
  wordrestAccessToken: (process.env.WORDREST_ACCESS_TOKEN ?? "").trim(),
  wordrestAccountId: (process.env.WORDREST_ACCOUNT_ID ?? "").trim(),
  // Brief named claude-sonnet-4-6; switched to claude-sonnet-5 (current
  // generation, same tier, cheaper per-token — see chat with Rose 2026-09-27).
  // Override with CHAT_MODEL without touching code.
  model: process.env.CHAT_MODEL || "claude-sonnet-5",
  maxOutputTokens: 8000,
  // Corrections and conversation turns are short. Opus/Fable always think first and thinking counts toward
  // max_tokens, so the budget leaves room for it; effort "low" keeps that thinking brief.
  maxShortOutputTokens: 3000,
  dailyLimit: Math.max(1, Number(process.env.CHAT_DAILY_LIMIT) || 3),
  // Topic conversations and the voice coach take many short turns, so they get their own, larger daily budgets.
  talkDailyLimit: Math.max(1, Number(process.env.CHAT_TALK_DAILY_LIMIT) || 60),
  coachDailyLimit: Math.max(1, Number(process.env.CHAT_COACH_DAILY_LIMIT) || 40),
  ipSalt: process.env.CHAT_IP_SALT || "koreafarsi-default-salt",
  // Conversation context sent back to the model (older turns are dropped).
  maxHistoryMessages: 10,
  maxQuestionChars: 1000,
  maxHistoryMessageChars: 4000,
  // PROJECT_BRIEF §4: plan the move to RAG (pgvector) past ~50–100k words.
  ragWarningWords: 50_000,
} as const;

export const isChatConfigured = () => Boolean(chatConfig.anthropicApiKey);
// Re-exported for existing callers; the real check now lives with the shared admin client.
export { hasServiceRole as hasChatStore } from "@/lib/supabase/admin";
