"use client";

import { useEffect, useState } from "react";
import { activateMediaStorage, allowMediaBrowserAccess, browserTestUrls, copyMediaBatch, deactivateMediaStorage, diagnoseMediaPlayback, finishBrowserTest, getMediaStatus, type MediaStatus } from "@/lib/media/admin-actions";

const mb = (b: number) => (b >= 1024 ** 3 ? `${(b / 1024 ** 3).toFixed(2)} GB` : `${(b / 1024 ** 2).toFixed(1)} MB`);

/**
 * Admin → Storage: the media object storage (Liara). Shows the connection, copies the private files over from
 * Supabase (batch by batch, resumable) and switches the app to it once every file is there.
 */
export function MediaStorageCard({ limitGb }: { limitGb: number }) {
  const [status, setStatus] = useState<MediaStatus | null | "loading">("loading");
  const [busy, setBusy] = useState<string | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const note = (line: string) => setLog((l) => [line, ...l].slice(0, 12));

  async function refresh() {
    setStatus(await getMediaStatus().catch(() => null));
  }
  useEffect(() => {
    void getMediaStatus()
      .catch(() => null)
      .then(setStatus);
  }, []);

  async function cors() {
    setBusy("cors");
    const r = await allowMediaBrowserAccess();
    note(r.ok ? "✅ دسترسی مرورگر (CORS) تنظیم شد." : `⚠️ تنظیم CORS انجام نشد: ${r.error}`);
    setBusy(null);
  }

  // Uploads from admin pages and the PDF reader talk to the bucket from the browser, which needs CORS.
  async function browserTest() {
    setBusy("test");
    const t = await browserTestUrls();
    if (!t.ok) {
      note(`❌ ${t.error}`);
      return setBusy(null);
    }
    let put = false;
    let get = false;
    try {
      put = (await fetch(t.put, { method: "PUT", body: "ok", headers: { "Content-Type": "text/plain" } })).ok;
    } catch {}
    try {
      get = put && (await (await fetch(t.get)).text()) === "ok";
    } catch {}
    const written = await finishBrowserTest();
    if (put && get) note("✅ تست مرورگر موفق: باکت پاسخ‌ها را به مرورگر می‌دهد (CORS درست است).");
    else if (written) note("✅ آپلود از مرورگر کار می‌کند. باکت پاسخ را به مرورگر نشان نمی‌دهد (CORS)، ولی اپ این را جبران می‌کند: آپلود روی سرور تأیید می‌شود و PDFها از طریق خود سایت باز می‌شوند.");
    else note("⚠️ مرورگر اجازه‌ی آپلود مستقیم ندارد (CORS). تنظیم CORS در پنل لیارا لازم است.");
    setBusy(null);
  }

  // Plays one real video and one real audio file three ways, and shows what the storage answers the server.
  async function playbackTest() {
    setBusy("play");
    note("⏳ تست پخش…");
    const d = await diagnoseMediaPlayback().catch((e) => ({ ok: false as const, error: e instanceof Error ? e.message : "error" }));
    if (!d.ok) {
      note(`❌ ${d.error}`);
      return setBusy(null);
    }
    const tryPlay = (kind: "video" | "audio", url: string) =>
      new Promise<string>((resolve) => {
        const el = document.createElement(kind);
        el.preload = "metadata";
        el.muted = true;
        const done = (r: string) => {
          el.removeAttribute("src");
          el.load();
          resolve(r);
        };
        const timer = setTimeout(() => done("⏱ بی‌جواب"), 15000);
        el.onloadedmetadata = () => {
          clearTimeout(timer);
          done(`✅ پخش شد${el instanceof HTMLVideoElement ? ` (${el.videoWidth}×${el.videoHeight})` : ""}`);
        };
        el.onerror = () => {
          clearTimeout(timer);
          done(`❌ کد ${el.error?.code ?? "?"}`);
        };
        el.src = url;
      });
    for (const x of d.samples) {
      const label = x.kind === "video" ? "🎬 ویدیو" : "🎧 صدا";
      const [direct, site, supa] = await Promise.all([tryPlay(x.kind, x.liara), tryPlay(x.kind, x.viaSite), x.supabase ? tryPlay(x.kind, x.supabase) : Promise.resolve("—")]);
      note(`${label} — مستقیم از لیارا: ${direct} | از طریق سایت: ${site} | از Supabase: ${supa}`);
      note(`${label} — سرور: HTTP ${x.server.status} · سرور مثل مرورگر: HTTP ${x.serverAsBrowser.status}${x.serverAsBrowser.error ? ` (${x.serverAsBrowser.error})` : ""} · ${x.path}`);
    }
    setBusy(null);
  }

  async function backToSupabase() {
    if (!confirm("پخش، آپلود و حذف فایل‌ها دوباره از Supabase انجام شود؟ (نسخه‌های Supabase پاک نشده‌اند)")) return;
    setBusy("back");
    const r = await deactivateMediaStorage().catch((e) => ({ ok: false as const, error: e instanceof Error ? e.message : "error" }));
    if (!r.ok) note(`❌ ${r.error}`);
    else {
      note("✅ فایل‌ها دوباره از Supabase پخش می‌شوند (تا یک دقیقه طول می‌کشد همه‌جا اعمال شود).");
      if (r.onlyOnObjectStorage.length) note(`⚠️ این فایل‌ها بعد از فعال‌سازی فقط روی لیارا آپلود شده‌اند و باید دوباره آپلود شوند: ${r.onlyOnObjectStorage.join("، ")}`);
    }
    await refresh();
    setBusy(null);
  }

  async function copyAll() {
    setBusy("copy");
    for (let round = 1; round <= 40; round++) {
      note(`⏳ انتقال — مرحله‌ی ${round}…`);
      const r = await copyMediaBatch().catch((e) => ({ ok: false as const, error: e instanceof Error ? e.message : "error" }));
      if (!r.ok) {
        note(`❌ ${r.error}`);
        break;
      }
      note(`✔ ${r.copied} فایل منتقل شد؛ ${r.remaining} فایل باقی مانده.`);
      r.failed.forEach((f) => note(`⚠️ ${f}`));
      await refresh();
      if (r.remaining === 0 || (r.copied === 0 && r.failed.length)) break;
    }
    setBusy(null);
  }

  async function activate() {
    if (!confirm("از این به بعد پخش، آپلود و حذف ویدیو/صدا/PDF از فضای لیارا انجام می‌شود. ادامه؟")) return;
    setBusy("activate");
    const r = await activateMediaStorage();
    note(r.ok ? "✅ فضای لیارا فعال شد." : `❌ ${r.error}`);
    await refresh();
    setBusy(null);
  }

  const s = status === "loading" ? null : status;
  const limit = limitGb * 1024 ** 3;
  const used = s?.objectStorage.bytes ?? 0;
  const pct = Math.min(100, Math.round((used / limit) * 100));
  const btn = "rounded-full px-4 py-2 text-sm font-semibold disabled:opacity-50";

  return (
    <div dir="rtl" className="space-y-4 rounded-card bg-surface p-5 shadow-soft">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-semibold text-ink">فضای ذخیره‌سازی لیارا (ویدیو، صدا، PDF)</h2>
        <button type="button" onClick={refresh} disabled={!!busy} className="text-xs text-ink-soft underline">
          به‌روزرسانی
        </button>
      </div>

      {status === "loading" ? (
        <p className="text-sm text-ink-soft">در حال بررسی اتصال…</p>
      ) : !s ? (
        <p className="text-sm text-red-700">وضعیت خوانده نشد.</p>
      ) : !s.configured ? (
        <p className="text-sm text-ink-soft">متغیرهای MEDIA_S3_* در Vercel تنظیم نشده‌اند.</p>
      ) : (
        <>
          <ul className="space-y-1.5 text-sm">
            <li>اتصال: {s.connection?.ok ? <b className="text-teal-700">برقرار ✅</b> : <b className="text-red-700">برقرار نیست ❌</b>}</li>
            {s.connection && !s.connection.ok && (
              <li dir="ltr" className="rounded-field bg-red-soft/50 p-2 text-xs break-all text-red-900">
                {s.connection.error}
              </li>
            )}
            {s.connection?.ok && (
              <>
                <li>
                  وضعیت: {s.active ? <b className="text-teal-700">فعال — فایل‌ها از لیارا پخش می‌شوند</b> : <b className="text-orange-700">هنوز فعال نشده — فایل‌ها فعلاً از Supabase پخش می‌شوند</b>}
                </li>
                <li>
                  انتقال: {s.copied.count} از {s.source.count} فایل ({mb(s.copied.bytes)} از {mb(s.source.bytes)}){s.missing ? ` — ${s.missing} فایل مانده` : " — کامل ✅"}
                </li>
              </>
            )}
          </ul>

          {s.connection?.ok && (
            <>
              <div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
                  <div className={`h-full rounded-full ${pct >= 90 ? "bg-red-500" : pct >= 70 ? "bg-orange-500" : "bg-teal-500"}`} style={{ width: `${Math.max(pct, used ? 1 : 0)}%` }} />
                </div>
                <p className="mt-1 text-xs text-ink-soft">
                  مصرف لیارا: {mb(used)} از {limitGb} GB ({s.objectStorage.count} فایل)
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={cors} disabled={!!busy} className={`${btn} bg-cream-deep text-ink`}>
                  {busy === "cors" ? "…" : "۱. تنظیم دسترسی مرورگر"}
                </button>
                <button type="button" onClick={copyAll} disabled={!!busy || s.missing === 0} className={`${btn} bg-violet text-white`}>
                  {busy === "copy" ? "در حال انتقال…" : s.copied.count ? "۲. ادامه‌ی انتقال فایل‌ها" : "۲. انتقال فایل‌ها"}
                </button>
                <button type="button" onClick={browserTest} disabled={!!busy} className={`${btn} bg-cream-deep text-ink`}>
                  {busy === "test" ? "…" : "تست آپلود از مرورگر"}
                </button>
                <button type="button" onClick={playbackTest} disabled={!!busy || s.objectStorage.count === 0} className={`${btn} bg-cream-deep text-ink`}>
                  {busy === "play" ? "…" : "تست پخش ویدیو/صدا"}
                </button>
                {s.active && (
                  <button type="button" onClick={backToSupabase} disabled={!!busy} className={`${btn} border border-red-300 text-red-700`}>
                    {busy === "back" ? "…" : "بازگشت به Supabase"}
                  </button>
                )}
                <button type="button" onClick={activate} disabled={!!busy || s.missing > 0 || s.active} className={`${btn} bg-teal-600 text-white`}>
                  {busy === "activate" ? "…" : "۳. فعال‌سازی لیارا"}
                </button>
              </div>
              <p className="text-xs leading-6 text-ink-soft">نسخه‌های قبلی فایل‌ها در Supabase پاک نمی‌شوند؛ بعد از اطمینان از پخش درست، جداگانه پاک‌سازی می‌شوند.</p>
            </>
          )}
        </>
      )}

      {log.length > 0 && (
        <ul className="space-y-1 rounded-field bg-surface-muted p-3 text-xs leading-6 text-ink-soft">
          {log.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
