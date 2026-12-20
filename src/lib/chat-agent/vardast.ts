import { createHmac } from "node:crypto";

const PROCESS_URL = "https://apigw.vardast.chat/uaa/public/messenger/api/chat/public/process";
const NO_MATCH = "KF_NO_MATCH";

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
  if (!apiKey || !channelId) return null;

  const contactId = createHmac("sha256", apiKey)
    .update(`koreafarsi:${mode}:${visitorId}`)
    .digest("hex");

  try {
    const response = await fetch(PROCESS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-Key": apiKey },
      body: JSON.stringify({ message: question, channel_id: channelId, contact_id: contactId }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(6500),
    });
    if (!response.ok) {
      console.warn("[vardast] process request failed", response.status);
      return null;
    }
    const result = await response.json();
    if (result?.status === "error" || typeof result?.response !== "string") return null;
    const answer = result.response.trim();
    return answer && answer !== NO_MATCH ? answer : null;
  } catch {
    console.warn("[vardast] process request unavailable");
    return null;
  }
}
