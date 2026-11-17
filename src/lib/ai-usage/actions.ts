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

const MODES = ["ask", "talk", "coach", "vocab"] as const;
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
export async function testAiModel(model: string): Promise<{ ok: boolean; ms?: number; error?: string }> {
  if (!(await getAdminUser())) return { ok: false, error: "forbidden" };
  const id = model.trim();
  if (!/^[\w.:/@-]{3,100}$/.test(id)) return { ok: false, error: "invalid model id" };
  const { anthropic } = await import("@/lib/chat-agent/anthropic-client");
  const started = Date.now();
  try {
    await anthropic().messages.create({ model: id, max_tokens: 16, messages: [{ role: "user", content: "Reply with: ok" }] });
    return { ok: true, ms: Date.now() - started };
  } catch (e) {
    const status = (e as { status?: number }).status;
    return { ok: false, error: `${status ? `HTTP ${status}: ` : ""}${e instanceof Error ? e.message.slice(0, 200) : "failed"}` };
  }
}
