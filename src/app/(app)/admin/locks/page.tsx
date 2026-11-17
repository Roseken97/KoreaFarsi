import type { Metadata } from "next";
import { AdminNav } from "@/components/admin/AdminNav";
import { Notice } from "@/components/ui/Notice";
import { getMessages } from "@/lib/i18n/server";
import { getLocks } from "@/lib/locks/server";
import { LOCK_SECTIONS } from "@/lib/locks/sections";
import { appAdminAccess } from "../guard";
import { LocksList } from "./LocksList";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Section locks", robots: { index: false } };

/** Admin → Section locks: lock or open each part of the app for learners. Admins always get in. */
export default async function LocksPage() {
  const [{ locale }, access] = await Promise.all([getMessages(), appAdminAccess("/admin/locks")]);
  const fa = locale !== "en";
  if (access !== "ok") return <Notice tone={access === "forbidden" ? "error" : undefined}>{fa ? "دسترسی ندارید." : "No access."}</Notice>;
  const locks = await getLocks();
  const rows = LOCK_SECTIONS.map((s) => ({ ...s, locked: !!locks[s.key]?.locked, message: locks[s.key]?.message ?? "" }));

  return (
    <div dir={fa ? "rtl" : "ltr"} className="max-w-2xl space-y-5 p-4">
      <AdminNav active="locks" />
      <div>
        <h1 className="text-2xl font-bold text-ink">{fa ? "قفل بخش‌ها" : "Section locks"}</h1>
        <p className="mt-1 text-sm leading-6 text-ink-soft">
          {fa
            ? "بخشی را که قفل کنید، کاربران به‌جای آن صفحه‌ی «فعلاً در دسترس نیست» را می‌بینند (با پیامی که اینجا می‌نویسید). شما به‌عنوان ادمین همچنان وارد می‌شوید. اعمال تغییر حداکثر ۱۵ ثانیه طول می‌کشد."
            : "Learners see a “closed for now” screen (with your message) instead of a locked section. As an admin you still get in. Changes apply within 15 seconds."}
        </p>
      </div>
      <LocksList fa={fa} rows={rows} />
    </div>
  );
}
