"use server";

import { getAdminUser } from "@/lib/admin";
import { anthropic } from "@/lib/chat-agent/anthropic-client";
import { noteAiFailure } from "@/lib/chat-agent/ai-state";
import { isChatConfigured } from "@/lib/chat-agent/config";
import { modelFor } from "@/lib/chat-agent/models";
import { recordAiUsage } from "@/lib/chat-agent/usage";
import { LETTERS } from "./hangul";
import type { LetterExtra } from "./staged";

const SCHEMA = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: { letter: { type: "string" }, word: { type: "string" }, fa: { type: "string" }, tip: { type: "string" } },
        required: ["letter", "word", "fa", "tip"],
        additionalProperties: false,
      },
    },
  },
  required: ["items"],
  additionalProperties: false,
} as const;

/**
 * Admin → smart practice: drafts, for each letter, one simple example word (Hangul + Persian meaning) and a short
 * Persian pronunciation tip for Persian speakers. The admin checks and edits them before saving.
 */
export async function draftLetterExtras(letters: string[]): Promise<{ ok: true; extras: Record<string, LetterExtra> } | { ok: false; error: string }> {
  const admin = await getAdminUser();
  if (!admin) return { ok: false, error: "forbidden" };
  if (!isChatConfigured()) return { ok: false, error: "AI is not configured" };
  const list = [...new Set(letters)].filter((l) => LETTERS[l]).slice(0, 30);
  if (!list.length) return { ok: false, error: "no letters" };
  const model = await modelFor("practice");
  try {
    const res = await anthropic().messages.create({
      model,
      max_tokens: 6000,
      output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } },
      system:
        "You write teaching material for Persian-speaking beginners learning the Korean alphabet. For each Hangul letter given, return: word — one very common, simple Korean word (1–3 syllables) that STARTS with that letter (for a vowel, a word starting with that vowel sound, e.g. with silent ㅇ); fa — its Persian meaning (1–3 words); tip — one Persian sentence on how to pronounce the letter, comparing with Persian sounds and naming the key difference (aspiration, tenseness, lip rounding, mouth opening). Be accurate; no rare words, no invented facts.",
      messages: [{ role: "user", content: `Letters: ${list.join(" ")}` }],
    });
    await recordAiUsage({ mode: "practice", model, usage: res.usage, userId: admin.id, ok: res.stop_reason !== "refusal" });
    const out = JSON.parse(res.content.map((b) => (b.type === "text" ? b.text : "")).join("")) as { items?: { letter: string; word: string; fa: string; tip: string }[] };
    const extras: Record<string, LetterExtra> = {};
    for (const i of out.items ?? []) if (list.includes(i.letter)) extras[i.letter] = { word: i.word.trim(), fa: i.fa.trim(), tip: i.tip.trim() };
    return { ok: true, extras };
  } catch (e) {
    noteAiFailure(e);
    await recordAiUsage({ mode: "practice", model, usage: null, userId: admin.id, ok: false });
    return { ok: false, error: e instanceof Error ? e.message.slice(0, 160) : "failed" };
  }
}
