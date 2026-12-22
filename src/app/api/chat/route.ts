import { sectionBlock } from "@/lib/locks/server";
import { cookies, headers } from "next/headers";
import { CONTACT } from "@/config/contact";
import { aiReady } from "@/lib/ai/status";
import { getChatUsage, handleChat, hashIp } from "@/lib/chat-agent";
import { getCreditState } from "@/lib/chat-agent/credits";
import { isVardastConfigured } from "@/lib/chat-agent/vardast";
import { getLocale } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/supabase/server";

/** Thin HTTP layer over lib/chat-agent (PROJECT_BRIEF §4b). */

const SESSION_COOKIE = "kf_chat_sid";

async function visitor() {
  const cookieStore = await cookies();
  let sessionId = cookieStore.get(SESSION_COOKIE)?.value;
  if (!sessionId || !/^[0-9a-f-]{36}$/.test(sessionId)) {
    sessionId = crypto.randomUUID();
    cookieStore.set(SESSION_COOKIE, sessionId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  return { sessionId, ipHash: hashIp(ip) };
}

function contactLine() {
  const parts = [
    CONTACT.instagram && `Instagram @${CONTACT.instagram}`,
    CONTACT.telegram && `Telegram @${CONTACT.telegram}`,
    CONTACT.email && `email ${CONTACT.email}`,
  ].filter(Boolean);
  return parts.length
    ? `KoreaFarsi contact: ${parts.join(", ")}.`
    : "Point them to the Help & Support section of the app for contact details.";
}

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

function modeReady(mode: "ask" | "talk" | "grammar" | "writing") {
  return ((mode === "ask" || mode === "grammar") && isVardastConfigured()) || aiReady();
}

export async function GET(request: Request) {
  const m = new URL(request.url).searchParams.get("mode");
  const chatMode = m === "talk" || m === "grammar" || m === "writing" ? m : "ask";
  if (!(await modeReady(chatMode))) return json({ configured: false });
  const { sessionId, ipHash } = await visitor();
  const [usage, user] = await Promise.all([
    getChatUsage(sessionId, ipHash, chatMode),
    getCurrentUser(),
  ]);
  const credits = await getCreditState(user?.id ?? null);
  const displayedUsage = chatMode === "ask" || chatMode === "grammar"
    ? user
      ? { used: credits.dailyPublicChatUsed, limit: 20, remaining: credits.dailyPublicChatRemaining }
      : { used: usage.used, limit: usage.limit, remaining: usage.remaining }
    : usage;
  return json({ configured: true, ...displayedUsage, freeRemaining: credits.freeRemaining, tokenBalance: credits.tokenBalance, miniTrial: credits.miniTrial, dailyPublicChatRemaining: chatMode === "ask" || chatMode === "grammar" ? displayedUsage.remaining : credits.dailyPublicChatRemaining });
}

export async function POST(request: Request) {
  let body: { question?: unknown; history?: unknown; mode?: unknown; level?: unknown; topic?: unknown; requestId?: unknown; writingQuestion?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid" }, 400);
  }

  // Locked from Admin → Section locks: learners get "locked"; admins can still try it.
  const requestedMode = body.mode === "talk" || body.mode === "grammar" || body.mode === "writing" ? body.mode : "ask";
  if (!(await modeReady(requestedMode))) return json({ error: "not_configured" }, 503);
  const section = requestedMode === "talk" ? "ai-speak" : requestedMode === "grammar" ? "ai-grammar" : requestedMode === "writing" ? "ai-writing" : "ai-chat";
  if ((await sectionBlock(section))?.admin === false) return json({ error: "locked" }, 423);
  const [{ sessionId, ipHash }, user, locale] = await Promise.all([visitor(), getCurrentUser(), getLocale()]);

  try {
    const result = await handleChat({
      sessionId,
      ipHash,
      userId: user?.id ?? null,
      locale,
      question: typeof body.question === "string" ? body.question : "",
      history: Array.isArray(body.history) ? body.history : [],
      contactLine: contactLine(),
      mode: requestedMode,
      level: typeof body.level === "string" ? body.level : undefined,
      topic: typeof body.topic === "string" ? body.topic : undefined,
      requestId: typeof body.requestId === "string" ? body.requestId : undefined,
      writingQuestion: body.writingQuestion === "54" ? "54" : "53",
    });

    switch (result.type) {
      case "not_configured":
        return json({ error: "not_configured" }, 503);
      case "invalid":
        return json({ error: "invalid" }, 400);
      case "limited":
        return json({ error: "limit", ...result.usage, trialExhausted: result.trialExhausted ?? false, dailyLimit: result.dailyLimit ?? false }, 429);
      case "stream":
        return new Response(result.stream, {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Chat-Remaining": String(result.usage.remaining),
            "X-Chat-Limit": String(result.usage.limit),
          },
        });
    }
  } catch (error) {
    console.error("[api/chat]", error);
    return json({ error: "server" }, 500);
  }
}
