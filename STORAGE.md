# Storage Management System

## Overview

A comprehensive storage monitoring system for managing project resources:
- **Real-time usage tracking** of database, files, and users
- **Visual indicators** with progress bars and status colors
- **Detailed breakdown** by category and file type
- **Warnings** when approaching limits
- **Admin dashboard** at `/admin/storage`

## Architecture

```
┌─────────────────────────────────────┐
│   Admin Storage Dashboard           │
│   /admin/storage                    │
│         ↓                           │
│   StorageIndicator Component        │
│   (Client-side display)             │
│         ↓                           │
├─────────────────────────────────────┤
│   Storage Statistics Functions      │
│   getStorageStats()                 │
│   getDatabaseStats()                │
│   getFileStats()                    │
│   getAuthStats()                    │
│         ↓                           │
├─────────────────────────────────────┤
│   Supabase APIs                     │
│   - Database queries                │
│   - Storage buckets                 │
│   - User counts                     │
└─────────────────────────────────────┘
```

## Features

### 1. Storage Indicator Component

**Location:** `src/components/admin/StorageIndicator.tsx`

Visual widget showing:
- ✅ Total storage usage percentage
- ✅ Collapsible breakdown by category
- ✅ Color-coded status (excellent → critical)
- ✅ Real-time warnings
- ✅ Human-readable file sizes

```typescript
<StorageIndicator stats={stats} warnings={warnings} />
```

### 2. Storage Statistics

**Location:** `src/lib/storage/stats.ts`

Functions for gathering data:

```typescript
// Get database table sizes and row counts
await getDatabaseStats();

// Get file storage statistics
await getFileStats();

// Get user count
await getAuthStats();

// Calculate overall statistics
const stats = await getStorageStats("pro");

// Generate warnings
const warnings = getStorageWarnings(stats);

// Format bytes to human readable
formatBytes(1024000); // "1000 KB"
```

### 3. Admin Dashboard

**Location:** `/admin/storage`

Comprehensive dashboard showing:
- 📊 Overall storage usage with indicator
- 📈 Database statistics (tables, rows, size)
- 📁 File storage breakdown (types, largest files)
- ⚠️ Warnings and recommendations
- 🎯 Performance insights

## Usage

### Display in Admin Panel

```typescript
import { getStorageStats, getStorageWarnings } from "@/lib/storage/stats";
import { StorageIndicator } from "@/components/admin/StorageIndicator";

export default async function AdminPage() {
  const stats = await getStorageStats("pro");
  const warnings = getStorageWarnings(stats);

  return <StorageIndicator stats={stats} warnings={warnings} />;
}
```

### Get Raw Statistics

```typescript
import { getDatabaseStats, getFileStats } from "@/lib/storage/stats";

const dbStats = await getDatabaseStats();
console.log(dbStats.tables); // Array of table stats
console.log(dbStats.totalSize); // Total in bytes

const fileStats = await getFileStats();
console.log(fileStats.largestFiles); // Top 10 files
console.log(fileStats.byType); // Breakdown by file extension
```

## Storage Limits

### Free Plan
- **Database**: 500 MB
- **Files**: 1 GB
- **Users**: 100,000

### Pro Plan
- **Database**: 8 GB
- **Files**: 100 GB
- **Users**: 1,000,000

Configure in `src/lib/storage/types.ts`:

```typescript
export const STORAGE_LIMITS = {
  database: {
    free: 500 * 1024 * 1024,
    pro: 8 * 1024 * 1024 * 1024,
  },
  // ...
};
```

## Color Coding

| Status | Percentage | Color | Meaning |
|--------|-----------|-------|---------|
| Excellent | 0-50% | Teal | Plenty of space |
| Good | 50-70% | Yellow | Monitor usage |
| Warning | 70-90% | Orange | Plan cleanup |
| Critical | 90%+ | Red | Immediate action needed |

## Types

### StorageStats
```typescript
interface StorageStats {
  total: {
    used: number;      // bytes
    limit: number;     // bytes
    percentage: number; // 0-100
  };
  breakdown: StorageUsage[]; // Per category
  lastUpdated: string; // ISO timestamp
}
```

### StorageUsage
```typescript
interface StorageUsage {
  category: "database" | "files" | "auth" | "functions";
  name: string;
  used: number;
  limit: number;
  percentage: number;
  trend?: "up" | "down" | "stable";
}
```

### StorageWarning
```typescript
interface StorageWarning {
  level: "info" | "warning" | "critical";
  message: string;
  category: string;
  percentage: number;
}
```

## Implementation Details

### Database Statistics

Uses Supabase RPC to get table information:
- Table names
- Row counts
- Storage size per table
- Sorted by size

**Note**: Requires `get_table_stats` RPC function in Supabase. Create with:

```sql
CREATE OR REPLACE FUNCTION get_table_stats()
RETURNS TABLE (
  table_name TEXT,
  row_count BIGINT,
  total_bytes BIGINT
) AS $$
SELECT
  schemaname || '.' || tablename,
  n_live_tup,
  pg_total_relation_size(schemaname||'.'||tablename)
FROM pg_stat_user_tables
$$ LANGUAGE SQL;
```

### File Statistics

Iterates through all storage buckets:
- Lists all files recursively
- Calculates totals by type
- Identifies largest files
- Handles errors gracefully

### Performance

- ✅ Parallel queries with `Promise.all()`
- ✅ Batched file listing (max 1000 per request)
- ✅ Efficient calculations
- ✅ Logging for debugging

## Logging

All storage operations are logged:

```typescript
// Successfully retrieved stats
serverLogger.dbInfo("Storage stats calculated", {
  totalPercentage: 45,
  plan: "pro"
});

// Warning on missing data
serverLogger.dbWarn("Failed to get table stats", {
  error: "Connection timeout"
});

// Error handling
serverLogger.dbError("Error calculating storage stats", {}, error);
```

## Best Practices

1. **Check before uploading**: Check available space before accepting large files
2. **Clean up regularly**: Archive or delete old/unnecessary data
3. **Monitor trends**: Check if usage is growing exponentially
4. **Optimize media**: Compress images and videos before uploading
5. **Database maintenance**: Add indexes to frequently queried tables
6. **User notifications**: Alert users when storage is nearly full

## Future Enhancements

### Planned Features
- [ ] Historical usage trends (charts)
- [ ] Automated cleanup policies
- [ ] Cost calculator based on usage
- [ ] Storage alerts/email notifications
- [ ] Export usage reports
- [ ] Per-user storage quotas
- [ ] Bandwidth monitoring
- [ ] Database query performance stats

### Integration Points
- [ ] Send alerts to Slack/Discord
- [ ] Integrate with billing system
- [ ] Automated backups when space is low
- [ ] Usage API endpoint
- [ ] Storage metrics to analytics

## Troubleshooting

### Stats Not Updating

1. Check Supabase connection
2. Verify RPC function exists
3. Check logs with: `logger.dbDebug()`
4. Ensure proper permissions

### Incorrect File Counts

1. Check bucket permissions
2. Verify recursive listing is enabled
3. Look for errors in server logs

### Missing Database Tables

1. Verify RPC function is created
2. Check if tables exist in Supabase
3. Ensure proper schema permissions

## File Locations

```
src/lib/storage/
├── types.ts              # Type definitions
├── stats.ts              # Statistics functions

src/components/admin/
├── StorageIndicator.tsx  # Visual component

src/app/(app)/admin/storage/
└── page.tsx              # Admin dashboard
```
