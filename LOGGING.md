# Logging System

## Overview

A comprehensive, production-ready logging system for debugging and monitoring:
- **Client-side logs** with session tracking and batching
- **Server-side logs** with automatic flushing
- **Remote logging** capability with API endpoint
- **Performance monitoring** with timing utilities
- **Error tracking** with stack traces in development
- **Extensible** for integration with external services (Sentry, LogRocket, Datadog)

## Architecture

```
┌─────────────────────────────────────────┐
│         Client Components               │
│  (React/Browser - "use client")         │
│         ↓                               │
│    logger (client.ts)                   │
│    - Session tracking                   │
│    - Log batching (10 logs/batch)       │
│    - Auto-flush (5sec timeout)          │
│         ↓                               │
│    /api/logs (POST)                     │
│                                         │
├─────────────────────────────────────────┤
│     Server Components & Functions       │
│  (Next.js Server/Node - default)        │
│         ↓                               │
│    serverLogger (server.ts)             │
│    - Larger batch size (20 logs)        │
│    - Longer flush interval (10sec)      │
│    - Auto-flush on process exit         │
│         ↓                               │
│    /api/logs (POST) or External Service │
└─────────────────────────────────────────┘
```

## Installation

The logger system is already integrated. Configure environment variables in `.env.local`:

```bash
# Enable remote logging
NEXT_PUBLIC_LOG_REMOTE=true
NEXT_PUBLIC_LOG_ENDPOINT=http://localhost:3000/api/logs

LOG_REMOTE=true
LOG_ENDPOINT=http://localhost:3000/api/logs
```

## Usage

### Client-Side (React Components)

```typescript
"use client";
import { logger } from "@/lib/logger";

export function MyComponent() {
  const handleClick = async () => {
    logger.userInfo("Button clicked", { buttonId: "submit" });
    
    try {
      const endTimer = logger.time("API call");
      const response = await fetch("/api/data");
      endTimer();
    } catch (error) {
      logger.apiError("API call failed", { url: "/api/data" }, error as Error);
    }
  };

  return <button onClick={handleClick}>Click me</button>;
}
```

### Server-Side (Server Components & API Routes)

```typescript
import { serverLogger } from "@/lib/logger/server";

export async function getProfile(userId: string) {
  serverLogger.profileDebug("Fetching profile", { userId });

  try {
    const data = await db.profiles.get(userId);
    serverLogger.profileInfo("Profile fetched successfully", { userId });
    return data;
  } catch (error) {
    serverLogger.profileError("Failed to fetch profile", { userId }, error as Error);
    throw error;
  }
}
```

## Logger Methods

### Category-Specific Methods

```typescript
// Auth operations
logger.authDebug(message, data);
logger.authInfo(message, data);
logger.authWarn(message, data);
logger.authError(message, data, error);

// Profile operations
logger.profileDebug(message, data);
logger.profileInfo(message, data);
logger.profileWarn(message, data);
logger.profileError(message, data, error);

// Planner operations
logger.plannerDebug(message, data);
logger.plannerInfo(message, data);
logger.plannerWarn(message, data);
logger.plannerError(message, data, error);

// Database operations
logger.dbDebug(message, data);
logger.dbInfo(message, data);
logger.dbWarn(message, data);
logger.dbError(message, data, error);

// API operations
logger.apiDebug(message, data);
logger.apiInfo(message, data);
logger.apiWarn(message, data);
logger.apiError(message, data, error);

// Performance monitoring
logger.perfDebug(message, data);
logger.perfInfo(message, data);
logger.perfWarn(message, data);
logger.perfError(message, data, error);

// User actions
logger.userDebug(message, data);
logger.userInfo(message, data);
logger.userWarn(message, data);
logger.userError(message, data, error);
```

### Generic Methods

```typescript
logger.debug(category, message, data);
logger.info(category, message, data);
logger.warn(category, message, data);
logger.error(category, message, data, error);
```

### Utilities

```typescript
// Performance timing
const endTimer = logger.time("Operation name");
// ... do something ...
endTimer(); // Logs: "Timing: Operation name" with duration

// Manual flush (client-side)
await logger.flush();
```

## Log Format

```
[ISO_TIMESTAMP] [LEVEL] [CATEGORY] message {"key": "value"}
```

Examples:
```
[2024-10-05T12:30:45.123Z] [DEBUG] [PROFILE] Profile update started {"userId": "user123", "nameLength": 10, "avatarKey": "avatar-01"}
[2024-10-05T12:30:46.456Z] [ERROR] [DB] Failed to update profile {"error": "Connection timeout"}
[2024-10-05T12:30:46.789Z] [INFO] [PERF] Timing: API call {"duration": 1234}
```

## Log Levels

- **debug**: Development only (NODE_ENV === "development")
- **info**: General information and success cases
- **warn**: Warning conditions that should be investigated
- **error**: Error conditions requiring immediate attention (includes stack trace)

## Where Logs Are Currently Added

### Implemented
- `src/lib/profile.ts` - User profile fetching with full error tracking
- `src/app/(app)/account/profile/ProfileForm.tsx` - Profile updates with error handling
- `src/app/api/logs/route.ts` - Log collection endpoint

### Ready to Add More
- Authentication flows
- API endpoints
- Database queries
- Planner operations
- User interactions

## Configuration

### Environment Variables

```bash
# Client-side (visible in browser)
NEXT_PUBLIC_LOG_REMOTE=false         # Enable remote logging
NEXT_PUBLIC_LOG_ENDPOINT=...         # Where to send logs

# Server-side (kept secret)
LOG_REMOTE=false                     # Enable remote logging
LOG_ENDPOINT=...                     # Where to send logs

# External services (optional)
LOG_SERVICE=sentry|logrocket|datadog
SENTRY_DSN=...
LOGROCKET_ID=...
DATADOG_API_KEY=...
```

## Advanced Features

### Performance Monitoring

```typescript
const timer = logger.time("Database query");
const results = await db.query(...);
timer();
// Logs: "[TIME] [PERF] Timing: Database query" with duration
```

### Session Tracking

Every log includes a session ID that persists for the client session:
```
sessionId: "sess_1728130245000_abc123xyz"
```

### Batching & Buffering

- **Client**: Batches 10 logs or flushes every 5 seconds
- **Server**: Batches 20 logs or flushes every 10 seconds
- Reduces network overhead and improves performance

### Error Stack Traces

Development mode includes full stack traces:
```typescript
logger.error("Failed operation", {...}, new Error("Details"));
// Development: Stack trace included
// Production: Only error message (security)
```

## Integration with External Services

### Sentry (Error Tracking)

```typescript
// In .env.local
LOG_SERVICE=sentry
SENTRY_DSN=https://xxx@sentry.io/xxx

// In logs API route - add:
if (process.env.LOG_SERVICE === "sentry") {
  logs.forEach(log => {
    if (log.level === "error") {
      Sentry.captureMessage(log.message, "error");
    }
  });
}
```

### LogRocket (Session Replay)

```typescript
// In .env.local
LOG_SERVICE=logrocket
LOGROCKET_ID=xxx

// In client logger - extend with:
if (process.env.NEXT_PUBLIC_LOG_SERVICE === "logrocket") {
  LogRocket.log(message);
}
```

### Custom Integration

Extend `/api/logs` route to send logs to your own backend:

```typescript
// POST /api/logs receives:
{
  logs: [...],
  source: "client" | "server"
}

// Forward to your analytics service
```

## Debugging Tips

1. **Browser Console**: Client logs appear in DevTools Console
2. **Terminal**: Server logs appear in Next.js terminal
3. **Session ID**: Look for same `sessionId` across related logs
4. **User ID**: Track `userId` in logs to follow user-specific issues
5. **Timing**: Use `logger.time()` to find performance bottlenecks
6. **Error Context**: Error logs include full error object in development

## Best Practices

1. **Always use the right level**: debug, info, warn, error
2. **Include context**: Pass relevant data in the second argument
3. **Catch & log errors**: `catch (err) { logger.error(..., err as Error); }`
4. **Don't log sensitive data**: No passwords, tokens, or PII
5. **Use timing for perf**: `logger.time()` for critical operations
6. **Check logs in dev**: Make it a habit to check browser/terminal logs

## File Structure

```
src/lib/logger/
├── index.ts          # Exports
├── types.ts          # Type definitions
├── client.ts         # Client-side logger ("use client")
└── server.ts         # Server-side logger (default)

src/app/api/logs/
└── route.ts          # Log collection endpoint

src/lib/logger.ts     # Backwards compatibility re-export
```
