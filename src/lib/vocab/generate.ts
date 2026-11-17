import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { noteAiFailure } from "@/lib/chat-agent/ai-state";
import { anthropic } from "@/lib/chat-agent/anthropic-client";
import { isChatConfigured } from "@/lib/chat-agent/config";
import { recordAiUsage } from "@/lib/chat-agent/usage";
import { modelFor } from "@/lib/chat-agent/models";
import { toContent, type VocabContent } from "./types";


const str = { type: "string" } as const;
const bool = { type: "boolean" } as const;
const obj = (properties: Record<string, unknown>) => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });
const ITEM = obj({
  ko: str,
  fa: str,
  pos: str,
  pronunciation: str,
  romanization: str,
  level: str,
  notes_fa: str,
  forms: { type: "array", items: obj({ label: str, ko: str }) },
  examples: { type: "array", items: obj({ ko: str, fa: str, from_source: bool }) },
  collocations: { type: "array", items: obj({ ko: str, fa: str, example_ko: str, example_fa: str, from_source: bool }) },
  transform: obj({ sentence_ko: str, sentence_fa: str, answer: str, options: { type: "array", items: str } }),
  create_prompt_fa: str,
  mistake_fa: str,
  flags: { type: "array", items: str },
});
const SCHEMA = obj({ items: { type: "array", items: ITEM } });

const SYSTEM = `You prepare vocabulary REVIEW material for Persian-speaking learners of Korean in the KoreaFarsi app. The admin pastes entries from a standard Korean vocabulary book (word, meaning, pronunciation, example sentences, notes — in any layout). You turn every word in it into one structured draft that the admin will check before learners see it.

Rules — accuracy matters more than quantity:
1. Use the admin's source as the authority. Copy the word, meaning, pronunciation and example sentences from it faithfully (fix only obvious typos). Mark copied examples and collocations with from_source: true.
2. Write in Persian (fa fields) and Korean (ko fields). Never put Persian inside ko fields.
3. Fill missing parts only with natural, common, contemporary Korean at the word's level. Mark what you add with from_source: false. Never invent a rare or unnatural collocation — fewer is better than wrong. 2–4 collocations, 1–3 examples.
4. pos: the Korean part of speech in Persian with 품사 in brackets, e.g. "فعل (동사)". level: "مبتدی", "مقدماتی", "متوسط" or "پیشرفته".
5. pronunciation: the actual pronounced form in Hangul in brackets, e.g. [머거요] style, as the source gives it; romanization: Revised Romanization.
6. forms: for verbs/adjectives the most useful conjugations for the level (e.g. present polite -아요/어요, past, -고 싶다); for nouns the word with its common particles. At most 4. label in Persian.
7. transform: one short model sentence with the target word, where ONE other word is replaced by ___ (sentence_ko), its Persian meaning, the correct answer and 3–4 options (the answer plus natural alternatives that also fit grammatically; all options must make a correct sentence). Choose the blank so the learner practises the word's typical partners.
8. create_prompt_fa: a short Persian instruction asking the learner to write their own sentence with the word, naming one concrete pattern to use.
9. mistake_fa: one common mistake Persian speakers make with this word, if there is a real one; otherwise empty.
10. notes_fa: a short usage note (formality, difference from a similar word) only when useful; otherwise empty.
11. flags: list anything you are unsure about (ambiguous meaning, doubtful pronunciation, missing context) in Persian. Empty if nothing.
Return every word from the source, in the order given, and nothing else.`;

export type DraftResult = { ok: true; items: (VocabContent & { ko: string })[] } | { ok: false; error: "not_configured" | "empty" | "refused" | "failed" };

/** Asks Claude for structured review drafts of every word in the admin's pasted source text. */
export async function draftVocabulary(source: string, lessonTitle: string): Promise<DraftResult> {
  if (!isChatConfigured()) return { ok: false, error: "not_configured" };
  const text = source.trim();
  if (!text) return { ok: false, error: "empty" };
  // Drafting review content needs careful Korean: the admin picks the model on Admin → AI usage (default: the strongest).
  const MODEL = await modelFor("vocab");
  try {
    const stream = anthropic().messages.stream({
      model: MODEL,
      max_tokens: 32000,
      output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } },
      system: SYSTEM,
      messages: [{ role: "user", content: `Lesson: ${lessonTitle}\n\nSource entries:\n${text}` }],
    });
    const res = await stream.finalMessage();
    await recordAiUsage({ mode: "vocab", model: MODEL, usage: res.usage, ok: res.stop_reason !== "refusal" });
    if (res.stop_reason === "refusal") return { ok: false, error: "refused" };
    const out = res.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    const parsed = JSON.parse(out) as { items?: unknown[] };
    const items = (parsed.items ?? [])
      .map((x) => ({ ...toContent(x), ko: typeof (x as { ko?: unknown }).ko === "string" ? ((x as { ko: string }).ko.trim()) : "" }))
      .filter((x) => x.ko);
    return items.length ? { ok: true, items } : { ok: false, error: "failed" };
  } catch (error) {
    noteAiFailure(error);
    if (error instanceof Anthropic.APIError) console.error(`[vocab] API error ${error.status}: ${error.message}`);
    else console.error("[vocab] draft failed:", error);
    return { ok: false, error: "failed" };
  }
}
