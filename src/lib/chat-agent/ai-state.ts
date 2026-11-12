import Anthropic from "@anthropic-ai/sdk";

/**
 * Shared memory of whether the AI works, for this server instance. Read by lib/ai/status (aiReady), written there
 * after a key check and here after a real request fails with an account problem (invalid key, no credit).
 */
export const aiState: { current: { ok: boolean; at: number } | null } = { current: null };

export function noteAiFailure(error: unknown) {
  const accountProblem =
    error instanceof Anthropic.AuthenticationError ||
    error instanceof Anthropic.PermissionDeniedError ||
    (error instanceof Anthropic.BadRequestError && /credit|billing|balance/i.test(error.message));
  if (accountProblem) aiState.current = { ok: false, at: Date.now() };
}
