import { serverLogger } from "@/lib/logger/server";
import type { LogContext } from "@/lib/logger/types";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { logs, source } = body;

    if (!Array.isArray(logs)) {
      return Response.json({ error: "Invalid logs format" }, { status: 400 });
    }

    // Log to console/external service
    logs.forEach((log: LogContext) => {
      const context = `[${log.timestamp}] [${log.level.toUpperCase()}] [${log.category}] (${source})`;
      const message = `${context} ${log.message}`;
      const data = log.data ? JSON.stringify(log.data) : "";

      switch (log.level) {
        case "debug":
          if (process.env.NODE_ENV === "development") console.debug(message, data);
          break;
        case "info":
          console.info(message, data);
          break;
        case "warn":
          console.warn(message, data);
          break;
        case "error":
          console.error(message, data);
          if (log.error?.stack) console.error(log.error.stack);
          break;
      }
    });

    // TODO: Send to external logging service (Sentry, LogRocket, etc.)
    // if (process.env.LOG_SERVICE === "sentry") {
    //   logs.forEach(log => {
    //     Sentry.captureMessage(log.message, log.level);
    //   });
    // }

    return Response.json({ success: true, count: logs.length });
  } catch (error) {
    serverLogger.apiError("Failed to process logs", {}, error as Error);
    return Response.json({ error: "Failed to process logs" }, { status: 500 });
  }
}
