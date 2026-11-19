import { s3Configured, s3List } from "@/lib/media/s3";

/** Today's date (UTC), read once per request, outside render. */
const todayUtc = () => new Date().toISOString().slice(0, 10);

/**
 * Admin → Storage: the newest nightly database backup (written by the GitHub Action, see docs/backup.md), how many
 * are kept, and a warning when the last one is older than two days.
 */
export async function BackupStatus() {
  let list: { key: string; size: number }[] = [];
  let error: string | null = null;
  if (!s3Configured()) error = "فضای لیارا تنظیم نشده.";
  else
    try {
      list = (await s3List(".kf/backups/")).filter((o) => /db-\d{4}-\d{2}-\d{2}\.tar\.gz\.gpg$/.test(o.key)).sort((a, b) => (a.key < b.key ? 1 : -1));
    } catch (e) {
      error = e instanceof Error ? e.message : "خطا";
    }
  const latest = list[0];
  const day = latest?.key.match(/db-(\d{4}-\d{2}-\d{2})/)?.[1];
  const ageDays = day ? Math.round((Date.parse(`${todayUtc()}T00:00:00Z`) - Date.parse(`${day}T00:00:00Z`)) / 86_400_000) : null;
  const stale = ageDays === null || ageDays > 2;
  const date = day ? new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`)) : null;

  return (
    <section dir="rtl" className="space-y-2 rounded-card bg-surface p-5 shadow-soft">
      <h2 className="font-semibold text-ink">پشتیبان‌گیری خودکار دیتابیس</h2>
      {error ? (
        <p className="text-sm text-red-700">{error}</p>
      ) : latest ? (
        <>
          <p className="text-sm text-ink">
            آخرین پشتیبان: <b>{date}</b> · {(latest.size / 1024 / 1024).toFixed(2)} MB · {list.length.toLocaleString("fa-IR")} نسخه نگه‌داری می‌شود (۳۰ روز آخر)
          </p>
          {stale && <p className="rounded-field bg-orange-50 px-3 py-2 text-[13px] text-orange-800">آخرین پشتیبان بیش از دو روز پیش گرفته شده؛ GitHub → Actions → Database backup را بررسی کنید.</p>}
        </>
      ) : (
        <p className="rounded-field bg-orange-50 px-3 py-2 text-[13px] leading-6 text-orange-800">هنوز هیچ پشتیبانی نیست. Secretهای GitHub را طبق docs/backup.md تنظیم و یک بار Actions → Database backup → Run workflow را اجرا کنید.</p>
      )}
      <p className="text-[12px] leading-6 text-ink-soft">هر شب ساعت ۳ بامداد، جدول‌های اپ و حساب‌های کاربران رمزنگاری‌شده در لیارا (پوشه‌ی ‎.kf/backups) ذخیره می‌شوند. فایل‌ها (ویدیو، صدا، PDF) جزو این پشتیبان نیستند.</p>
    </section>
  );
}
