import { chatStore } from "./store";

export const FREE_QUESTIONS = 3;
export type CreditState = { freeUsed: number; freeRemaining: number; tokenBalance: number; hasAccess: boolean; miniTrial: { available: boolean; requiresLogin: boolean; endsAt: string | null; remaining: { publicChat: number; conversation: number; writing53: number; writing54: number } | null } };
type CreditSummary = { remaining_tokens?: number | null };

function startOfTehranMonth(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran", year: "numeric", month: "2-digit" }).formatToParts(now);
  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  return new Date(`${year}-${month}-01T00:00:00+03:30`);
}

export async function getCreditState(userId: string | null): Promise<CreditState> {
  if (!userId) return { freeUsed: 0, freeRemaining: FREE_QUESTIONS, tokenBalance: 0, hasAccess: true, miniTrial: { available: false, requiresLogin: true, endsAt: null, remaining: null } };
  const store = chatStore();
  if (!store) return { freeUsed: 0, freeRemaining: FREE_QUESTIONS, tokenBalance: 0, hasAccess: true, miniTrial: { available: false, requiresLogin: false, endsAt: null, remaining: null } };
  const monthStart = startOfTehranMonth();
  const [{ count }, { data: summary }, { data: mini }, { data: trial }] = await Promise.all([
    store.from("ai_credit_ledger").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("source", "free").eq("service", "chatbot").gte("created_at", monthStart.toISOString()),
    store.rpc("ai_credit_summary", { p_user_id: userId }).maybeSingle(),
    store.from("ai_credit_subscriptions").select("id").eq("user_id", userId).eq("status", "active").gt("ends_at", new Date().toISOString()).or("public_chat_remaining.gt.0,conversation_remaining.gt.0,writing_53_remaining.gt.0,writing_54_remaining.gt.0").limit(1),
    store.from("ai_mini_trials").select("ends_at,public_chat_remaining,conversation_remaining,writing_53_remaining,writing_54_remaining").eq("user_id", userId).maybeSingle(),
  ]);
  const freeUsed = count ?? 0;
  const typedSummary = summary as CreditSummary | null;
  const tokenBalance = Number(typedSummary?.remaining_tokens ?? 0);
  const trialRemaining = trial ? { publicChat: Number(trial.public_chat_remaining ?? 0), conversation: Number(trial.conversation_remaining ?? 0), writing53: Number(trial.writing_53_remaining ?? 0), writing54: Number(trial.writing_54_remaining ?? 0) } : null;
  const trialAvailable = !trial || (new Date(trial.ends_at).getTime() > Date.now() && Object.values(trialRemaining ?? {}).some((n) => n > 0));
  return { freeUsed, freeRemaining: Math.max(0, FREE_QUESTIONS - freeUsed), tokenBalance, hasAccess: freeUsed < FREE_QUESTIONS || tokenBalance > 0 || Boolean(mini?.length) || trialAvailable, miniTrial: { available: trialAvailable, requiresLogin: false, endsAt: trial?.ends_at ?? null, remaining: trialRemaining } };
}

export async function recordCreditUsage(input: { userId: string | null; service?: "chatbot" | "translator"; mode: string; model: string; question: string; usage: { input_tokens?: number | null; output_tokens?: number | null; cache_read_input_tokens?: number | null; cache_creation_input_tokens?: number | null } | null; ok: boolean }) {
  if (!input.userId) return;
  const store = chatStore();
  if (!store) return;
  const u = input.usage ?? {};
  const total = (u.input_tokens ?? 0) + (u.output_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0);
  const state = await getCreditState(input.userId);
  const source = state.freeUsed < FREE_QUESTIONS ? "free" : "subscription";
  const { data: sub } = source === "subscription"
    ? await store.from("ai_credit_subscriptions").select("id").eq("user_id", input.userId).eq("status", "active").gt("ends_at", new Date().toISOString()).order("ends_at", { ascending: true }).limit(1).maybeSingle()
    : { data: null };
  await store.from("ai_credit_ledger").insert({ user_id: input.userId, subscription_id: sub?.id ?? null, service: input.service ?? "chatbot", mode: input.mode, model: input.model, source, input_tokens: u.input_tokens ?? 0, output_tokens: u.output_tokens ?? 0, cache_read_tokens: u.cache_read_input_tokens ?? 0, cache_write_tokens: u.cache_creation_input_tokens ?? 0, question: input.question.slice(0, 500), ok: input.ok });
  if (sub?.id && total > 0) {
    const { data } = await store.from("ai_credit_subscriptions").select("used_tokens").eq("id", sub.id).single();
    await store.from("ai_credit_subscriptions").update({ used_tokens: Number(data?.used_tokens ?? 0) + total }).eq("id", sub.id);
  }
}
