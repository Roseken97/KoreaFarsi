import { createHmac } from "node:crypto";

const PROCESS_URL = "https://apigw.vardast.chat/uaa/public/messenger/api/chat/public/process";
const NO_MATCH = "KF_NO_MATCH";
const PROCESS_TIMEOUT_MS = 12_000;

export function isVardastConfigured(): boolean {
  return Boolean(process.env.VARDAST_API_KEY?.trim() && process.env.VARDAST_CHANNEL_ID?.trim());
}

export async function findVardastAnswer(
  question: string,
  mode: "ask" | "grammar",
  visitorId: string,
): Promise<string | null> {
  const apiKey = process.env.VARDAST_API_KEY?.trim();
  const channelId = process.env.VARDAST_CHANNEL_ID?.trim();
  const assistantId = process.env.VARDAST_ASSISTANT_ID?.trim();
  if (!apiKey || !channelId) return null;

  const contactId = createHmac("sha256", apiKey)
    .update(`koreafarsi:${mode}:${visitorId}`)
    .digest("hex");

  try {
    const response = await fetch(PROCESS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-Key": apiKey },
      body: JSON.stringify({
        message: question,
        channel_id: channelId,
        contact_id: contactId,
        ...(assistantId ? { assistant_id: assistantId } : {}),
      }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(PROCESS_TIMEOUT_MS),
    });
    if (!response.ok) {
      console.warn("[vardast] process request failed", response.status);
      return null;
    }
    const result = await response.json();
    if (result?.status === "error" || typeof result?.response !== "string") {
      console.warn("[vardast] did not return a chat answer");
      return null;
    }
    const answer = result.response.trim();
    const prepared = answer && answer !== NO_MATCH ? answer : null;
    if (process.env.VERCEL_ENV === "preview") {
      console.info(`[vardast] ${mode}: ${prepared ? "answer returned" : "no matching answer"}`);
    }
    return prepared;
  } catch (error) {
    const reason = error instanceof Error && error.name === "TimeoutError"
      ? "timed out"
      : error instanceof SyntaxError ? "returned invalid JSON" : "could not connect";
    console.warn(`[vardast] process request ${reason}`);
    return null;
  }
}
