import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { anthropic } from "@/lib/chat-agent/anthropic-client";
import { aiState, noteAiFailure } from "@/lib/chat-agent/ai-state";
import { chatConfig, isChatConfigured } from "@/lib/chat-agent/config";

/**
 * Whether the AI features can run right now. Every AI part of the app (chat, conversation, voice coach, vocabulary
 * drafts and corrections) asks this, so they switch themselves on as soon as a working API key is connected and off
 * again if the key stops working (invalid key, no credit) — no code change or redeploy needed.
 *
 * The check is a free key lookup (models.retrieve), remembered for a while; a real request that fails with an
 * account error marks the AI off straight away until the next check.
 */
const OK_FOR = 30 * 60_000;
const OFF_FOR = 5 * 60_000;

export async function aiReady(): Promise<boolean> {
  if (!isChatConfigured()) return false;
  const state = aiState.current;
  if (state && Date.now() - state.at < (state.ok ? OK_FOR : OFF_FOR)) return state.ok;
  let ok = false;
  try {
    await anthropic().models.retrieve(chatConfig.model);
    ok = true;
  } catch (error) {
    // Only an account problem turns the AI off; a passing network error keeps the last answer.
    if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError || error instanceof Anthropic.NotFoundError) ok = false;
    else ok = state?.ok ?? true;
    console.error("[ai] status check:", error instanceof Anthropic.APIError ? `${error.status} ${error.message}` : error);
  }
  aiState.current = { ok, at: Date.now() };
  return ok;
}

export { noteAiFailure };
