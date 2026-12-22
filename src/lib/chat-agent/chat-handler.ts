import { searchForChat, needsWebSearch, searchContext, searchSources } from "./web-search";
import Anthropic from "@anthropic-ai/sdk";
import { noteAiFailure } from "./ai-state";
import { anthropic } from "./anthropic-client";
import { chatConfig, isChatConfigured } from "./config";
import { loadKnowledge } from "./knowledge-loader";
import { countQuestionInMemory, getUsage, type ChatMode, type Usage } from "./rate-limiter";
import { recordAiUsage } from "./usage";
import { getCreditState, PUBLIC_CHAT_DAILY_LIMIT, recordCreditUsage } from "./credits";
import { modelFor } from "./models";
import { STREAM_ERROR_MARKER } from "./protocol";
import { chatStore } from "./store";
import { buildSystemPrompt, focusedPrompt, isLevel, talkPrompt, type Level } from "./system-prompt";
import type { ChatTurn } from "./types";
import { findVardastAnswer, isVardastConfigured } from "./vardast";
import { finishMiniQuota, reserveMiniQuota, validateWriting, type MiniCapability } from "./mini-plus";

export type ChatRequest = {
  sessionId: string;
  ipHash: string;
  userId: string | null;
  locale: string;
  question: string;
  history: ChatTurn[];
  /** e.g. "Instagram: @koreafarsi, Telegram: @…" — injected by the host app */
  contactLine: string;
  /** "ask" (default) answers from the knowledge sources; "talk" is a topic conversation at a level. */
  mode?: "ask" | "talk" | "grammar" | "writing";
  level?: Level | string;
  topic?: string;
  requestId?: string;
  writingQuestion?: "53" | "54";
};

export type ChatResult =
  | { type: "stream"; stream: ReadableStream<Uint8Array>; usage: Usage }
  | { type: "limited"; usage: Usage; trialExhausted?: boolean; dailyLimit?: boolean }
  | { type: "invalid" }
  | { type: "not_configured" };


/** Keeps only well-formed, alternating turns (starting with the user), newest last, size-capped. */
function sanitizeHistory(history: unknown): ChatTurn[] {
  if (!Array.isArray(history)) return [];
  const turns = history
    .filter(
      (t): t is ChatTurn =>
        (t?.role === "user" || t?.role === "assistant") && typeof t?.content === "string" && t.content.trim() !== "",
    )
    .map((t) => ({ role: t.role, content: t.content.slice(0, chatConfig.maxHistoryMessageChars) }))
    .slice(-chatConfig.maxHistoryMessages);
  const out: ChatTurn[] = [];
  for (const t of turns) {
    if (out.length === 0 && t.role !== "user") continue;
    if (out.length && out[out.length - 1].role === t.role) continue;
    out.push(t);
  }
  // History must end with an assistant turn so the new question follows it.
  if (out.length && out[out.length - 1].role === "user") out.pop();
  return out;
}

async function log(row: { session_id: string; ip_hash: string; user_id: string | null; locale: string; role: ChatTurn["role"]; content: string; mode: ChatMode }) {
  const store = chatStore();
  if (!store) return;
  const { error } = await store.from("chat_messages").insert(row);
  if (error) console.error("[chat-agent] failed to log message:", error.message);
}

export async function handleChat(req: ChatRequest): Promise<ChatResult> {
  const question = req.question?.trim() ?? "";
  const mode: ChatMode = req.mode === "talk" || req.mode === "grammar" || req.mode === "writing" ? req.mode : "ask";
  const maxQuestionChars = mode === "writing" ? chatConfig.maxWritingChars : chatConfig.maxQuestionChars;
  if (!question || question.length > maxQuestionChars) return { type: "invalid" };
  const wantsWeb = mode === "ask" && needsWebSearch(question);
  const tryVardast = !wantsWeb && (mode === "ask" || mode === "grammar") && isVardastConfigured();
  if (!tryVardast && !isChatConfigured()) return { type: "not_configured" };
  // The deployed usage tables currently support the three original chat modes.
  const storedMode = mode === "grammar" || mode === "writing" ? "ask" : mode;
  const level = isLevel(req.level) ? req.level : "beginner";
  const topic = (req.topic ?? "").trim();
  if (mode === "talk" && !topic) return { type: "invalid" };
  const publicChat = mode === "ask" || mode === "grammar";
  const rateUsage = await getUsage(req.sessionId, req.ipHash, storedMode);
  if (rateUsage.remaining <= 0 && !(publicChat && req.userId)) return { type: "limited", usage: rateUsage, dailyLimit: publicChat };
  const credits = await getCreditState(req.userId);
  if (!credits.hasAccess && !publicChat) return { type: "limited", usage: { used: credits.freeUsed, limit: 3, remaining: 0 } };
  const usage: Usage = publicChat
    ? { used: credits.dailyPublicChatUsed, limit: PUBLIC_CHAT_DAILY_LIMIT, remaining: credits.dailyPublicChatRemaining }
    : rateUsage;
  if (usage.remaining <= 0) return { type: "limited", usage, dailyLimit: publicChat };
  const writingQuestion = req.writingQuestion === "54" ? "54" : "53";
  if (mode === "writing" && !validateWriting(question, writingQuestion).accepted) return { type: "invalid" };
  const capability: MiniCapability = mode === "talk" ? "conversation" : mode === "writing" ? (writingQuestion === "54" ? "writing_54" : "writing_53") : "public_chat";
  const miniReservation = req.requestId ? await reserveMiniQuota(req.userId, capability, req.requestId) : { ok: false as const, reason: "legacy" as const };
  if (req.userId && miniReservation.ok === false && !["auth", "legacy", "no_active_plan"].includes(miniReservation.reason)) return { type: "limited", usage: { used: 0, limit: 0, remaining: 0 }, trialExhausted: ["trial_exhausted", "trial_expired", "quota_exhausted"].includes(miniReservation.reason), dailyLimit: miniReservation.reason === "daily_limit" };

  const history = mode === "writing" ? [] : sanitizeHistory(req.history);
  const base = { session_id: req.sessionId, ip_hash: req.ipHash, user_id: req.userId, locale: req.locale, mode: storedMode };

  // Count the question up front so parallel requests can't exceed the limit by much.
  await log({ ...base, role: "user", content: question });
  countQuestionInMemory(req.sessionId, req.ipHash, storedMode);
  const after: Usage = { ...usage, used: usage.used + 1, remaining: usage.remaining - 1 };

  const messages: Anthropic.MessageParam[] = [...history, { role: "user", content: question }];
  const model = await modelFor(storedMode);
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let answer = "";
      let recorded = false;
      try {
        if (tryVardast && (mode === "ask" || mode === "grammar")) {
          const prepared = await findVardastAnswer(question, mode, req.userId ?? req.sessionId);
          if (prepared) {
            answer = prepared;
            controller.enqueue(encoder.encode(answer));
            recorded = true;
            await recordAiUsage({ mode: storedMode, model: "vardast", usage: null, userId: req.userId, sessionId: req.sessionId });
            await recordCreditUsage({ userId: req.userId, mode, model: "vardast", question, usage: null, ok: true });
            if (miniReservation.ok) await finishMiniQuota(miniReservation.reservationId, true);
            return;
          }
        }
        const web = wantsWeb ? await searchForChat(question) : null;
        const { sources } = mode === "ask" ? await loadKnowledge() : { sources: [] };
        const baseSystem = mode === "talk" ? talkPrompt(level, topic, req.locale) : mode === "grammar" || mode === "writing" ? focusedPrompt(mode, req.locale, writingQuestion) : buildSystemPrompt(sources, req.contactLine);
        const response = anthropic().messages.stream({
          model,
          max_tokens: mode === "talk" || mode === "grammar" ? chatConfig.maxShortOutputTokens : chatConfig.maxOutputTokens,
          // Quick replies: little thinking for a conversation turn, a bit more for answering a question.
          output_config: { effort: mode === "talk" || mode === "grammar" ? "low" : "medium" },
          system: web ? [...baseSystem, { type: "text", text: searchContext(web) }] : baseSystem,
          messages,
        });
        for await (const event of response) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            answer += event.delta.text;
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        const final = await response.finalMessage();
        if (web) {
          const extra = searchSources(web);
          answer += extra;
          if (extra) controller.enqueue(encoder.encode(extra));
        }
        recorded = true;
        await recordAiUsage({ mode: storedMode, model, usage: final.usage, userId: req.userId, sessionId: req.sessionId, ok: final.stop_reason !== "refusal" });
        await recordCreditUsage({ userId: req.userId, mode, model, question, usage: final.usage, ok: final.stop_reason !== "refusal" });
        if (miniReservation.ok) await finishMiniQuota(miniReservation.reservationId, final.stop_reason !== "refusal");
        if (final.stop_reason === "refusal" && !answer) throw new Error("refusal");
        if (process.env.NODE_ENV !== "production") {
          const u = final.usage;
          console.info(`[chat-agent] tokens in=${u.input_tokens} cache_read=${u.cache_read_input_tokens ?? 0} cache_write=${u.cache_creation_input_tokens ?? 0} out=${u.output_tokens}`);
        }
      } catch (error) {
        noteAiFailure(error);
        // Failed calls are counted too (no tokens known), so the usage page shows when the provider starts refusing.
        if (!recorded) {
          await recordAiUsage({ mode: storedMode, model, usage: null, userId: req.userId, sessionId: req.sessionId, ok: false });
          await recordCreditUsage({ userId: req.userId, mode, model, question, usage: null, ok: false });
          if (miniReservation.ok) await finishMiniQuota(miniReservation.reservationId, false);
        }
        if (error instanceof Anthropic.RateLimitError) console.error("[chat-agent] Anthropic rate limit");
        else if (error instanceof Anthropic.AuthenticationError) console.error("[chat-agent] invalid ANTHROPIC_API_KEY");
        else if (error instanceof Anthropic.APIConnectionError) console.error("[chat-agent] could not reach the Anthropic API");
        else if (error instanceof Anthropic.APIError) console.error(`[chat-agent] API error ${error.status}: ${error.message}`);
        else console.error("[chat-agent] chat failed:", error);
        controller.enqueue(encoder.encode(STREAM_ERROR_MARKER));
      } finally {
        if (answer) await log({ ...base, role: "assistant", content: answer });
        controller.close();
      }
    },
  });

  return { type: "stream", stream, usage: after };
}

/** Remaining questions today, for showing the counter before the first message. */
export async function getChatUsage(sessionId: string, ipHash: string, mode: ChatMode = "ask") {
  return getUsage(sessionId, ipHash, mode === "grammar" || mode === "writing" ? "ask" : mode);
}
