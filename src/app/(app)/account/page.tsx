import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ComponentType, SVGProps } from "react";
import {
  ChevronIcon,
  BellIcon,
  GuideIcon,
  BooksStackIcon,
  FlameIcon,
  GlobeIcon,
  HelpIcon,
  LevelIcon,
  LibraryIcon,
  PencilIcon,
  PlannerIcon,
  SettingsIcon,
  PeopleIcon,
  ShieldIcon,
  SparkleIcon,
  StarIcon,
  TrophyIcon,
} from "@/components/icons";
import { HeaderIconLink, PageHeader } from "@/components/shell/PageHeader";
import { Avatar } from "@/components/ui/Avatar";
import { ListGroup, ListRow } from "@/components/ui/ListRow";
import { Notice } from "@/components/ui/Notice";
import { getAdminCandidate } from "@/lib/admin";
import { formatNumber } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/server";
import { getUnreadNotificationCount } from "@/lib/notifications/queries";
import { computeStreak, getActivePlan } from "@/lib/planner/queries";
import { getProfile } from "@/lib/profile";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { SignOutRow } from "./SignOutButton";
import { ProfileInfo } from "./ProfileInfo";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.account.metaTitle };
}

/** Account screen (sketch 05). Level/XP wait on Courses; Streak is real, from Planner (Phase 2). */
export default async function AccountPage() {
  const [{ m, locale }, profile, plan] = await Promise.all([getMessages(), getProfile(), getActivePlan()]);
  if (isSupabaseConfigured && !profile) redirect("/auth/login?next=/account");

  const [streak, isAdmin, unreadCount] = await Promise.all([plan ? computeStreak(plan.id) : Promise.resolve(null), getAdminCandidate(), getUnreadNotificationCount()]);
  const t = m.account;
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
          {/* Profile: picture at the start side (right in Persian, left in English), name and motto beside it */}
          <section className="flex items-center gap-4">
            <Link href="/account/profile" className="relative shrink-0 rounded-full p-1 ring-2 ring-violet/30" aria-label={t.editProfile}>
              <Avatar name={profile?.name} email={profile?.user.email} avatarKey={profile?.avatarKey} size={92} className="shadow-soft" />
              <span className="absolute -end-0.5 bottom-0.5 grid size-8 place-items-center rounded-full bg-violet text-white ring-[3px] ring-white">
                <PencilIcon width={15} height={15} />
              </span>
            </Link>
            <div className="min-w-0">
              <h1 className="truncate font-display text-[28px] leading-tight font-bold">{profile?.name || t.title}</h1>
              <p className="mt-1 text-sm text-ink-soft">{t.motto}</p>
            </div>
          </section>

          {/* Progress tiles: label then value in Persian, value then label in English */}
          <ul className="grid grid-cols-3 gap-2.5">
            {stats.map(({ label, Icon, tone, value }) => (
              <li key={label} className={`flex flex-col items-center gap-0.5 rounded-2xl bg-surface px-2 py-2.5 text-center shadow-soft`}>
                <Icon width={20} height={20} className={tone} />
                {locale === "en" ? (
                  <>
                    <span className={`mt-1 font-display text-lg leading-6 font-bold text-ink`}>{value}</span>
                    <span className="text-[12px] text-ink-soft">{label}</span>
                  </>
                ) : (
                  <>
                    <span className="mt-1 text-[12.5px] text-ink-soft">{label}</span>
                    <span className="font-display text-lg leading-6 font-bold text-ink">{value}</span>
                  </>
                )}
              </li>
            ))}
          </ul>

          {/* Progress tracking starts with the courses */}
          <Link href="/courses" className="flex items-center gap-3 rounded-full bg-[linear-gradient(135deg,#8f6af5,#6a46d8)] px-5 py-3.5 text-white shadow-[0_14px_28px_-14px_rgba(106,70,216,0.8)] transition active:scale-[0.99]">
            <RocketGlyph />
            <span className="flex-1 text-[14px] font-semibold">{locale === "en" ? "Progress tracking starts once the courses are live." : "ثبت پیشرفت با راه‌اندازی دوره‌ها شروع می‌شود."}</span>
            <ChevronIcon width={20} height={20} />
          </Link>

          {profile && <ProfileInfo phone={profile.phone ?? null} birthDate={profile.birthDate ?? null} email={profile.user.email ?? ""} userId={profile.user.id} fa={locale !== "en"} />}

          {/* Motivational banner */}
          <section className="flex items-center gap-3 rounded-card bg-blush-soft/70 p-4">
            <SparkleIcon width={22} height={22} className="shrink-0 text-blush" />
            <p className="text-sm font-medium text-ink">{t.banner}</p>
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <ListGroup>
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
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 rtl:-scale-x-100">
      <path d="M14.5 4.5c2.5-1 4.6-1 5.5-.5.5.9.5 3-.5 5.5-1.2 3-3.8 5.8-7 7.5l-4.5-4.5c1.7-3.2 4.5-5.8 6.5-8z" />
      <circle cx="15.5" cy="8.5" r="1.6" />
      <path d="M8 12 5 11.5l2.5-3h3M12 16l.5 3 3-2.5v-3M6.5 16.5 4 20M8.5 18.5 7 21M5.5 14.5 3 16" />
    </svg>
  );
}
