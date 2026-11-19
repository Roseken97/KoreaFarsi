import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getAdminUser } from "@/lib/admin";
import { getStorageStats, getStorageWarnings, getDatabaseStats, getFileStats, storagePlan, STORAGE_SECTIONS } from "@/lib/storage/stats";
import { AdminNav } from "@/components/admin/AdminNav";
import { StorageIndicator } from "@/components/admin/StorageIndicator";
import { AutoRefresh } from "@/components/admin/AutoRefresh";
import { MediaStorageCard } from "@/components/admin/MediaStorageCard";
import { BackupStatus } from "@/components/admin/BackupStatus";
import { serverLogger } from "@/lib/logger/server";

/** Always read fresh numbers (never a cached render). */
export const dynamic = "force-dynamic";
/** Copying files to the media storage runs as server actions on this page, a few minutes per batch. */
export const maxDuration = 300;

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
    loaded = await Promise.all([getStorageStats(storagePlan()), getDatabaseStats(), getFileStats()]);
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

  const plan = storagePlan();
  const fileUsedPct = Math.min(100, Math.round(stats.breakdown[1].percentage));
  const freeBytes = Math.max(0, stats.breakdown[1].limit - fileStats.totalSize);
  const bucketNames = Object.keys(fileStats.byBucket).sort((a, b) => fileStats.byBucket[b].size - fileStats.byBucket[a].size);

  return (
    <div className="max-w-4xl space-y-6 p-4">
      <AdminNav active="storage" />
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-ink">Storage Management</h1>
        <p className="mt-1 text-sm text-ink-soft">How much room is left for uploads. The app and the website share this project&apos;s storage.</p>
        <div className="mt-3">
          <AutoRefresh seconds={60} renderedAt={new Date().toISOString()} />
        </div>
      </div>

      {/* The media object storage (Liara): connection, copying the private files over, switching to it */}
      <BackupStatus />
      <MediaStorageCard limitGb={Number(process.env.MEDIA_S3_LIMIT_GB) || 40} />

      {/* Traffic light: one clear message for the files space (and the database), green → yellow → red */}
      <div className="grid gap-3 sm:grid-cols-2">
        <UsageAlert title="فضای فایل‌ها (ویدیو، صدا، عکس)" used={fileStats.totalSize} limit={stats.breakdown[1]?.limit ?? 0} />
        <UsageAlert title="دیتابیس (متن‌ها و اطلاعات کاربران)" used={dbStats.totalSize} limit={stats.breakdown[0]?.limit ?? 0} />
      </div>

      {/* Upload space: what matters before uploading a video */}
      <div className="rounded-card bg-surface p-5 shadow-soft space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-semibold text-ink">Upload space</h2>
          <span className="text-xs text-ink-soft">Plan: {plan === "free" ? "Free" : "Pro"}{process.env.STORAGE_FILE_LIMIT_GB ? " · custom limit" : ""}</span>
        </div>
        <div className="h-3 w-full overflow-hidden rounded-full bg-surface-muted">
          <div className={`h-full rounded-full ${fileUsedPct >= 90 ? "bg-red-500" : fileUsedPct >= 70 ? "bg-orange-500" : "bg-teal-500"}`} style={{ width: `${fileUsedPct}%` }} />
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className="rounded-field bg-surface-muted p-3">
            <p className="text-xs text-ink-soft">Used by files</p>
            <p className="mt-1 text-lg font-bold text-ink">{formatBytes(fileStats.totalSize)}</p>
          </div>
          <div className="rounded-field bg-surface-muted p-3">
            <p className="text-xs text-ink-soft">File limit</p>
            <p className="mt-1 text-lg font-bold text-ink">{formatBytes(stats.breakdown[1].limit)}</p>
          </div>
          <div className="rounded-field bg-surface-muted p-3">
            <p className="text-xs text-ink-soft">Free for uploads</p>
            <p className="mt-1 text-lg font-bold text-ink">{formatBytes(freeBytes)}</p>
          </div>
          <div className="rounded-field bg-surface-muted p-3">
            <p className="text-xs text-ink-soft">Files</p>
            <p className="mt-1 text-lg font-bold text-ink">{fileStats.totalFiles.toLocaleString()}</p>
          </div>
        </div>
        <p className="text-xs text-ink-faint">The limit follows SUPABASE_PLAN (free or pro). Set STORAGE_FILE_LIMIT_GB to the exact limit of your plan if it differs.</p>
      </div>

      {/* By app section: how many MB each part of the app takes, and the total */}
      <div className="rounded-card bg-surface p-5 shadow-soft space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-semibold text-ink">By section · به تفکیک بخش</h2>
          <span className="text-xs text-ink-soft">Uploaded files only (videos, audio, images, PDFs)</span>
        </div>
        <div className="space-y-1.5">
          {STORAGE_SECTIONS.filter((name) => fileStats.bySection[name]?.size).map((name) => {
            const row = fileStats.bySection[name];
            const pct = fileStats.totalSize ? (row.size / fileStats.totalSize) * 100 : 0;
            return (
              <div key={name} className="rounded-field bg-surface-muted/50 p-2 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium text-ink">{name}</span>
                  <span className="shrink-0 tabular-nums text-ink">
                    {toMB(row.size)} MB <span className="text-xs text-ink-soft">· {row.count} files · {pct.toFixed(1)}%</span>
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-muted">
                  <div className="h-full rounded-full bg-violet" style={{ width: `${Math.max(1, pct)}%` }} />
                </div>
              </div>
            );
          })}
          {fileStats.totalFiles === 0 && <p className="text-sm text-ink-soft">No uploaded files yet.</p>}
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-line pt-3 text-sm">
          <span className="font-semibold text-ink">Total · جمع کل</span>
          <span className="tabular-nums font-bold text-ink">
            {toMB(fileStats.totalSize)} MB <span className="text-xs font-normal text-ink-soft">· {fileStats.totalFiles} files</span>
          </span>
        </div>
        <p className="text-xs text-ink-faint">Sections are worked out from each file&apos;s folder. The database (text, settings, progress) is counted separately below.</p>
      </div>

      {/* By bucket: what the space is used for */}
      <div className="rounded-card bg-surface p-5 shadow-soft space-y-3">
        <h2 className="font-semibold text-ink">By bucket</h2>
        {bucketNames.length === 0 ? (
          <p className="text-sm text-ink-soft">No buckets found.</p>
        ) : (
          <div className="space-y-1">
            {bucketNames.map((name) => (
              <div key={name} className="flex items-center justify-between gap-3 rounded-field bg-surface-muted/50 p-2 text-sm">
                <span className="min-w-0 truncate">
                  <span className="font-medium text-ink">{name}</span>
                  <span className="ms-2 text-xs text-ink-soft">{BUCKET_PURPOSE[name] ?? "Other files"}</span>
                </span>
                <span className="shrink-0 text-ink">
                  {fileStats.byBucket[name].count} files · {formatBytes(fileStats.byBucket[name].size)}
                </span>
              </div>
            ))}
          </div>
        )}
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

/** What each bucket is for, shown next to its name. */
const BUCKET_PURPOSE: Record<string, string> = {
  courses: "Lesson videos, audio, PDFs and downloads (app)",
  covers: "Cover images for courses, Korea Life and announcements (app and website)",
  avatars: "Profile pictures (app)",
};

/** Green under 60%, yellow up to 85%, red above: how full a space is, in plain Persian. */
function UsageAlert({ title, used, limit }: { title: string; used: number; limit: number }) {
  const pct = limit > 0 ? (used / limit) * 100 : 0;
  const level = pct >= 85 ? "red" : pct >= 60 ? "yellow" : "green";
  const tone = {
    green: { box: "border-emerald-300 bg-emerald-50 text-emerald-900", bar: "bg-emerald-500", icon: "✓", text: "وضعیت خوب است؛ جای کافی برای آپلود داری." },
    yellow: { box: "border-amber-300 bg-amber-50 text-amber-900", bar: "bg-amber-500", icon: "!", text: "بیش از نیمه پر شده؛ قبل از آپلودهای بزرگ فایل‌های اضافه را پاک کن یا ارتقا را در نظر بگیر." },
    red: { box: "border-red-300 bg-red-50 text-red-900", bar: "bg-red-500", icon: "!", text: "تقریباً پر است؛ به‌زودی آپلود جدید خطا می‌دهد. فایل‌های اضافه را پاک کن یا پلن را ارتقا بده." },
  }[level];
  const left = Math.max(0, limit - used);
  return (
    <div dir="rtl" className={`rounded-card border-2 p-4 ${tone.box}`}>
      <div className="flex items-center gap-3">
        <span className={`grid size-9 shrink-0 place-items-center rounded-full text-lg font-black text-white ${tone.bar}`} aria-hidden="true">
          {tone.icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-bold">{title}</p>
          <p className="text-sm tabular-nums">
            {toMB(used)} از {toMB(limit)} مگابایت · {pct.toFixed(0)}٪ پر · {toMB(left)} مگابایت خالی
          </p>
        </div>
      </div>
      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/70">
        <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${Math.min(100, Math.max(1, pct))}%` }} />
      </div>
      <p className="mt-2 text-sm">{tone.text}</p>
    </div>
  );
}

/** Megabytes with one decimal (1 MB = 1024 × 1024 bytes). */
function toMB(bytes: number): string {
  return (bytes / 1048576).toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
}
