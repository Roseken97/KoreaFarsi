import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ComponentType, SVGProps } from "react";
import {
  ChevronIcon,
  BellIcon,
  GuideIcon,
  BooksStackIcon,
  ShoppingBagIcon,
  FlameIcon,
  GlobeIcon,
  HelpIcon,
  LevelIcon,
  LibraryIcon,
  PlannerIcon,
  SettingsIcon,
  PeopleIcon,
  ShieldIcon,
  SparkleIcon,
  StarIcon,
  TrophyIcon,
} from "@/components/icons";
import { HeaderIconLink, PageHeader } from "@/components/shell/PageHeader";
import { ListGroup, ListRow } from "@/components/ui/ListRow";
import { Notice } from "@/components/ui/Notice";
import { getAdminCandidate } from "@/lib/admin";
import { formatNumber } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/server";
import { getUnreadNotificationCount } from "@/lib/notifications/queries";
import { computeStreak, getActivePlan } from "@/lib/planner/queries";
import { getProfile } from "@/lib/profile";
import { getMyReceipts } from "@/lib/payments/receipts";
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

  const [streak, isAdmin, unreadCount, receipts] = await Promise.all([plan ? computeStreak(plan.id) : Promise.resolve(null), getAdminCandidate(), getUnreadNotificationCount(), profile ? getMyReceipts(1) : Promise.resolve([])]);
  const t = m.account;
  const fa = locale !== "en";
  const stats: { label: string; Icon: ComponentType<SVGProps<SVGSVGElement>>; tone: string; value: string; soon: boolean }[] = [
    { label: t.stats.level, Icon: LevelIcon, tone: "text-teal", value: "—", soon: true },
    { label: t.stats.xp, Icon: StarIcon, tone: "text-blush", value: "—", soon: true },
    { label: t.stats.streak, Icon: FlameIcon, tone: "text-danger/80", value: streak === null ? "—" : formatNumber(streak, locale), soon: false },
  ];

  return (
    <div className="animate-fade-up">
      {/* Logo at the start; settings sits next to it, the guide at the outer edge — mirrored for Persian and English */}
      <PageHeader
        actions={
          <>
            <HeaderIconLink href="/account/settings" label={t.settings}>
              <SettingsIcon width={20} height={20} />
            </HeaderIconLink>
            <HeaderIconLink href="/notifications" label={m.home.notifications} badge={unreadCount > 0}>
              <BellIcon width={20} height={20} />
            </HeaderIconLink>
            <HeaderIconLink href="/account/help/guide" label={m.guide.helpRow.title}>
              <GuideIcon width={20} height={20} />
            </HeaderIconLink>
          </>
        }
      />

      {!isSupabaseConfigured && (
        <div className="mb-6">
          <Notice>{t.notConfigured}</Notice>
        </div>
      )}

      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6">
        <div className="flex min-w-0 flex-col gap-4">
          <ProfileCard name={profile?.name || t.title} email={profile?.user.email} avatarKey={profile?.avatarKey ?? null} fa={fa} editLabel={t.editProfile} stats={stats.map(({ label, Icon, tone, value }) => ({ label, Icon, tone, value }))} />

          {profile && <ProfileInfo phone={profile.phone ?? null} birthDate={profile.birthDate ?? null} email={profile.user.email ?? ""} userId={profile.user.id} fa={fa} />}

          {/* Progress tracking starts with the courses */}
          <Link href="/courses" className="mx-auto flex w-[92%] items-center gap-2.5 rounded-full bg-[linear-gradient(135deg,#8f6af5,#6a46d8)] px-4 py-2 text-white shadow-[0_10px_22px_-14px_rgba(106,70,216,0.8)] transition active:scale-[0.99]">
            <RocketGlyph />
            <span className="flex-1 text-[12.5px] font-semibold">{fa ? "ثبت پیشرفت با راه‌اندازی دوره‌ها شروع می‌شود." : "Progress tracking starts once the courses are live."}</span>
            <ChevronIcon width={16} height={16} />
          </Link>

        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <ListGroup>
            <ListRow href="/account/receipts" Icon={ShoppingBagIcon} title={fa ? "رسیدهای خرید" : "Purchase receipts"} body={fa ? `${formatNumber(receipts.length, locale)} خرید پرداخت‌شده` : `${receipts.length} paid purchase${receipts.length === 1 ? "" : "s"}`} tone="bg-sage-soft text-teal-deep" />
            <ListRow href="/courses" Icon={BooksStackIcon} title={t.items.courses.title} body={t.items.courses.body} tone="bg-sage-soft text-teal-deep" />
            <ListRow href="/library" Icon={LibraryIcon} title={t.items.books.title} body={t.items.books.body} tone="bg-sage-soft text-teal-deep" />
            <ListRow href="/planner" Icon={PlannerIcon} title={t.items.planner.title} body={t.items.planner.body} tone="bg-sage-soft text-teal-deep" />
            <ListRow href="/account/achievements" Icon={TrophyIcon} title={t.items.achievements.title} body={t.items.achievements.body} tone="bg-sage-soft text-teal-deep" />
            {isAdmin && <ListRow href="/admin" Icon={ShieldIcon} title={t.items.admin.title} body={t.items.admin.body} tone="bg-violet text-white" />}
            {isAdmin && <ListRow href="/admin/users" Icon={PeopleIcon} title={t.items.usersPanel.title} body={t.items.usersPanel.body} tone="bg-violet text-white" />}
          </ListGroup>

          <ListGroup>
            <ListRow href="/account/language" Icon={GlobeIcon} title={t.items.language.title} body={t.items.language.body} />
            <ListRow href="/account/settings" Icon={SettingsIcon} title={t.items.settings.title} body={t.items.settings.body} />
            <ListRow href="/account/devices" Icon={ShieldIcon} title={t.items.devices.title} body={t.items.devices.body} />
            <ListRow href="/account/updates" Icon={SparkleIcon} title={t.items.updates.title} body={t.items.updates.body} />
            <ListRow href="/account/help" Icon={HelpIcon} title={t.items.help.title} body={t.items.help.body} />
            {profile && <SignOutRow label={t.signOut} />}
          </ListGroup>
        </div>
      </div>
    </div>
  );
}

function RocketGlyph() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 rtl:-scale-x-100">
      <path d="M14.5 4.5c2.5-1 4.6-1 5.5-.5.5.9.5 3-.5 5.5-1.2 3-3.8 5.8-7 7.5l-4.5-4.5c1.7-3.2 4.5-5.8 6.5-8z" />
      <circle cx="15.5" cy="8.5" r="1.6" />
      <path d="M8 12 5 11.5l2.5-3h3M12 16l.5 3 3-2.5v-3M6.5 16.5 4 20M8.5 18.5 7 21M5.5 14.5 3 16" />
    </svg>
  );
}
