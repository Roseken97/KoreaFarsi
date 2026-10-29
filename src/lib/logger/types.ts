export type LogLevel = "debug" | "info" | "warn" | "error";

export type LogCategory = "AUTH" | "PROFILE" | "PLANNER" | "DB" | "API" | "PERF" | "USER";

export interface LogContext {
  timestamp: string;
  level: LogLevel;
  category: LogCategory;
  message: string;
  data?: Record<string, unknown>;
  userId?: string;
  sessionId?: string;
  duration?: number; // milliseconds
  error?: {
    message: string;
    code?: string;
    stack?: string;
  };
}

export interface LoggerConfig {
  isDevelopment: boolean;
  enableConsole: boolean;
  enableRemote: boolean;
  remoteEndpoint?: string;
  batchSize: number;
  flushInterval: number;
}
