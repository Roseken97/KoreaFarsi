"use client";

import type { LogContext, LogLevel, LogCategory, LoggerConfig } from "./types";

const CONFIG: LoggerConfig = {
  isDevelopment: process.env.NODE_ENV === "development",
  enableConsole: true,
  enableRemote: process.env.NEXT_PUBLIC_LOG_REMOTE === "true",
  remoteEndpoint: process.env.NEXT_PUBLIC_LOG_ENDPOINT,
  batchSize: 10,
  flushInterval: 5000, // 5 seconds
};

let logBuffer: LogContext[] = [];
let flushTimer: NodeJS.Timeout | null = null;

function formatTimestamp(): string {
  return new Date().toISOString();
}

function getSessionId(): string {
  if (typeof window === "undefined") return "";
  let sessionId = sessionStorage.getItem("log_session_id");
  if (!sessionId) {
    sessionId = `sess_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    sessionStorage.setItem("log_session_id", sessionId);
  }
  return sessionId;
}

async function flushLogs(): Promise<void> {
  if (logBuffer.length === 0 || !CONFIG.enableRemote || !CONFIG.remoteEndpoint) return;

  const logsToSend = [...logBuffer];
  logBuffer = [];

  try {
    await fetch(CONFIG.remoteEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ logs: logsToSend }),
    }).catch(() => {
      // Silent fail - don't break app if logging fails
      if (CONFIG.isDevelopment) console.warn("[Logger] Failed to send logs to remote");
    });
  } catch {
    // Silently fail
  }
}

function scheduleFlush(): void {
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = setTimeout(() => flushLogs(), CONFIG.flushInterval);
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
    sessionId: getSessionId(),
    ...(data && { data }),
    ...(error && {
      error: {
        message: error.message,
        stack: error.stack,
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
    } else {
      scheduleFlush();
    }
  }
}

export const logger = {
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
      logger.perfInfo(`Timing: ${label}`, { duration: Math.round(duration) });
    };
  },

  flush: flushLogs,
};
