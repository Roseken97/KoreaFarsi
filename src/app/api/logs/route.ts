import { serverLogger } from "@/lib/logger/server";
import type { LogContext } from "@/lib/logger/types";

const LEVELS = new Set(["debug", "info", "warn", "error"]);
const MAX_LOGS = 20;
const MAX_BODY = 32_000;
const clip = (v: unknown, n: number) => String(v ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, n);

/**
 * Browser logs → server console. Open to anyone (guests log too), so it's kept from being a free log-spamming
 * endpoint: same-site requests only, a size cap, at most 20 entries per call, known levels only, and every field
 * clipped (and stripped of line breaks, so one entry can't pretend to be several).
 */
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  if ((origin && origin !== new URL(request.url).origin) || (site && site !== "same-origin")) return new Response(null, { status: 403 });
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BODY) return new Response(null, { status: 413 });
  try {
    const text = await request.text();
    if (text.length > MAX_BODY) return new Response(null, { status: 413 });
    const body = JSON.parse(text) as { logs?: unknown; source?: unknown };
    if (!Array.isArray(body.logs)) return Response.json({ error: "Invalid logs format" }, { status: 400 });
    const source = clip(body.source, 40);
    const logs = (body.logs as LogContext[]).slice(0, MAX_LOGS).filter((l) => l && LEVELS.has(l.level));
    for (const log of logs) {
      const message = `[${clip(log.timestamp, 40)}] [${log.level.toUpperCase()}] [${clip(log.category, 40)}] (${source}) ${clip(log.message, 500)}`;
      const data = log.data ? clip(JSON.stringify(log.data), 1000) : "";
      if (log.level === "debug") {
        if (process.env.NODE_ENV === "development") console.debug(message, data);
      } else if (log.level === "info") console.info(message, data);
      else if (log.level === "warn") console.warn(message, data);
      else {
        console.error(message, data);
        if (log.error?.stack) console.error(clip(log.error.stack, 2000));
      }
    }
    return Response.json({ success: true, count: logs.length });
  } catch (error) {
    serverLogger.apiError("Failed to process logs", {}, error as Error);
    return Response.json({ error: "Failed to process logs" }, { status: 400 });
  }
}
