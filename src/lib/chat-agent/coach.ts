import Anthropic from "@anthropic-ai/sdk";
import { noteAiFailure } from "./ai-state";
import { anthropic } from "./anthropic-client";
import { chatConfig, isChatConfigured } from "./config";
import { countQuestionInMemory, getUsage, type Usage } from "./rate-limiter";
import { recordAiUsage } from "./usage";
import { modelFor } from "./models";
import { chatStore } from "./store";
import { coachPrompt, type CoachInput } from "./system-prompt";

export type CoachIssue = { said: string; should: string; tip: string };
export type VoiceFeedback = { score: number; summary: string; corrected: string; issues: CoachIssue[]; next: string };
export type CoachResult =
  | { type: "voice"; feedback: VoiceFeedback; usage: Usage }
  | { type: "answer"; text: string; usage: Usage }
  | { type: "limited"; usage: Usage }
  | { type: "invalid" }
  | { type: "not_configured" }
  | { type: "failed" };

const MAX = 300;
const clean = (v: unknown, n = MAX) => (typeof v === "string" ? v.trim().slice(0, n) : "");

/** Tolerant JSON read: the model is told to answer with bare JSON, but a code fence or a stray sentence must not break it. */
function parseFeedback(text: string): VoiceFeedback | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const j = JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>;
    const issues = Array.isArray(j.issues) ? j.issues.slice(0, 3).map((x) => ({ said: clean((x as Record<string, unknown>)?.said, 80), should: clean((x as Record<string, unknown>)?.should, 80), tip: clean((x as Record<string, unknown>)?.tip, 200) })).filter((x) => x.said || x.should) : [];
    const score = Math.round(Number(j.score));
    return { score: Number.isFinite(score) ? Math.max(0, Math.min(100, score)) : 0, summary: clean(j.summary, 240), corrected: clean(j.corrected, 160), issues, next: clean(j.next, 240) };
  } catch {
    return null;
  }
}

export type CoachRequest = { sessionId: string; ipHash: string; userId: string | null; locale: string; input: unknown };

/** Reads and bounds the untrusted request body into a CoachInput (or null). */
export function readCoachInput(body: Record<string, unknown>): CoachInput | null {
  const target = clean(body.target);
  const situation = clean(body.situation) || undefined;
  if (body.kind === "write") {
    const text = clean(body.text, 1200);
    return body.context === "vocab" && target && text ? { kind: "write", context: "vocab", target, text, situation } : null;
  }
  const context = body.context === "speak" ? "speak" : body.context === "shadow" ? "shadow" : null;
  if (!context || !target) return null;
  if (body.kind === "voice") {
    const heard = clean(body.heard);
    return heard ? { kind: "voice", context, target, heard, situation } : null;
  }
  if (body.kind === "question") {
    const question = clean(body.question, 400);
    return question ? { kind: "question", context, target, question, situation } : null;
  }
  return null;
}

/** One voice correction or one question about a sentence. Short, non-streamed, with its own daily limit. */
export async function handleCoach(req: CoachRequest & { input: CoachInput }): Promise<CoachResult> {
  if (!isChatConfigured()) return { type: "not_configured" };
  const usage = await getUsage(req.sessionId, req.ipHash, "coach");
  if (usage.remaining <= 0) return { type: "limited", usage };

  const store = chatStore();
  const i = req.input;
  const asked = i.kind === "voice" ? `[voice:${i.context}] ${i.heard}` : i.kind === "write" ? `[write:vocab] ${i.text}` : `[question:${i.context}] ${i.question}`;
  if (store) {
    const { error } = await store.from("chat_messages").insert({ session_id: req.sessionId, ip_hash: req.ipHash, user_id: req.userId, locale: req.locale, role: "user", content: asked, mode: "coach" });
    if (error) console.error("[coach] failed to log:", error.message);
  }
  countQuestionInMemory(req.sessionId, req.ipHash, "coach");
  const after: Usage = { ...usage, used: usage.used + 1, remaining: usage.remaining - 1 };
  const model = await modelFor("coach");

  try {
    const res = await anthropic().messages.create({
      model,
      max_tokens: i.kind === "write" ? 4000 : chatConfig.maxShortOutputTokens,
      output_config: { effort: "low" },
      system: coachPrompt(req.input, req.locale),
      messages: [{ role: "user", content: i.kind === "voice" ? i.heard : i.kind === "write" ? i.text : i.question }],
    });
    const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
    await recordAiUsage({ mode: "coach", model, usage: res.usage, userId: req.userId, sessionId: req.sessionId, ok: !!text });
    if (!text) return { type: "failed" };
    if (i.kind === "question") return { type: "answer", text, usage: after };
    const feedback = parseFeedback(text);
    return feedback ? { type: "voice", feedback, usage: after } : { type: "failed" };
  } catch (error) {
    noteAiFailure(error);
    await recordAiUsage({ mode: "coach", model, usage: null, userId: req.userId, sessionId: req.sessionId, ok: false });
    if (error instanceof Anthropic.APIError) console.error(`[coach] API error ${error.status}: ${error.message}`);
    else console.error("[coach] failed:", error);
    return { type: "failed" };
  }
}
