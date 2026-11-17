import { sectionBlock } from "@/lib/locks/server";
import { cookies, headers } from "next/headers";
import { aiReady } from "@/lib/ai/status";
import { handleCoach, hashIp, readCoachInput } from "@/lib/chat-agent";
import { getLocale } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/supabase/server";

/** Voice correction / one question about a sentence, for Speaking and Shadowing only. Signed-in learners only. */
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Whether the coach (and the other AI helpers) can run now; the UI hides its AI buttons until it can. */
export async function GET() {
  return json({ ready: await aiReady() });
}

export async function POST(request: Request) {
  if (!(await aiReady())) return json({ error: "not_configured" }, 503);
  if ((await sectionBlock("ai-hub"))?.admin === false) return json({ error: "locked" }, 423);
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid" }, 400);
  }
  const user = await getCurrentUser();
  if (!user) return json({ error: "auth" }, 401);
  const input = readCoachInput(body);
  if (!input) return json({ error: "invalid" }, 400);

  const [locale, cookieStore, h] = await Promise.all([getLocale(), cookies(), headers()]);
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  const sessionId = cookieStore.get("kf_chat_sid")?.value || user.id;

  try {
    const r = await handleCoach({ sessionId, ipHash: hashIp(ip), userId: user.id, locale, input });
    switch (r.type) {
      case "not_configured": return json({ error: "not_configured" }, 503);
      case "invalid": return json({ error: "invalid" }, 400);
      case "limited": return json({ error: "limit", ...r.usage }, 429);
      case "failed": return json({ error: "failed" }, 502);
      case "voice": return json({ kind: "voice", feedback: r.feedback, remaining: r.usage.remaining });
      case "answer": return json({ kind: "answer", text: r.text, remaining: r.usage.remaining });
    }
  } catch (e) {
    console.error("[api/coach]", e);
    return json({ error: "server" }, 500);
  }
}
