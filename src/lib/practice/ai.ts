"use server";

import { anthropic } from "@/lib/chat-agent/anthropic-client";
import { noteAiFailure } from "@/lib/chat-agent/ai-state";
import { isChatConfigured } from "@/lib/chat-agent/config";
import { modelFor } from "@/lib/chat-agent/models";
import { startOfTehranDay } from "@/lib/chat-agent/rate-limiter";
import { recordAiUsage } from "@/lib/chat-agent/usage";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { PRACTICE_AI_DAILY } from "./ai-limits";
import { decompose } from "./staged";
import { LETTERS } from "./hangul";

/**
 * The AI layer of the smart practice:
 * - explainMistake: why the right answer is right and how it differs from what the learner picked (or said). One
 *   explanation per mistake pair, written once and then served to everyone from practice_explanations.
 * - stageReport: a short personal note at the end of a stage (what went well, the letters to review, one tip), and a
 *   review task for tomorrow in the learner's planner.
 * Fresh AI calls count against a daily allowance per learner; cached explanations are free.
 */

type Kind = "listen" | "similar" | "combine" | "speak";
const HANGUL = /^[ᄀ-ᇿ㄰-㆏가-힣]{1,8}$/;

export type Explain = { ok: true; text: string; cached: boolean } | { ok: false; error: "auth" | "limit" | "unavailable" | "invalid" };

async function usedToday(userId: string): Promise<number> {
  const store = supabaseAdmin();
  if (!store) return 0;
  const { count } = await store.from("ai_usage").select("id", { count: "exact", head: true }).eq("mode", "practice").eq("user_id", userId).gte("created_at", startOfTehranDay().toISOString());
  return count ?? 0;
}

/** What a jamo / syllable is, for the prompt (romanization and the Persian approximation). */
function describe(s: string) {
  const parts = s.length === 1 && LETTERS[s] ? [s] : decompose(s).filter(Boolean);
  return parts.map((j) => (LETTERS[j] ? `${j} [${LETTERS[j].roman}] ≈ «${LETTERS[j].fa}»` : j)).join(" + ");
}

async function ask(system: string, user: string, userId: string, maxTokens = 1200): Promise<string | null> {
  const model = await modelFor("practice");
  try {
    const res = await anthropic().messages.create({ model, max_tokens: maxTokens, output_config: { effort: "low" }, system, messages: [{ role: "user", content: user }] });
    const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
    await recordAiUsage({ mode: "practice", model, usage: res.usage, userId, ok: !!text });
    return text || null;
  } catch (e) {
    noteAiFailure(e);
    await recordAiUsage({ mode: "practice", model, usage: null, userId, ok: false });
    console.error("[practice-ai]", e instanceof Error ? e.message : e);
    return null;
  }
}

const TEACHER = (fa: boolean) =>
  `You are a warm, precise Korean teacher for ${fa ? "Persian" : "English"}-speaking beginners learning Hangul. Answer in ${fa ? "Persian (Farsi)" : "English"} only, 2–4 short sentences, no headings or lists, no greetings. Korean letters and syllables stay in Hangul. Be concrete about the mouth: aspiration (a puff of air), tense/double consonants, lip rounding, mouth opening. Persian approximations are only approximations — say so when it matters. Never invent rules.`;

/** Explains one mistake. `picked` is the wrong choice, or what speech recognition heard. */
export async function explainMistake(input: { kind: Kind; answer: string; picked: string | null; locale: string }): Promise<Explain> {
  const { kind, answer } = input;
  const picked = input.picked?.replace(/[\s.,!?~'"-]/g, "").slice(0, 8) || null;
  const fa = input.locale !== "en";
  if (!["listen", "similar", "combine", "speak"].includes(kind) || !HANGUL.test(answer) || (picked && !HANGUL.test(picked) && kind !== "speak")) return { ok: false, error: "invalid" };
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "auth" };
  const store = supabaseAdmin();
  const key = `${fa ? "fa" : "en"}:${kind === "similar" ? "listen" : kind}:${answer}:${picked ?? "-"}`;
  if (store) {
    const { data } = await store.from("practice_explanations").select("body").eq("key", key).maybeSingle();
    if (data?.body) return { ok: true, text: data.body as string, cached: true };
  }
  if (!isChatConfigured()) return { ok: false, error: "unavailable" };
  if ((await usedToday(user.id)) >= PRACTICE_AI_DAILY) return { ok: false, error: "limit" };

  const task =
    kind === "speak"
      ? picked
        ? `The learner tried to say ${answer} (${describe(answer)}), but speech recognition heard "${picked}"${HANGUL.test(picked) ? ` (${describe(picked)})` : ""}. Explain the likely pronunciation difference and exactly how to say ${answer}. Mention that recognition of single syllables can be imperfect only if the two are nearly identical.`
        : `The learner tried to say ${answer} (${describe(answer)}) and it wasn't recognised. Give the key pronunciation points for ${answer}.`
      : kind === "combine"
        ? `Building a syllable, the learner chose ${picked} (${describe(picked ?? "")}) instead of ${answer} (${describe(answer)}). Explain which part differs and how the two sound different.`
        : `Listening, the learner heard ${answer} (${describe(answer)}) but picked ${picked} (${describe(picked ?? "")}). Explain how to tell these two apart by ear (and by shape), with one memorable tip.`;
  const text = await ask(TEACHER(fa), task, user.id);
  if (!text) return { ok: false, error: "unavailable" };
  if (store) await store.from("practice_explanations").upsert({ key, locale: fa ? "fa" : "en", body: text, model: await modelFor("practice") });
  return { ok: true, text, cached: false };
}

export type Report = { ok: true; text: string; weak: string[]; planner: boolean } | { ok: false; error: "auth" | "limit" | "unavailable" };

/**
 * End of a stage: a short personal note from the results, and — when the learner has a study plan and missed
 * something — a 10-minute review task for tomorrow in the planner.
 */
export async function stageReport(input: { stage: 1 | 2 | 3; score: number; pass: number; items: { item: string; wrong: boolean }[]; locale: string }): Promise<Report> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "auth" };
  const fa = input.locale !== "en";
  const tally = new Map<string, { seen: number; wrong: number }>();
  for (const { item, wrong } of input.items.slice(0, 120)) {
    if (!HANGUL.test(item)) continue;
    const t = tally.get(item) ?? { seen: 0, wrong: 0 };
    t.seen++;
    if (wrong) t.wrong++;
    tally.set(item, t);
  }
  const weak = [...tally].filter(([, t]) => t.wrong > 0).sort((a, b) => b[1].wrong - a[1].wrong).map(([i]) => i).slice(0, 6);
  const strong = [...tally].filter(([, t]) => t.wrong === 0).map(([i]) => i).slice(0, 8);

  // Planner: tomorrow's review, on the learner's active plan (if they have one).
  let planner = false;
  if (weak.length) {
    const supabase = await createClient();
    const { data: plan } = await supabase.from("study_plans").select("id").eq("user_id", user.id).eq("is_active", true).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (plan?.id) {
      const tomorrow = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran" }).format(new Date(Date.now() + 86_400_000));
      const { error } = await supabase.from("planner_tasks").upsert({ user_id: user.id, plan_id: plan.id, task_date: tomorrow, category: "review", minutes: 10 }, { onConflict: "plan_id,task_date,category", ignoreDuplicates: true });
      planner = !error;
    }
  }

  if (!isChatConfigured()) return { ok: false, error: "unavailable" };
  if ((await usedToday(user.id)) >= PRACTICE_AI_DAILY) return { ok: false, error: "limit" };
  const stageName = ["warm-up (every letter, one by one)", "mixed practice (no guide)", "final challenge (timed)"][input.stage - 1];
  const text = await ask(
    TEACHER(fa),
    `Write the learner a short end-of-stage note for stage ${input.stage}, ${stageName}. Score ${input.score}% (pass mark ${input.pass}%). Right every time: ${strong.join(" ") || "—"}. Missed at least once: ${weak.map((w) => `${w} (${describe(w)})`).join(", ") || "nothing"}. Say what went well, which letters to review and one concrete tip for the weakest one.${planner ? " Mention that a 10-minute review was added to tomorrow in their planner." : ""} 3–4 sentences, encouraging but honest.`,
    user.id,
    1500,
  );
  if (!text) return { ok: false, error: "unavailable" };
  return { ok: true, text, weak, planner };
}
