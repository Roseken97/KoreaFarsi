"use server";

import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** Saves the token budget the admin bought. `resetCount` starts counting usage against it from now. */
export async function saveAiBudget(input: { tokens: number; note: string; resetCount: boolean }): Promise<{ ok: boolean; error?: string }> {
  if (!(await getAdminUser())) return { ok: false, error: "forbidden" };
  const store = supabaseAdmin();
  if (!store) return { ok: false, error: "not configured" };
  const tokens = Math.round(Number(input.tokens));
  if (!Number.isFinite(tokens) || tokens < 0 || tokens > 1e13) return { ok: false, error: "invalid" };
  const now = new Date().toISOString();
  const row: Record<string, unknown> = { id: 1, token_budget: tokens, note: input.note.trim().slice(0, 200) || null, updated_at: now };
  const { data: existing } = await store.from("ai_budget").select("id").eq("id", 1).maybeSingle();
  if (input.resetCount || !existing) row.counted_since = now;
  const { error } = await store.from("ai_budget").upsert(row);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/ai-usage");
  return { ok: true };
}

const MODES = ["ask", "talk", "coach", "vocab", "practice"] as const;
type Mode = (typeof MODES)[number];

/** Sets the model one part of the app uses. An empty model goes back to the default. */
export async function saveAiModel(mode: Mode, model: string): Promise<{ ok: boolean; error?: string }> {
  const admin = await getAdminUser();
  if (!admin) return { ok: false, error: "forbidden" };
  if (!MODES.includes(mode)) return { ok: false, error: "invalid" };
  const store = supabaseAdmin();
  if (!store) return { ok: false, error: "not configured" };
  const id = model.trim();
  if (id && !/^[\w.:/@-]{3,100}$/.test(id)) return { ok: false, error: "invalid model id" };
  const { error } = id
    ? await store.from("ai_models").upsert({ mode, model: id, updated_at: new Date().toISOString(), updated_by: admin.id })
    : await store.from("ai_models").delete().eq("mode", mode);
  if (error) return { ok: false, error: error.message };
  const { forgetModels } = await import("@/lib/chat-agent/models");
  forgetModels();
  revalidatePath("/admin/ai-usage");
  return { ok: true };
}

/** Sends a one-word request to check the provider serves this model with the app's key (costs a few tokens). */
export async function testAiModel(model: string): Promise<{ ok: boolean; ms?: number; served?: string; error?: string }> {
  if (!(await getAdminUser())) return { ok: false, error: "forbidden" };
  const id = model.trim();
  if (!/^[\w.:/@-]{3,100}$/.test(id)) return { ok: false, error: "invalid model id" };
  const { anthropic } = await import("@/lib/chat-agent/anthropic-client");
  const started = Date.now();
  try {
    // The provider says which model actually answered; a reseller may quietly serve another one.
    const res = await anthropic().messages.create({ model: id, max_tokens: 16, messages: [{ role: "user", content: "Reply with: ok" }] });
    return { ok: true, ms: Date.now() - started, served: res.model };
  } catch (e) {
    const status = (e as { status?: number }).status;
    return { ok: false, error: `${status ? `HTTP ${status}: ` : ""}${e instanceof Error ? e.message.slice(0, 200) : "failed"}` };
  }
}

export type ProbeRow = { path: string; status: number; body: string };

/**
 * Asks the API provider (ANTHROPIC_BASE_URL) on the paths resellers commonly use for balance and usage, so the admin
 * can see which one it answers. The key goes only to the provider; it is cut out of anything shown back.
 */
export async function probeProviderBalance(): Promise<{ ok: true; host: string; rows: ProbeRow[] } | { ok: false; error: string }> {
  if (!(await getAdminUser())) return { ok: false, error: "forbidden" };
  const base = process.env.ANTHROPIC_BASE_URL?.replace(/\/+$/, "");
  const key = (process.env.ANTHROPIC_API_KEY ?? "").trim();
  if (!base) return { ok: false, error: "ANTHROPIC_BASE_URL is not set (direct Anthropic key)" };
  if (!key) return { ok: false, error: "no API key" };
  const origin = new URL(base).origin;
  const paths = [
    "/api/usage/token",
    "/v1/dashboard/billing/subscription",
    "/dashboard/billing/subscription",
    "/v1/dashboard/billing/credit_grants",
    "/api/user/self",
    "/v1/credits",
    "/api/v1/key",
    "/v1/usage",
    "/api/token/usage",
    "/api/status",
  ];
  const rows: ProbeRow[] = [];
  for (const path of paths) {
    for (const root of new Set([base, origin])) {
      try {
        const res = await fetch(`${root}${path}`, { headers: { authorization: `Bearer ${key}`, "x-api-key": key }, signal: AbortSignal.timeout(6000), cache: "no-store" });
        const text = (await res.text()).split(key).join("[key]").replace(/sk-[\w-]{8,}/g, "[key]").slice(0, 400);
        rows.push({ path: `${root === origin ? "" : base.slice(origin.length)}${path}`, status: res.status, body: text });
      } catch (e) {
        rows.push({ path: `${root === origin ? "" : base.slice(origin.length)}${path}`, status: 0, body: e instanceof Error ? e.message.slice(0, 120) : "failed" });
      }
    }
  }
  return { ok: true, host: new URL(base).host, rows };
}
