import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ComponentType, SVGProps } from "react";
import { SakuraBranch } from "@/components/brand/SakuraBranch";
import { SeoulSkyline } from "@/components/brand/SeoulSkyline";
import { Hero } from "@/components/shell/Hero";
import {
  ArrowForwardIcon,
  BellIcon,
  BooksStackIcon,
  LanternIcon,
  PlayIcon,
  RobotIcon,
  ShoppingBagIcon,
} from "@/components/icons";
import { AiHubArt, CoursesArt, KoreaLifeArt, ShopArt } from "@/components/illustrations/HomeCardArt";
import { MotionCard } from "@/components/motion/MotionCard";
import { HomeTodayRing } from "@/components/planner/HomeTodayRing";
import { HeaderIconLink } from "@/components/shell/PageHeader";
import { ButtonLink } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { CoverMedia } from "@/components/media/CoverMedia";
import { getCardImages, getCardVideos } from "@/lib/card-images/queries";
import { getContinueCard } from "@/lib/courses/queries";
import { fmt, formatNumber, type Locale, type Messages } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/server";
import { getUnreadNotificationCount } from "@/lib/notifications/queries";
import { getTodayTasks } from "@/lib/planner/queries";
import { getProfile } from "@/lib/profile";
import { MESH, MESH_SHADOW } from "@/lib/ui/mesh";
import { NOINDEX } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.home.metaTitle, robots: NOINDEX };
}

type CardKey = keyof Messages["home"]["cards"];

/**
 * Polished-colorful recipe: a layered mesh gradient (base color + two tinted
 * radial blobs from neighboring palette hues) instead of a flat single fill,
 * a grain texture to kill the flat-vector look, a restrained realistic
 * shadow (not a neon glow), and an editorial layout — icon chip top-start,
 * a large low-opacity Korean glyph as a background watermark, title/body
 * anchored bottom-start, and a small "go" affordance top-end.
 */
/**
 * `noChip`: no icon chip in the top corner (the AI Hub card, at Rose's request).
 * `Art`: the card's soft-3D illustration, shown when no photo is uploaded for it.
 */
type SvgComponent = ComponentType<SVGProps<SVGSVGElement>>;
const CARDS: { key: CardKey; href: string; Icon: SvgComponent; Art: SvgComponent; color: keyof typeof MESH; text: string; noChip?: boolean }[] = [
  { key: "courses", href: "/courses", Icon: BooksStackIcon, Art: CoursesArt, color: "violet", text: "text-ink" },
  { key: "bookstore", href: "/shop/bookstore", Icon: ShoppingBagIcon, Art: ShopArt, color: "clay", text: "text-ink" },
  { key: "aiHub", href: "/ai-hub", Icon: RobotIcon, Art: AiHubArt, color: "indigo", text: "text-ink", noChip: true },
  { key: "koreaLife", href: "/korea-life", Icon: LanternIcon, Art: KoreaLifeArt, color: "mint", text: "text-ink" },
];

export default async function HomePage() {
  const [{ m, locale }, profile, { plan, tasks }, continueCard, unreadCount, images, videos] = await Promise.all([
    getMessages(),
    getProfile(),
    getTodayTasks(),
    getContinueCard(),
    getUnreadNotificationCount(),
    getCardImages(),
    getCardVideos(),
  ]);
  const t = m.home;
  const firstName = profile?.name?.split(/\s+/)[0] ?? null;
  const donePct = continueCard?.total ? Math.round((continueCard.done / continueCard.total) * 100) : 0;

  return (
    <div className="animate-fade-up">
      <header className="flex items-center justify-between gap-3">
        <Link href={profile ? "/account" : "/auth/welcome"} aria-label={t.profile} className="flex min-w-0 items-center gap-3">
          <Avatar name={profile?.name} email={profile?.user.email} avatarKey={profile?.avatarKey} size={48} className="shadow-soft" />
          <span className="min-w-0">
            <span lang="ko" className="block text-sm text-ink-soft">
              {t.greeting} 👋
            </span>
            <span className="block truncate font-display text-lg font-semibold">
              {firstName ? fmt(t.welcomeNamed, { name: firstName }) : t.welcomeGuest}
            </span>
          </span>
        </Link>
        <HeaderIconLink href="/notifications" label={t.notifications} badge={unreadCount > 0}>
          <BellIcon width={20} height={20} />
        </HeaderIconLink>
      </header>

      {/* Hero — shows the active /admin/announcements banner, or this default message */}
      <div className="mt-8">
        <Hero placement="home" locale={locale}>
          <span className="absolute -top-10 -start-10 size-32 rounded-full bg-white/30 blur-2xl" aria-hidden="true" />
          <span className="absolute end-6 top-10 size-16 rounded-full bg-blush/20 blur-xl" aria-hidden="true" />
          <SakuraBranch className="absolute -top-2 -end-2 w-40 rtl:-scale-x-100" />
          <SeoulSkyline className="absolute! inset-x-0 bottom-0 h-24" />
          <div className="relative p-6">
            <p className="max-w-[14rem] font-display text-2xl leading-snug font-semibold text-ink">
              {t.hero.message}
            </p>
            <p lang="ko" className="mt-2 text-sm text-ink-soft">
              {t.hero.ko}
            </p>
          </div>
          {plan && (
            <div className="absolute bottom-3 start-3 flex items-center gap-2 rounded-full bg-surface/90 py-1.5 ps-1.5 pe-3.5 shadow-soft backdrop-blur">
              <Avatar name={profile?.name} email={profile?.user.email} avatarKey={profile?.avatarKey} size={28} />
              <span className="text-xs font-semibold text-ink">{t.today.title}</span>
            </div>
          )}
        </Hero>
      </div>

      {/* Main sections — polished colorful: mesh gradient + grain, editorial layout, Korean name as a small label */}
      <section className="mt-8 grid grid-cols-2 gap-4">
        {CARDS.map(({ key, href, Icon, Art, color, text, noChip }) => {
          const card = t.cards[key];
          const photo = images[`home.${key}`];
          const video = videos[`home.${key}`];
          return (
            <MotionCard
              key={key}
              href={href}
              style={{ backgroundImage: MESH[color] }}
              className={`card-grain group @container relative flex min-h-56 flex-col justify-between ${photo || video ? "gap-5" : "gap-1"} overflow-hidden rounded-hero p-4 ${MESH_SHADOW[color]}`}
            >
              {/* the photo fades out toward the bottom so the title sits on the card color */}
              {photo || video ? <CoverMedia image={photo} video={video} sizes="220px" className="object-cover [mask-image:linear-gradient(to_bottom,black_40%,transparent_82%)]" /> : null}
              <div className="relative flex items-start justify-between">
                {noChip ? (
                  <span />
                ) : (
                  <span className={`grid size-9 place-items-center rounded-xl bg-white/55 shadow-[0_6px_14px_-8px_rgb(30_35_64/0.35)] ${text}`}>
                    <Icon width={18} height={18} />
                  </span>
                )}
                <span className={`grid size-9 place-items-center rounded-full bg-white/55 shadow-[0_6px_14px_-8px_rgb(30_35_64/0.35)] transition-transform duration-300 group-hover:translate-x-0.5 ${text} rtl:group-hover:-translate-x-0.5`}>
                  <ArrowForwardIcon width={16} height={16} />
                </span>
              </div>

              {!photo && (
                <Art className="relative -mt-4 h-24 w-full drop-shadow-[0_10px_16px_rgb(30_35_64/0.18)] transition-transform duration-500 group-hover:-translate-y-1" />
              )}

              <span className="relative">
                <span lang="ko" className={`block text-xs leading-none font-semibold tracking-wide ${text} opacity-85`} aria-hidden="true">
                  {card.ko}
                </span>
                <span className={`mt-1.5 block font-display text-base leading-tight font-semibold ${text}`}>{card.title}</span>
                <span className={`mt-1 block text-[13px] leading-5 font-medium ${text}`}>{card.body}</span>
              </span>
            </MotionCard>
          );
        })}
      </section>

      {/* Interactive practice — the night-violet look of the practice section itself. */}
      <MotionCard
        href="/practice"
        className="relative mt-4 flex min-h-28 items-center gap-4 overflow-hidden rounded-hero bg-[radial-gradient(120%_120%_at_0%_0%,#5a2db0_0%,#2a1263_60%,#170a3d_100%)] p-4 text-white shadow-[0_18px_34px_-20px_rgba(60,20,140,0.9)]"
      >
        <Image src="/practice/lesson-listen.webp" alt="" width={120} height={120} unoptimized className="relative size-16 shrink-0" />
        <span className="relative min-w-0 flex-1">
          <span className="block font-display text-lg font-bold">{m.practice.homeTitle}</span>
          <span className="mt-0.5 block text-[13px] leading-6 text-white/75">{m.practice.homeBody}</span>
        </span>
        <span className="relative grid size-9 shrink-0 place-items-center rounded-full bg-white/15">
          <ArrowForwardIcon width={16} height={16} />
        </span>
      </MotionCard>

      <div className="mt-8 grid gap-6">
        {/* Continue Your Journey — circular progress + color block, real once a course exists */}
        <section>
          <h2 className="font-display text-xl font-semibold">{t.continue.title}</h2>
          {continueCard ? (
            <MotionCard
              href={continueCard.nextLessonId ? `/courses/${continueCard.course.slug}/lessons/${continueCard.nextLessonId}` : `/courses/${continueCard.course.slug}`}
              className="mt-3 flex items-center gap-4 rounded-card bg-surface p-4 shadow-soft"
              tilt={false}
            >
              <div className="relative grid size-16 shrink-0 place-items-center">
                <svg viewBox="0 0 40 40" className="absolute inset-0 -rotate-90">
                  <defs>
                    <linearGradient id="continue-ring-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="var(--color-violet)" />
                      <stop offset="100%" stopColor="var(--color-clay)" />
                    </linearGradient>
                  </defs>
                  <circle cx="20" cy="20" r="17" fill="none" strokeWidth="4" className="stroke-line" />
                  <circle
                    cx="20"
                    cy="20"
                    r="17"
                    fill="none"
                    strokeWidth="4"
                    strokeLinecap="round"
                    stroke="url(#continue-ring-gradient)"
                    pathLength={100}
                    strokeDasharray="100"
                    strokeDashoffset={100 - donePct}
                  />
                </svg>
                <span className="text-sm font-bold text-ink" dir="ltr">
                  {donePct}%
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-ink" dir="auto">
                  {locale === "en" ? continueCard.course.title_en || continueCard.course.title : continueCard.course.title}
                </p>
                <p className="mt-0.5 text-[13px] leading-5 text-ink-soft">
                  {continueCard.total > 0 ? fmt(m.courses.progress, { done: formatNumber(continueCard.done, locale as Locale), total: formatNumber(continueCard.total, locale as Locale) }) : m.courses.startCta}
                </p>
              </div>
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-violet text-white" aria-hidden="true">
                <PlayIcon width={18} height={18} />
              </span>
            </MotionCard>
          ) : (
            <div className="mt-3 flex items-center gap-4 rounded-card bg-surface p-4 shadow-soft">
              <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-sage-soft text-teal-deep">
                <BooksStackIcon width={26} height={26} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-ink">{t.continue.emptyTitle}</p>
                <p className="mt-0.5 text-[13px] leading-5 text-ink-soft">{t.continue.emptyBody}</p>
                <div className="mt-2.5 h-1.5 rounded-full bg-line" />
              </div>
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-line text-surface" aria-hidden="true">
                <PlayIcon width={18} height={18} />
              </span>
            </div>
          )}
        </section>

        {/* Today's Plan — real tasks once a Planner plan exists (Phase 2) */}
        <section>
          <h2 className="font-display text-xl font-semibold">{t.today.title}</h2>
          <div className="mt-3 rounded-card bg-surface p-4 shadow-soft">
            {!plan ? (
              <div className="flex flex-col items-center py-2 text-center">
                <p className="text-sm text-ink-soft">{t.today.soon}</p>
                <ButtonLink href="/planner" variant="dark" className="mt-3 w-auto! px-6">
                  {m.planner.setupCta}
                </ButtonLink>
              </div>
            ) : tasks.length === 0 ? (
              <p className="py-2 text-center text-sm text-ink-soft">{m.planner.today.empty}</p>
            ) : (
              <>
                <ul className="grid grid-cols-4 gap-2">
                  {tasks.map((task) => (
                    <HomeTodayRing key={task.id} task={task} />
                  ))}
                </ul>
                {tasks.every((task) => task.is_done) && (
                  <p className="mt-4 border-t border-line pt-3 text-center text-xs font-medium text-success">
                    {m.planner.today.allDone}
                  </p>
                )}
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
