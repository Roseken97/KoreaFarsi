import "server-only";
import { startOfTehranDay } from "@/lib/chat-agent/rate-limiter";

/**
 * The provider's own usage log (token.club answers GET /v1/usage with the key's recent requests: model, status,
 * prompt / completion / cached / reasoning tokens, client_cost and currency). Read straight from the provider, so it
 * includes every request made with the key — also ones from outside this app — and its own cost figures.
 */

type Entry = {
  model: string;
  status: string;
  prompt: number;
  completion: number;
  cached: number;
  reasoning: number;
  total: number;
  cost: number;
  currency: string;
  at: number;
};

export type ProviderTotals = { requests: number; failed: number; prompt: number; completion: number; cached: number; reasoning: number; total: number; cost: number };
export type ProviderUsage =
  | {
      ok: true;
      currency: string;
      fetched: number;
      oldest: string | null;
      complete: boolean;
      today: ProviderTotals;
      week: ProviderTotals;
      month: ProviderTotals;
      byModel: { model: string; requests: number; total: number; cost: number }[];
      meta: string;
    }
  | { ok: false; reason: string };

const num = (v: unknown) => (typeof v === "number" ? v : Number(v ?? 0)) || 0;
const empty = (): ProviderTotals => ({ requests: 0, failed: 0, prompt: 0, completion: 0, cached: 0, reasoning: 0, total: 0, cost: 0 });

function toEntry(x: Record<string, unknown>): Entry {
  const prompt = num(x.prompt_tokens), completion = num(x.completion_tokens);
  return {
    model: String(x.model ?? "?"),
    status: String(x.status ?? ""),
    prompt,
    completion,
    cached: num(x.cached_tokens),
    reasoning: num(x.reasoning_tokens),
    total: num(x.total_tokens) || prompt + completion,
    cost: num(x.client_cost),
    currency: String(x.currency ?? ""),
    at: Date.parse(String(x.created_at ?? "")) || 0,
  };
}

export async function getProviderUsage(): Promise<ProviderUsage> {
  const base = process.env.ANTHROPIC_BASE_URL?.replace(/\/+$/, "");
  const key = (process.env.ANTHROPIC_API_KEY ?? "").trim();
  if (!base || !key) return { ok: false, reason: base ? "no-key" : "direct" };
  const origin = new URL(base).origin;
  const since30 = startOfTehranDay().getTime() - 29 * 86_400_000;

  const get = async (query: string) => {
    const res = await fetch(`${origin}/v1/usage${query}`, { headers: { authorization: `Bearer ${key}`, "x-api-key": key }, signal: AbortSignal.timeout(8000), cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = (await res.json()) as Record<string, unknown>;
    if (!Array.isArray(json.data)) throw new Error("unexpected answer");
    return json;
  };

  const entries: Entry[] = [];
  let meta = "";
  let complete = false;
  try {
    let query = "?limit=100";
    const seen = new Set<string>();
    for (let page = 0; page < 30; page++) {
      const json = await get(query);
      const rows = json.data as Record<string, unknown>[];
      const fresh = rows.filter((r) => !seen.has(String(r.id)));
      fresh.forEach((r) => seen.add(String(r.id)));
      entries.push(...fresh.map(toEntry));
      if (page === 0) meta = JSON.stringify(Object.fromEntries(Object.entries(json).filter(([k]) => k !== "data"))).slice(0, 300);
      const oldest = Math.min(...entries.map((e) => e.at).filter(Boolean));
      if (oldest < since30) {
        complete = true;
        break;
      }
      // Next page, in whichever style the response uses; stop when there is none or nothing new came back.
      const last = rows[rows.length - 1]?.id;
      if (!fresh.length || !rows.length) {
        complete = true;
        break;
      }
      if (json.has_more === false || (json.has_more === undefined && json.next_cursor === undefined && json.next === undefined && json.last_id === undefined)) {
        complete = json.has_more === false;
        break;
      }
      const cursor = (json.next_cursor ?? json.last_id ?? last) as string | undefined;
      if (typeof json.next === "string" && json.next.startsWith("/")) query = json.next.replace(/^\/v1\/usage/, "");
      else if (cursor) query = `?limit=100&after=${encodeURIComponent(String(cursor))}`;
      else break;
    }
  } catch (e) {
    if (!entries.length) return { ok: false, reason: e instanceof Error ? e.message : "failed" };
  }

  const day0 = startOfTehranDay().getTime();
  const week0 = day0 - 6 * 86_400_000;
  const [today, week, month] = [empty(), empty(), empty()];
  const models = new Map<string, { model: string; requests: number; total: number; cost: number }>();
  for (const e of entries) {
    if (e.at < since30) continue;
    const add = (t: ProviderTotals) => {
      t.requests += 1;
      if (e.status && e.status !== "success") t.failed += 1;
      t.prompt += e.prompt;
      t.completion += e.completion;
      t.cached += e.cached;
      t.reasoning += e.reasoning;
      t.total += e.total;
      t.cost += e.cost;
    };
    add(month);
    if (e.at >= week0) add(week);
    if (e.at >= day0) add(today);
    const m = models.get(e.model) ?? { model: e.model, requests: 0, total: 0, cost: 0 };
    m.requests += 1;
    m.total += e.total;
    m.cost += e.cost;
    models.set(e.model, m);
  }
  const times = entries.map((e) => e.at).filter(Boolean);
  return {
    ok: true,
    currency: entries.find((e) => e.currency)?.currency ?? "",
    fetched: entries.length,
    oldest: times.length ? new Date(Math.min(...times)).toISOString() : null,
    complete,
    today,
    week,
    month,
    byModel: [...models.values()].sort((a, b) => b.cost - a.cost),
    meta,
  };
}
