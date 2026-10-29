import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getAdminUser } from "@/lib/admin";
import { getStorageStats, getStorageWarnings, getDatabaseStats, getFileStats } from "@/lib/storage/stats";
import { StorageIndicator } from "@/components/admin/StorageIndicator";
import { serverLogger } from "@/lib/logger/server";

export const metadata: Metadata = {
  title: "Storage Management",
};

export default async function StoragePage() {
  const adminUser = await getAdminUser();

  if (!adminUser) {
    redirect("/auth/login?next=/admin/storage");
  }

  // Load data inside try/catch, but build the JSX outside it: errors thrown while rendering
  // should reach the error boundary rather than this catch (react-hooks/error-boundaries).
  let loaded: [Awaited<ReturnType<typeof getStorageStats>>, Awaited<ReturnType<typeof getDatabaseStats>>, Awaited<ReturnType<typeof getFileStats>>];
  try {
    loaded = await Promise.all([getStorageStats("pro"), getDatabaseStats(), getFileStats()]);
  } catch (error) {
    serverLogger.userError("Storage page error", { userId: adminUser.id }, error as Error);
    return (
      <div className="max-w-4xl space-y-6 p-4">
        <div className="rounded-card border border-red-200 bg-red-soft/50 p-5">
          <p className="text-sm text-red-900">Failed to load storage statistics. Please try again later.</p>
        </div>
      </div>
    );
  }

  const [stats, dbStats, fileStats] = loaded;
  const warnings = getStorageWarnings(stats);

  serverLogger.userInfo("Storage page accessed", { userId: adminUser.id });

  return (
    <div className="max-w-4xl space-y-6 p-4">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-ink">Storage Management</h1>
        <p className="mt-1 text-sm text-ink-soft">Monitor and manage your project&apos;s storage usage</p>
      </div>

      {/* Main Indicator */}
      <StorageIndicator stats={stats} warnings={warnings} />

      {/* Database Stats */}
      <div className="rounded-card bg-surface p-5 shadow-soft space-y-4">
        <h2 className="font-semibold text-ink">Database</h2>
        <div className="grid gap-4">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <div className="rounded-field bg-surface-muted p-3">
              <p className="text-xs text-ink-soft">Total Tables</p>
              <p className="mt-1 text-lg font-bold text-ink">{dbStats.tables.length}</p>
            </div>
            <div className="rounded-field bg-surface-muted p-3">
              <p className="text-xs text-ink-soft">Total Rows</p>
              <p className="mt-1 text-lg font-bold text-ink">{dbStats.totalRows.toLocaleString()}</p>
            </div>
            <div className="rounded-field bg-surface-muted p-3">
              <p className="text-xs text-ink-soft">Storage Size</p>
              <p className="mt-1 text-lg font-bold text-ink">{formatBytes(dbStats.totalSize)}</p>
            </div>
            <div className="rounded-field bg-surface-muted p-3">
              <p className="text-xs text-ink-soft">Avg Row Size</p>
              <p className="mt-1 text-lg font-bold text-ink">
                {dbStats.totalRows > 0 ? formatBytes(dbStats.totalSize / dbStats.totalRows) : "—"}
              </p>
            </div>
          </div>

          {/* Table List */}
          {dbStats.tables.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-medium text-ink">Tables</h3>
              <div className="space-y-1 max-h-64 overflow-y-auto">
                {dbStats.tables
                  .sort((a, b) => b.size - a.size)
                  .map((table) => (
                    <div key={table.name} className="flex items-center justify-between rounded-field bg-surface-muted/50 p-2 text-sm">
                      <span className="text-ink-soft">{table.name}</span>
                      <span className="text-ink">
                        {table.rows.toLocaleString()} rows • {formatBytes(table.size)}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* File Storage Stats */}
      <div className="rounded-card bg-surface p-5 shadow-soft space-y-4">
        <h2 className="font-semibold text-ink">File Storage</h2>
        <div className="grid gap-4">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <div className="rounded-field bg-surface-muted p-3">
              <p className="text-xs text-ink-soft">Total Files</p>
              <p className="mt-1 text-lg font-bold text-ink">{fileStats.totalFiles}</p>
            </div>
            <div className="rounded-field bg-surface-muted p-3">
              <p className="text-xs text-ink-soft">Total Size</p>
              <p className="mt-1 text-lg font-bold text-ink">{formatBytes(fileStats.totalSize)}</p>
            </div>
            <div className="rounded-field bg-surface-muted p-3">
              <p className="text-xs text-ink-soft">File Types</p>
              <p className="mt-1 text-lg font-bold text-ink">{Object.keys(fileStats.byType).length}</p>
            </div>
            <div className="rounded-field bg-surface-muted p-3">
              <p className="text-xs text-ink-soft">Avg File Size</p>
              <p className="mt-1 text-lg font-bold text-ink">
                {fileStats.totalFiles > 0 ? formatBytes(fileStats.totalSize / fileStats.totalFiles) : "—"}
              </p>
            </div>
          </div>

          {/* File Types */}
          {Object.keys(fileStats.byType).length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-medium text-ink">File Types</h3>
              <div className="space-y-1 max-h-48 overflow-y-auto">
                {Object.entries(fileStats.byType)
                  .sort(([, a], [, b]) => b.size - a.size)
                  .map(([type, stats]) => (
                    <div key={type} className="flex items-center justify-between rounded-field bg-surface-muted/50 p-2 text-sm">
                      <span className="text-ink-soft">.{type}</span>
                      <span className="text-ink">
                        {stats.count} files • {formatBytes(stats.size)}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Largest Files */}
          {fileStats.largestFiles.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-medium text-ink">Largest Files</h3>
              <div className="space-y-1 max-h-48 overflow-y-auto">
                {fileStats.largestFiles.map((file, idx) => (
                  <div key={idx} className="flex items-center justify-between rounded-field bg-surface-muted/50 p-2 text-sm">
                    <span className="text-ink-soft truncate text-xs">{file.path}</span>
                    <span className="text-ink shrink-0">{formatBytes(file.size)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Recommendations */}
      <div className="rounded-card bg-blue-soft/50 border border-blue-200 p-5 space-y-3">
        <h2 className="font-semibold text-blue-900">Recommendations</h2>
        <ul className="space-y-2 text-sm text-blue-800">
          <li>• Monitor database growth - consider archiving old data if tables exceed 1GB</li>
          <li>• Review large files - consider optimizing images and media</li>
          <li>• Set up automated cleanup for temporary files</li>
          <li>• Consider database indexes for frequently queried tables</li>
        </ul>
      </div>
    </div>
  );
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
}
