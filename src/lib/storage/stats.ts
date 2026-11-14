import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/**
 * Storage and table stats need the service role: with the signed-in user's client, Supabase hides the bucket list and
 * the files (RLS), so the page showed nothing. Falls back to the user client only when the service role isn't set.
 */
async function statsClient(): Promise<SupabaseClient> {
  return (supabaseAdmin() as SupabaseClient | null) ?? ((await createClient()) as unknown as SupabaseClient);
}
import type { DatabaseStats, FileStats, StorageStats, StorageWarning } from "./types";
import { STORAGE_LIMITS } from "./types";
import { serverLogger } from "@/lib/logger/server";

/**
 * Get database table sizes and row counts
 */
export async function getDatabaseStats(): Promise<DatabaseStats> {
  try {
    const supabase = await statsClient();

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

/** Every file under a bucket, folders included: Supabase lists one folder level per call, so this walks them all. */
export async function listBucketFiles(supabase: SupabaseClient, bucket: string, prefix = "", out: { path: string; size: number }[] = []) {
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await supabase.storage.from(bucket).list(prefix, { limit: 1000, offset, sortBy: { column: "name", order: "asc" } });
    if (error) throw new Error(error.message);
    const entries = data ?? [];
    for (const entry of entries) {
      const path = prefix ? `${prefix}/${entry.name}` : entry.name;
      // A folder has no id and no metadata; a file has both.
      if (entry.id === null || entry.metadata == null) await listBucketFiles(supabase, bucket, path, out);
      else out.push({ path, size: Number(entry.metadata.size) || 0 });
    }
    if (entries.length < 1000) break;
  }
  return out;
}

/** The app sections, in the order the storage page lists them. */
export const STORAGE_SECTIONS = [
  "Courses",
  "Library (books)",
  "Shop",
  "Music",
  "Podcast",
  "Food",
  "Travel",
  "Culture",
  "Life",
  "Korea Story",
  "AI practice",
  "Announcements",
  "Onboarding",
  "Card photos",
  "Profile photos",
  "Other",
] as const;

/** Which app section a file belongs to, from its bucket and the first folder of its path (as the uploaders name them). */
export function sectionOf(bucket: string, path: string): (typeof STORAGE_SECTIONS)[number] {
  if (bucket === "library") return "Library (books)";
  if (bucket === "avatars") return "Profile photos";
  const top = path.split("/")[0] ?? "";
  const rules: [string, (typeof STORAGE_SECTIONS)[number]][] = [
    ["music", "Music"],
    ["podcast", "Podcast"],
    ["food", "Food"],
    ["travel", "Travel"],
    ["culture", "Culture"],
    ["life", "Life"],
    ["story", "Korea Story"],
    ["ai-practice", "AI practice"],
    ["announcements", "Announcements"],
    ["onboarding", "Onboarding"],
    ["cards", "Card photos"],
    ["bookstore", "Shop"],
    ["products", "Shop"],
  ];
  for (const [prefix, section] of rules) if (top.startsWith(prefix)) return section;
  // Course files live under the course's own folder (its slug) in the courses and covers buckets.
  if ((bucket === "courses" || bucket === "covers") && top && path.includes("/")) return "Courses";
  return "Other";
}

/**
 * File storage: every file in every bucket, with the total per bucket, per file type and the largest files.
 * The app and the website share one project, so their files are counted together here.
 */
export async function getFileStats(): Promise<FileStats> {
  try {
    const supabase = await statsClient();

    const { data: buckets, error: bucketsError } = await supabase.storage.listBuckets();
    if (bucketsError) {
      serverLogger.dbWarn("Failed to list buckets", { error: bucketsError.message });
      return { totalFiles: 0, totalSize: 0, byType: {}, byBucket: {}, bySection: {}, largestFiles: [] };
    }

    let totalSize = 0;
    let totalFiles = 0;
    const byType: Record<string, { count: number; size: number }> = {};
    const byBucket: Record<string, { count: number; size: number }> = {};
    const bySection: Record<string, { count: number; size: number }> = {};
    const allFiles: Array<{ name: string; size: number; path: string }> = [];

    for (const bucket of buckets || []) {
      try {
        const files = await listBucketFiles(supabase, bucket.name);
        byBucket[bucket.name] = { count: 0, size: 0 };
        for (const file of files) {
          const ext = file.path.split(".").pop() || "unknown";
          totalSize += file.size;
          totalFiles += 1;
          byBucket[bucket.name].count += 1;
          byBucket[bucket.name].size += file.size;
          const section = sectionOf(bucket.name, file.path);
          bySection[section] = bySection[section] || { count: 0, size: 0 };
          bySection[section].count += 1;
          bySection[section].size += file.size;
          byType[ext] = byType[ext] || { count: 0, size: 0 };
          byType[ext].count += 1;
          byType[ext].size += file.size;
          allFiles.push({ name: file.path.split("/").pop() || file.path, size: file.size, path: `${bucket.name}/${file.path}` });
        }
      } catch (err) {
        serverLogger.dbWarn(`Error listing bucket ${bucket.name}`, { error: (err as Error).message });
      }
    }

    const largestFiles = allFiles.sort((a, b) => b.size - a.size).slice(0, 10);
    serverLogger.dbDebug("File stats retrieved", { totalFiles, totalSize, typeCount: Object.keys(byType).length });
    return { totalFiles, totalSize, byType, byBucket, bySection, largestFiles };
  } catch (error) {
    serverLogger.dbError("Error getting file stats", {}, error as Error);
    return { totalFiles: 0, totalSize: 0, byType: {}, byBucket: {}, bySection: {}, largestFiles: [] };
  }
}

/**
 * The Supabase plan this project is on (SUPABASE_PLAN = free | pro). Defaults to free — the project's actual plan
 * (checked Nov 2026) — so the page never shows the Pro limits (100 GB files, 8 GB database) before an upgrade.
 * After upgrading, set SUPABASE_PLAN=pro on Vercel.
 */
export function storagePlan(): "free" | "pro" {
  return process.env.SUPABASE_PLAN === "pro" ? "pro" : "free";
}

/** The file storage limit in bytes when STORAGE_FILE_LIMIT_GB is set (the exact limit of the plan), else null. */
function fileLimitOverride(): number | null {
  const gb = Number(process.env.STORAGE_FILE_LIMIT_GB);
  return Number.isFinite(gb) && gb > 0 ? gb * 1024 * 1024 * 1024 : null;
}

/**
 * Get user/auth statistics
 */
export async function getAuthStats(): Promise<{ userCount: number }> {
  try {
    const supabase = await statsClient();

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
    const fileLimit = fileLimitOverride() ?? STORAGE_LIMITS.files[plan];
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
