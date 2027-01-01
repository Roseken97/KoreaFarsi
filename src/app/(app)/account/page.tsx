import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ComponentType, SVGProps } from "react";
import {
  BellIcon,
  GuideIcon,
  FlameIcon,
  LevelIcon,
  SettingsIcon,
  StarIcon,
} from "@/components/icons";
import { HeaderIconLink } from "@/components/shell/PageHeader";
import { ApprovedAccountIcon } from "./ApprovedAccountIcon";
import type { accountArt } from "./approvedAccountArt";
import "./approved-account.css";
import { Notice } from "@/components/ui/Notice";
import { getAdminCandidate } from "@/lib/admin";
import { getPurchasedCourses } from "@/lib/courses/queries";
import { formatNumber } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/server";
import { getUnreadNotificationCount } from "@/lib/notifications/queries";
import { computeStreak, getActivePlan } from "@/lib/planner/queries";
import { getProfile } from "@/lib/profile";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { SignOutRow } from "./SignOutButton";
import { ProfileInfo } from "./ProfileInfo";
import { ProfileCard } from "./ProfileCard";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.account.metaTitle };
}

/** Account screen (sketch 05). Level/XP wait on Courses; Streak is real, from Planner (Phase 2). */
export default async function AccountPage() {
  const [{ m, locale }, profile, plan] = await Promise.all([getMessages(), getProfile(), getActivePlan()]);
  if (isSupabaseConfigured && !profile) redirect("/auth/login?next=/account");

  const [streak, isAdmin, unreadCount, purchasedCourses] = await Promise.all([plan ? computeStreak(plan.id) : Promise.resolve(null), getAdminCandidate(), getUnreadNotificationCount(), getPurchasedCourses()]);
  const t = m.account;
  const fa = locale !== "en";
  const stats: { label: string; Icon: ComponentType<SVGProps<SVGSVGElement>>; tone: string; value: string; soon: boolean }[] = [
    { label: t.stats.level, Icon: LevelIcon, tone: "text-teal", value: "—", soon: true },
    { label: t.stats.xp, Icon: StarIcon, tone: "text-blush", value: "—", soon: true },
    { label: t.stats.streak, Icon: FlameIcon, tone: "text-danger/80", value: streak === null ? "—" : formatNumber(streak, locale), soon: false },
  ];

  return (
    <div className="kf-account animate-fade-up">
      {/* Logo at the start; settings sits next to it, the guide at the outer edge — mirrored for Persian and English */}
      <header className="mb-5 flex items-center justify-between gap-3">
        <h1 className="font-display text-lg font-bold text-ink">{t.title}</h1>
        <div className="flex items-center gap-2">
            <HeaderIconLink href="/account/settings" label={t.settings}>
              <SettingsIcon width={20} height={20} />
            </HeaderIconLink>
            <HeaderIconLink href="/notifications" label={m.home.notifications} badge={unreadCount > 0}>
              <BellIcon width={20} height={20} />
            </HeaderIconLink>
            <HeaderIconLink href="/account/help/guide" label={m.guide.helpRow.title}>
              <GuideIcon width={20} height={20} />
            </HeaderIconLink>
        </div>
      </header>

      {!isSupabaseConfigured && (
        <div className="mb-6">
          <Notice>{t.notConfigured}</Notice>
        </div>
      )}

      <div className="section-content">
        <div className="kf-profile-glass">
          <ProfileCard name={profile?.name || (fa ? "کاربر کوریافارسی" : "KoreaFarsi user")} email={profile?.user.email} avatarKey={profile?.avatarKey ?? null} fa={fa} editLabel={t.editProfile} stats={stats.map(({ label, Icon, tone, value }) => ({ label, Icon, tone, value }))} />
          {profile && <ProfileInfo phone={profile.phone ?? null} birthDate={profile.birthDate ?? null} email={profile.user.email ?? ""} userId={profile.user.id} fa={fa} />}
        </div>
        <Link href={purchasedCourses.length > 0 || plan ? "/planner" : "/courses"} className="row progress-banner">
          <ApprovedAccountIcon name="rocket" /><span className="row-copy"><strong>{purchasedCourses.length > 0 || plan
            ? plan
              ? (fa ? "برنامه و پیشرفت یادگیری‌ات را ببین." : "View your learning plan and progress.")
              : (fa ? "دوره‌ات فعال است؛ برنامه‌ریزی و ثبت پیشرفت را شروع کن." : "Your course is active. Start planning and tracking progress.")
            : (fa ? "ثبت پیشرفت با راه‌اندازی دوره‌ها شروع می‌شود." : "Progress tracking starts when courses go live.")}</strong></span>
          <ApprovedAccountIcon name="chevron" className="chev" />
        </Link>
        {isAdmin && <section className="acc-admin-wrap">
          <h2 className="acc-group-label">{fa ? "مدیریت پلتفرم" : "Platform management"}</h2>
          <div className="pane list-group acc-raised">
            <AccountRow href="/admin" art="admin" title={t.items.admin.title} body={t.items.admin.body} />
            <AccountRow href="/admin/users" art="users" title={t.items.usersPanel.title} body={t.items.usersPanel.body} />
          </div>
        </section>}
        <h2 className="acc-group-label">{fa ? "یادگیری و خرید" : "Learning & purchases"}</h2>
        <div className="pane list-group acc-raised">
          <AccountRow href="/account/receipts" art="receipts" title={fa ? "رسیدهای خرید" : "Purchase receipts"} body={fa ? "سابقهٔ پرداخت‌ها و رسیدها" : "Payment history and receipts"} />
          <AccountRow href="/courses" art="courses" title={t.items.courses.title} body={t.items.courses.body} />
          <AccountRow href="/library" art="library" title={t.items.books.title} body={t.items.books.body} />
          <AccountRow href="/planner" art="planner" title={t.items.planner.title} body={t.items.planner.body} />
        </div>
        <h2 className="acc-group-label">{fa ? "تنظیمات و پشتیبانی" : "Settings & support"}</h2>
        <div className="pane list-group acc-raised">
          <AccountRow href="/account/settings" art="settings" title={fa ? "تنظیمات برنامه" : "App settings"} body={fa ? "زبان، اعلان‌ها، ظاهر، حریم خصوصی" : "Language, notifications, appearance, privacy"} />
          <AccountRow href="/account/devices" art="devices" title={t.items.devices.title} body={t.items.devices.body} />
          <AccountRow href="/account/updates" art="updates" title={t.items.updates.title} body={t.items.updates.body} />
          <AccountRow href="/account/help" art="help" title={t.items.help.title} body={t.items.help.body} />
          {profile && <SignOutRow label={t.signOut} />}
        </div>
      </div>

    </div>
  );
}

function AccountRow({ href, art, title, body }: { href: string; art: keyof typeof accountArt; title: string; body?: string }) {
  return <Link href={href} className="row list-row"><ApprovedAccountIcon name={art} /><span className="row-copy"><strong>{title}</strong><small className="quiet">{body}</small></span><ApprovedAccountIcon name="chevron" className="chev" /></Link>;
}
