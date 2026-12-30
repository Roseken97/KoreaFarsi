"use client";

import { useState } from "react";
import { SettingsIcon } from "../settings/SettingsDesign";
import { deleteMyAccount } from "@/lib/account/delete-actions";

const GONE_FA = [
  "پروفایل، عکس و اطلاعات تماس",
  "پیشرفت درس‌ها، نمره‌ی تمرین‌ها و آمار حروف",
  "نشان‌ها، یادداشت‌ها، ذخیره‌ها، پلی‌لیست‌ها و کامنت‌ها",
  "برنامه‌ی مطالعه و تسک‌های برنامه‌ریز",
  "تیکت‌های پشتیبانی و تاریخچه‌ی گفت‌وگو با هوش مصنوعی",
  "دسترسی به دوره‌ها و کتاب‌هایی که خریده‌اید (لایسنس‌ها)",
];
const GONE_EN = [
  "Your profile, photo and contact details",
  "Lesson progress, practice scores and letter stats",
  "Badges, notes, saves, playlists and comments",
  "Your study plan and planner tasks",
  "Support tickets and your AI chat history",
  "Access to the courses and books you bought (licences)",
];

/** Lists what is deleted, then asks for the account's email before deleting it for good. */
export function DeleteAccountForm({ fa, email, admin }: { fa: boolean; email: string; admin: boolean }) {
  const L = (a: string, b: string) => (fa ? a : b);
  const [typed, setTyped] = useState("");
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const matches = typed.trim().toLowerCase() === email.toLowerCase() && !!email;

  async function run() {
    if (!matches || !sure) return;
    setBusy(true);
    setError(null);
    const r = await deleteMyAccount(typed).catch(() => ({ ok: false as const, error: "failed" as const }));
    if (r.ok) {
      window.location.assign("/?account=deleted");
      return;
    }
    setBusy(false);
    setError(
      r.error === "confirm"
        ? L("ایمیل واردشده با ایمیل حساب یکی نیست.", "That isn't this account's email.")
        : r.error === "admin"
          ? L("حساب ادمین از اینجا حذف نمی‌شود.", "Admin accounts can't be deleted here.")
          : r.error === "auth"
            ? L("دوباره وارد حساب شوید.", "Please sign in again.")
            : L("حذف انجام نشد. دوباره امتحان کنید یا به پشتیبانی پیام دهید.", "Couldn't delete. Try again or contact support."),
    );
  }

  if (admin)
    return <p className="kf-delete-admin">{L("این حساب ادمین است و از داخل اپ حذف نمی‌شود، تا دسترسی به پنل مدیریت ناخواسته از دست نرود.", "This is an admin account; it can't be deleted from the app, so the admin panel isn't lost by mistake.")}</p>;

  return (
    <div className="kf-delete-stack">
      <section className="kf-delete-warning">
        <div className="kf-delete-heading"><SettingsIcon kind="delete" /><h2>{L("حذف حساب برای همیشه است و برگشت ندارد.", "Deleting your account is permanent.")}</h2></div>
        <p className="kf-delete-label">{L("این‌ها کامل پاک می‌شوند:", "This is all deleted:")}</p>
        <ul className="kf-delete-list">
          {(fa ? GONE_FA : GONE_EN).map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        <p className="kf-delete-note">
          {L(
            "سوابق خریدی که برای حسابداری لازم است، بدون هیچ ارتباطی با شما نگه داشته می‌شود. اگر دوره‌ی خریداری‌شده دارید، بعد از حذف دیگر به آن دسترسی نخواهید داشت و با ساخت حساب جدید هم برنمی‌گردد.",
            "Purchase records needed for accounting are kept, with no link to you. Courses you bought can't be opened again after deletion, also not from a new account.",
          )}
        </p>
      </section>

      <section className="kf-delete-confirm">
        <label className="kf-delete-email">
          {L("برای تأیید، ایمیل حسابتان را بنویسید:", "To confirm, type your account's email:")}
          <span dir="ltr" className="kf-delete-email-value">
            {email}
          </span>
          <input
            dir="ltr"
            type="email"
            autoComplete="off"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            className="kf-delete-input"
          />
        </label>
        <label className="kf-delete-check">
          <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)}  />
          {L("می‌دانم که همه‌ی اطلاعاتم پاک می‌شود و قابل بازگشت نیست.", "I understand everything is deleted and can't be recovered.")}
        </label>
        {error && <p className="kf-delete-error">{error}</p>}
        <button
          type="button"
          onClick={run}
          disabled={!matches || !sure || busy}
          className="kf-delete-button"
        >
          {busy ? L("در حال حذف…", "Deleting…") : L("حذف همیشگی حساب", "Delete my account for good")}
        </button>
      </section>
    </div>
  );
}
