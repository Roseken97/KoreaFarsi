import { createClient } from "@/lib/supabase/server";
import type { DatabaseStats, FileStats, StorageStats, StorageWarning } from "./types";
import { STORAGE_LIMITS } from "./types";
import { serverLogger } from "@/lib/logger/server";

/**
 * Get database table sizes and row counts
 */
export async function getDatabaseStats(): Promise<DatabaseStats> {
  try {
    const supabase = await createClient();

    // Get list of tables
    const { data: tables, error: tablesError } = await supabase.rpc("get_table_stats", {});

    if (tablesError) {
      serverLogger.dbWarn("Failed to get table stats", { error: tablesError.message });
      return { tables: [], totalSize: 0, totalRows: 0 };
    }

    let totalSize = 0;
    let totalRows = 0;

    const tableStats = ((tables ?? []) as { table_name: string; total_bytes: number | null; row_count: number | null }[]).map((table) => {
      const size = table.total_bytes || 0;
      const rows = table.row_count || 0;
      totalSize += size;
      totalRows += rows;

      return {
        name: table.table_name,
        rows,
        size,
      };
    });

    serverLogger.dbDebug("Database stats retrieved", { tableCount: tableStats.length, totalSize });

    return {
      tables: tableStats,
      totalSize,
      totalRows,
    };
  } catch (error) {
    serverLogger.dbError("Error getting database stats", {}, error as Error);
    return { tables: [], totalSize: 0, totalRows: 0 };
  }
}

/**
 * Get storage bucket size and file counts
 */
export async function getFileStats(): Promise<FileStats> {
  try {
    const supabase = await createClient();

    // Get all objects from storage buckets
    const { data: buckets, error: bucketsError } = await supabase.storage.listBuckets();

    if (bucketsError) {
      serverLogger.dbWarn("Failed to list buckets", { error: bucketsError.message });
      return { totalFiles: 0, totalSize: 0, byType: {}, largestFiles: [] };
    }

    let totalSize = 0;
    let totalFiles = 0;
    const byType: Record<string, { count: number; size: number }> = {};
    const allFiles: Array<{ name: string; size: number; path: string }> = [];

    for (const bucket of buckets || []) {
      try {
        const { data: files, error: filesError } = await supabase.storage.from(bucket.name).list("", { limit: 1000 });

        if (filesError) {
          serverLogger.dbWarn(`Failed to list files in bucket ${bucket.name}`, { error: filesError.message });
          continue;
        }

        for (const file of files || []) {
          if (file.metadata) {
            const size = file.metadata.size || 0;
            const ext = file.name.split(".").pop() || "unknown";

            totalSize += size;
            totalFiles += 1;

            byType[ext] = (byType[ext] || { count: 0, size: 0 });
            byType[ext].count += 1;
            byType[ext].size += size;

            allFiles.push({
              name: file.name,
              size,
              path: `${bucket.name}/${file.name}`,
            });
          }
        }
      } catch (err) {
        serverLogger.dbWarn(`Error processing bucket ${bucket.name}`, { error: (err as Error).message });
      }
    }

    // Sort by size and get top 10
    const largestFiles = allFiles.sort((a, b) => b.size - a.size).slice(0, 10);

    serverLogger.dbDebug("File stats retrieved", { totalFiles, totalSize, typeCount: Object.keys(byType).length });

    return {
      totalFiles,
      totalSize,
      byType,
      largestFiles,
    };
  } catch (error) {
    serverLogger.dbError("Error getting file stats", {}, error as Error);
    return { totalFiles: 0, totalSize: 0, byType: {}, largestFiles: [] };
  }
}

/**
 * Get user/auth statistics
 */
export async function getAuthStats(): Promise<{ userCount: number }> {
  try {
    const supabase = await createClient();

    // This requires admin access
    const { data, error } = await supabase.from("profiles").select("id", { count: "exact", head: true });

    if (error) {
      serverLogger.authWarn("Failed to count users", { error: error.message });
      return { userCount: 0 };
    }

    const userCount = data?.length || 0;
    serverLogger.authDebug("User count retrieved", { userCount });

    return { userCount };
  } catch (error) {
    serverLogger.authError("Error getting auth stats", {}, error as Error);
    return { userCount: 0 };
  }
}

/**
 * Calculate storage usage and warnings
 */
export async function getStorageStats(plan: "free" | "pro" = "free"): Promise<StorageStats> {
  try {
    const [dbStats, fileStats, authStats] = await Promise.all([
      getDatabaseStats(),
      getFileStats(),
      getAuthStats(),
    ]);

    const dbLimit = STORAGE_LIMITS.database[plan];
    const fileLimit = STORAGE_LIMITS.files[plan];
    const authLimit = STORAGE_LIMITS.auth[plan];

    const dbPercentage = (dbStats.totalSize / dbLimit) * 100;
    const filePercentage = (fileStats.totalSize / fileLimit) * 100;
    const authPercentage = (authStats.userCount / authLimit) * 100;

    const totalUsed = dbStats.totalSize + fileStats.totalSize;
    const totalLimit = dbLimit + fileLimit;
    const totalPercentage = (totalUsed / totalLimit) * 100;

    const stats: StorageStats = {
      total: {
        used: totalUsed,
        limit: totalLimit,
        percentage: totalPercentage,
      },
      breakdown: [
        {
          category: "database",
          name: "Database",
          used: dbStats.totalSize,
          limit: dbLimit,
          percentage: dbPercentage,
        },
        {
          category: "files",
          name: "File Storage",
          used: fileStats.totalSize,
          limit: fileLimit,
          percentage: filePercentage,
        },
        {
          category: "auth",
          name: "Users",
          used: authStats.userCount,
          limit: authLimit,
          percentage: authPercentage,
        },
      ],
      lastUpdated: new Date().toISOString(),
    };

    serverLogger.dbInfo("Storage stats calculated", {
      totalPercentage: Math.round(totalPercentage),
      plan,
    });

    return stats;
  } catch (error) {
    serverLogger.dbError("Error calculating storage stats", {}, error as Error);
    return {
      total: { used: 0, limit: 0, percentage: 0 },
      breakdown: [],
      lastUpdated: new Date().toISOString(),
    };
  }
}

/**
 * Generate storage warnings
 */
export function getStorageWarnings(stats: StorageStats): StorageWarning[] {
  const warnings: StorageWarning[] = [];

  stats.breakdown.forEach((item) => {
    if (item.percentage >= 90) {
      warnings.push({
        level: "critical",
        message: `${item.name} is ${Math.round(item.percentage)}% full`,
        category: item.category,
        percentage: item.percentage,
      });
    } else if (item.percentage >= 70) {
      warnings.push({
        level: "warning",
        message: `${item.name} is ${Math.round(item.percentage)}% full`,
        category: item.category,
        percentage: item.percentage,
      });
    } else if (item.percentage >= 50) {
      warnings.push({
        level: "info",
        message: `${item.name} is ${Math.round(item.percentage)}% full`,
        category: item.category,
        percentage: item.percentage,
      });
    }
  });

  return warnings.sort((a, b) => b.percentage - a.percentage);
}

/**
 * Format bytes to human readable format
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
}
