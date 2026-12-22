import type { Metadata } from "next";
import { LockIcon, PencilIcon, PeopleIcon, ShieldIcon } from "@/components/icons";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { ListGroup, ListRow } from "@/components/ui/ListRow";
import { Notice } from "@/components/ui/Notice";
import { getMessages } from "@/lib/i18n/server";
import Link from "next/link";
import { OnlineDot } from "@/components/admin/OnlineDot";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { countOnlineUsers } from "@/lib/users/admin";
import { appAdminAccess } from "./guard";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.account.adminHub.title, robots: { index: false } };
}

/** Admin home: three groups (App Admin, User control, Admin Panel), each opening its own sections. */
export default async function AdminHubPage() {
  const [{ m, locale }, access] = await Promise.all([getMessages(), appAdminAccess("/admin")]);
  const t = m.account.adminHub;
  const fa = locale !== "en";
  const store = access === "ok" ? supabaseAdmin() : null;
  const online = store ? await countOnlineUsers(store).catch(() => 0) : 0;

  return (
    <div className="animate-fade-up max-w-lg">
      <SubPageHeader title={t.title} backHref="/account" backLabel={m.account.title} />
      {access === "ok" && (
        <Link href="/admin/users?online=1" className="mb-4 flex items-center gap-3 rounded-card bg-surface p-4 shadow-soft transition hover:shadow-lift">
          <span className="grid size-11 place-items-center rounded-full bg-[#dcfce7]">
            {online > 0 ? <OnlineDot online size={14} label={fa ? "آنلاین" : "Online"} /> : <span className="size-3.5 rounded-full bg-[#cbd5e1]" />}
          </span>
          <span className="flex-1">
            <span className="block font-display text-2xl font-semibold">{new Intl.NumberFormat(fa ? "fa-IR" : "en-US").format(online)}</span>
            <span className="block text-[12px] text-ink-soft">{fa ? "کاربر آنلاین همین حالا" : "users online right now"}</span>
          </span>
          <span className="text-[12px] font-semibold text-teal-deep">{fa ? "دیدن" : "View"}</span>
        </Link>
      )}
      {access === "ok" ? (
        <ListGroup>
          <ListRow href="/admin/app" Icon={PencilIcon} title={t.appAdmin.title} body={t.appAdmin.body} tone="bg-violet text-white" />
          <ListRow href="/admin/users" Icon={PeopleIcon} title={t.users.title} body={t.users.body} tone="bg-violet text-white" />
          <ListRow href="/admin/feedback" Icon={PencilIcon} title={fa ? "بازخورد کاربران" : "User feedback"} body={fa ? "امتیازها، پیشنهادها و انتقادهای خصوصی" : "Private ratings, suggestions and concerns"} tone="bg-violet text-white" />
          <ListRow href="/admin/panel" Icon={ShieldIcon} title={t.panel.title} body={t.panel.body} tone="bg-violet text-white" />
          <ListRow href="/admin/locks" Icon={LockIcon} title={fa ? "قفل بخش‌ها" : "Section locks"} body={fa ? "باز و بسته کردن بخش‌های اپ برای کاربران" : "Open or close parts of the app for learners"} tone="bg-violet text-white" />
        </ListGroup>
      ) : (
        <Notice tone={access === "forbidden" ? "error" : undefined}>{t[access]}</Notice>
      )}
    </div>
  );
}
