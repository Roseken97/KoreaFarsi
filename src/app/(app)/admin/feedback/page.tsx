import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { CommentCard } from "@/components/ui/CommentCard";
import { appAdminAccess } from "../guard";
import { getPrivateFeedback } from "@/lib/feedback/queries";
import { getMessages } from "@/lib/i18n/server";

const categories = ["suggestion", "praise", "issue", "other"] as const;
const labels: Record<(typeof categories)[number], string> = { suggestion: "پیشنهادها", praise: "نظرهای مثبت", issue: "مشکل‌ها و انتقادها", other: "موارد دیگر" };

export default async function AdminFeedbackPage() {
  const [{ m }, access] = await Promise.all([getMessages(), appAdminAccess("/admin/feedback")]);
  if (access !== "ok") return <div className="max-w-2xl"><SubPageHeader title="بازخورد کاربران" backHref="/admin" backLabel={m.account.adminHub.title} /><p className="rounded-card bg-surface p-5 text-sm text-ink-soft">{access === "forbidden" ? "به این بخش دسترسی نداری." : "سرویس ذخیره‌سازی آماده نیست."}</p></div>;
  const feedback = await getPrivateFeedback();
  return <div className="max-w-3xl"><SubPageHeader title="بازخورد کاربران" backHref="/admin" backLabel={m.account.adminHub.title} /><p className="mb-5 text-sm text-ink-soft">این پیام‌ها خصوصی‌اند و فقط در پنل مدیریت دیده می‌شوند.</p><div className="grid gap-6">{categories.map((category) => {
    const rows = feedback.filter((item) => item.category === category);
    return <section key={category}><div className="mb-2 flex items-center justify-between"><h2 className="font-display text-lg font-bold">{labels[category]}</h2><span className="rounded-full bg-surface px-3 py-1 text-xs text-ink-soft">{rows.length}</span></div>{rows.length ? <ul className="grid gap-3">{rows.map((item) => <li key={item.id}><CommentCard author={item.reviewer_name} rating={item.rating} body={item.body} date={new Date(item.created_at).toLocaleDateString("fa-IR")} accent /></li>)}</ul> : <p className="rounded-card bg-surface p-4 text-sm text-ink-faint">هنوز موردی ثبت نشده.</p>}</section>;
  })}</div></div>;
}
