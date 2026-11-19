import "server-only";
import { chatConfig } from "@/lib/chat-agent/config";
import { chosenModels, defaultModel } from "@/lib/chat-agent/models";
import { startOfTehranDay } from "@/lib/chat-agent/rate-limiter";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getProviderUsage, type ProviderUsage } from "./provider-usage";

/**
 * Admin → AI usage: token totals from ai_usage (written on every AI call), the admin's own token budget and what is
 * left of it, how many people used the AI, the heaviest users, and — when the provider reports it — the balance the
 * provider itself shows for the API key.
 */

export type Totals = { calls: number; input: number; output: number; cacheRead: number; cacheWrite: number; tokens: number; members: number; guests: number; failed: number };
export type DayRow = { day: string; calls: number; tokens: number; people: number; byMode: Record<string, number> };
export type TopUser = { userId: string; name: string | null; calls: number; tokens: number; lastAt: string };
export type ProviderBalance = { ok: true; source: string; total: number | null; used: number | null; left: number | null; unit: string } | { ok: false; reason: string };

export type AiUsageReport = {
  budget: { tokens: number; since: string; note: string | null } | null;
  sinceBudget: Totals | null;
  today: Totals;
  week: Totals;
  month: Totals;
  days: DayRow[];
  modes30: Record<string, { calls: number; tokens: number }>;
  top: TopUser[];
  avgPerDay7: number;
  limits: { ask: number; talk: number; coach: number };
  models: Record<"ask" | "talk" | "coach" | "vocab" | "practice", { chosen: string | null; fallback: string }>;
  provider: ProviderBalance;
  providerUsage: ProviderUsage;
};

const n = (v: unknown) => Number(v ?? 0) || 0;

function toTotals(row: Record<string, unknown> | undefined): Totals {
  const r = row ?? {};
  const input = n(r.input_tokens), output = n(r.output_tokens), cacheRead = n(r.cache_read_tokens), cacheWrite = n(r.cache_write_tokens);
  return { calls: n(r.calls), input, output, cacheRead, cacheWrite, tokens: input + output + cacheRead + cacheWrite, members: n(r.members), guests: n(r.guests), failed: n(r.failed) };
}

const daysAgo = (d: number) => new Date(startOfTehranDay().getTime() - d * 86_400_000);

export async function getAiUsageReport(): Promise<AiUsageReport | null> {
  const store = supabaseAdmin();
  if (!store) return null;
  const total = async (since: Date) => {
    const { data, error } = await store.rpc("ai_usage_total", { p_since: since.toISOString() });
    if (error) throw new Error(error.message);
    return toTotals((data as Record<string, unknown>[])?.[0]);
  };

  const budgetRes = await store.from("ai_budget").select("token_budget, counted_since, note").eq("id", 1).maybeSingle();
  const budget = budgetRes.data ? { tokens: n(budgetRes.data.token_budget), since: budgetRes.data.counted_since as string, note: (budgetRes.data.note as string | null) ?? null } : null;

  const [today, week, month, sinceBudget, dailyRes, topRes, provider, chosen, providerUsage] = await Promise.all([
    total(daysAgo(0)),
    total(daysAgo(6)),
    total(daysAgo(29)),
    budget ? total(new Date(budget.since)) : Promise.resolve(null),
    store.rpc("ai_usage_daily", { p_since: daysAgo(29).toISOString() }),
    store.rpc("ai_usage_top_users", { p_since: daysAgo(29).toISOString(), p_limit: 10 }),
    providerBalance(),
    chosenModels(),
    getProviderUsage(),
  ]);

  const byDay = new Map<string, DayRow>();
  const modes30: AiUsageReport["modes30"] = {};
  for (const r of (dailyRes.data ?? []) as Record<string, unknown>[]) {
    const day = String(r.day);
    const tokens = n(r.input_tokens) + n(r.output_tokens) + n(r.cache_read_tokens) + n(r.cache_write_tokens);
    const row = byDay.get(day) ?? { day, calls: 0, tokens: 0, people: 0, byMode: {} };
    row.calls += n(r.calls);
    row.tokens += tokens;
    row.people += n(r.people); // people per mode, summed: an upper bound when someone used two modes that day
    row.byMode[String(r.mode)] = (row.byMode[String(r.mode)] ?? 0) + tokens;
    byDay.set(day, row);
    const m = (modes30[String(r.mode)] ??= { calls: 0, tokens: 0 });
    m.calls += n(r.calls);
    m.tokens += tokens;
  }
  // Last 14 days, oldest first, with empty days filled in.
  const days: DayRow[] = [];
  for (let i = 13; i >= 0; i--) {
    const key = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran" }).format(new Date(daysAgo(i).getTime() + 3_600_000));
    days.push(byDay.get(key) ?? { day: key, calls: 0, tokens: 0, people: 0, byMode: {} });
  }

  const topRows = (topRes.data ?? []) as Record<string, unknown>[];
  const ids = topRows.map((r) => String(r.user_id));
  const names = new Map<string, string | null>();
  if (ids.length) {
    const { data } = await store.from("profiles").select("id, name").in("id", ids);
    for (const p of (data ?? []) as { id: string; name: string | null }[]) names.set(p.id, p.name);
  }
  const top = topRows.map((r) => ({ userId: String(r.user_id), name: names.get(String(r.user_id)) ?? null, calls: n(r.calls), tokens: n(r.tokens), lastAt: String(r.last_at) }));

  return {
    budget,
    sinceBudget,
    today,
    week,
    month,
    days,
    modes30,
    top,
    avgPerDay7: Math.round(week.tokens / 7),
    limits: { ask: chatConfig.dailyLimit, talk: chatConfig.talkDailyLimit, coach: chatConfig.coachDailyLimit },
    models: Object.fromEntries((["ask", "talk", "coach", "vocab", "practice"] as const).map((k) => [k, { chosen: chosen[k] ?? null, fallback: defaultModel(k) }])) as AiUsageReport["models"],
    provider,
    providerUsage,
  };
}

/**
 * Asks the provider for the key's balance. Anthropic itself has no such endpoint; many Anthropic-compatible resellers
 * (one-api / new-api based) answer one of these. Best effort, 6 seconds at most; the key is only sent to the provider.
 */
async function providerBalance(): Promise<ProviderBalance> {
  const base = process.env.ANTHROPIC_BASE_URL?.replace(/\/+$/, "");
  const key = chatConfig.anthropicApiKey;
  if (!base) return { ok: false, reason: "direct" };
  if (!key) return { ok: false, reason: "no-key" };
  const get = async (path: string) => {
    const res = await fetch(`${base}${path}`, { headers: { authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(6000), cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json().catch(() => null)) as Record<string, unknown> | null;
  };
  try {
    // new-api: { data: { total_granted, total_used, total_available, unlimited_quota } } in quota units (500,000 = $1).
    const a = await get("/api/usage/token").catch(() => null);
    const d = a && typeof a.data === "object" && a.data ? (a.data as Record<string, unknown>) : null;
    if (d && ("total_available" in d || "total_used" in d)) {
      const usd = (v: unknown) => (v == null ? null : n(v) / 500_000);
      return { ok: true, source: "usage/token", total: usd(d.total_granted), used: usd(d.total_used), left: d.unlimited_quota ? null : usd(d.total_available), unit: "USD" };
    }
    // OpenAI-style billing (one-api and others): hard limit in USD, usage in cents.
    const sub = await get("/v1/dashboard/billing/subscription").catch(() => null);
    if (sub && "hard_limit_usd" in sub) {
      const start = new Date(Date.now() - 99 * 86_400_000).toISOString().slice(0, 10);
      const end = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
      const use = await get(`/v1/dashboard/billing/usage?start_date=${start}&end_date=${end}`).catch(() => null);
      const total = n(sub.hard_limit_usd);
      const used = use && "total_usage" in use ? n(use.total_usage) / 100 : null;
      return { ok: true, source: "billing", total, used, left: used == null ? null : Math.max(0, total - used), unit: "USD" };
    }
    return { ok: false, reason: "unsupported" };
  } catch {
    return { ok: false, reason: "unreachable" };
  }
}
