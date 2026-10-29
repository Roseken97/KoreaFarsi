import type { LogContext, LogLevel, LogCategory, LoggerConfig } from "./types";

const CONFIG: LoggerConfig = {
  isDevelopment: process.env.NODE_ENV === "development",
  enableConsole: true,
  enableRemote: process.env.LOG_REMOTE === "true",
  remoteEndpoint: process.env.LOG_ENDPOINT,
  batchSize: 20,
  flushInterval: 10000, // 10 seconds
};

let logBuffer: LogContext[] = [];

function formatTimestamp(): string {
  return new Date().toISOString();
}

async function flushLogs(): Promise<void> {
  if (logBuffer.length === 0 || !CONFIG.enableRemote || !CONFIG.remoteEndpoint) return;

  const logsToSend = [...logBuffer];
  logBuffer = [];

  try {
    await fetch(CONFIG.remoteEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ logs: logsToSend, source: "server" }),
    }).catch((err) => {
      if (CONFIG.isDevelopment) console.warn("[ServerLogger] Failed to send logs", err.message);
    });
  } catch {
    // Silently fail
  }
}

function createLogEntry(
  level: LogLevel,
  category: LogCategory,
  message: string,
  data?: Record<string, unknown>,
  error?: Error
): LogContext {
  return {
    timestamp: formatTimestamp(),
    level,
    category,
    message,
    ...(data && { data }),
    ...(error && {
      error: {
        message: error.message,
        code: (error as Error & { code?: string }).code,
        stack: CONFIG.isDevelopment ? error.stack : undefined,
      },
    }),
  };
}

function consoleLog(context: LogContext): void {
  if (!CONFIG.enableConsole) return;

  const prefix = `[${context.timestamp}] [${context.level.toUpperCase()}] [${context.category}]`;
  const dataStr = context.data ? ` ${JSON.stringify(context.data)}` : "";
  const errorStr = context.error ? ` ERROR: ${context.error.message}` : "";

  switch (context.level) {
    case "debug":
      if (CONFIG.isDevelopment) console.debug(`${prefix} ${context.message}${dataStr}${errorStr}`);
      break;
    case "info":
      console.info(`${prefix} ${context.message}${dataStr}${errorStr}`);
      break;
    case "warn":
      console.warn(`${prefix} ${context.message}${dataStr}${errorStr}`);
      break;
    case "error":
      console.error(`${prefix} ${context.message}${dataStr}${errorStr}`);
      break;
  }
}

function log(
  level: LogLevel,
  category: LogCategory,
  message: string,
  data?: Record<string, unknown>,
  error?: Error
): void {
  const context = createLogEntry(level, category, message, data, error);
  consoleLog(context);

  if (CONFIG.enableRemote) {
    logBuffer.push(context);
    if (logBuffer.length >= CONFIG.batchSize) {
      flushLogs();
    }
  }
}

// Auto-flush on process exit
if (typeof process !== "undefined") {
  process.on("exit", () => {
    flushLogs();
  });
}

export const serverLogger = {
  // Auth
  authDebug: (message: string, data?: Record<string, unknown>) => log("debug", "AUTH", message, data),
  authInfo: (message: string, data?: Record<string, unknown>) => log("info", "AUTH", message, data),
  authWarn: (message: string, data?: Record<string, unknown>) => log("warn", "AUTH", message, data),
  authError: (message: string, data?: Record<string, unknown>, error?: Error) => log("error", "AUTH", message, data, error),

  // Profile
  profileDebug: (message: string, data?: Record<string, unknown>) => log("debug", "PROFILE", message, data),
  profileInfo: (message: string, data?: Record<string, unknown>) => log("info", "PROFILE", message, data),
  profileWarn: (message: string, data?: Record<string, unknown>) => log("warn", "PROFILE", message, data),
  profileError: (message: string, data?: Record<string, unknown>, error?: Error) => log("error", "PROFILE", message, data, error),

  // Planner
  plannerDebug: (message: string, data?: Record<string, unknown>) => log("debug", "PLANNER", message, data),
  plannerInfo: (message: string, data?: Record<string, unknown>) => log("info", "PLANNER", message, data),
  plannerWarn: (message: string, data?: Record<string, unknown>) => log("warn", "PLANNER", message, data),
  plannerError: (message: string, data?: Record<string, unknown>, error?: Error) => log("error", "PLANNER", message, data, error),

  // Database
  dbDebug: (message: string, data?: Record<string, unknown>) => log("debug", "DB", message, data),
  dbInfo: (message: string, data?: Record<string, unknown>) => log("info", "DB", message, data),
  dbWarn: (message: string, data?: Record<string, unknown>) => log("warn", "DB", message, data),
  dbError: (message: string, data?: Record<string, unknown>, error?: Error) => log("error", "DB", message, data, error),

  // API
  apiDebug: (message: string, data?: Record<string, unknown>) => log("debug", "API", message, data),
  apiInfo: (message: string, data?: Record<string, unknown>) => log("info", "API", message, data),
  apiWarn: (message: string, data?: Record<string, unknown>) => log("warn", "API", message, data),
  apiError: (message: string, data?: Record<string, unknown>, error?: Error) => log("error", "API", message, data, error),

  // Performance
  perfDebug: (message: string, data?: Record<string, unknown>) => log("debug", "PERF", message, data),
  perfInfo: (message: string, data?: Record<string, unknown>) => log("info", "PERF", message, data),
  perfWarn: (message: string, data?: Record<string, unknown>) => log("warn", "PERF", message, data),
  perfError: (message: string, data?: Record<string, unknown>, error?: Error) => log("error", "PERF", message, data, error),

  // User actions
  userDebug: (message: string, data?: Record<string, unknown>) => log("debug", "USER", message, data),
  userInfo: (message: string, data?: Record<string, unknown>) => log("info", "USER", message, data),
  userWarn: (message: string, data?: Record<string, unknown>) => log("warn", "USER", message, data),
  userError: (message: string, data?: Record<string, unknown>, error?: Error) => log("error", "USER", message, data, error),

  // Generic
  debug: (category: LogCategory, message: string, data?: Record<string, unknown>) => log("debug", category, message, data),
  info: (category: LogCategory, message: string, data?: Record<string, unknown>) => log("info", category, message, data),
  warn: (category: LogCategory, message: string, data?: Record<string, unknown>) => log("warn", category, message, data),
  error: (category: LogCategory, message: string, data?: Record<string, unknown>, error?: Error) => log("error", category, message, data, error),

  // Utilities
  time: (label: string): (() => void) => {
    const start = performance.now();
    return () => {
      const duration = performance.now() - start;
      serverLogger.perfInfo(`Timing: ${label}`, { duration: Math.round(duration) });
    };
  },

  flush: flushLogs,
};
