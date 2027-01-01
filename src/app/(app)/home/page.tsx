import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { TicketIcon } from "@/components/icons";
import { VocabReviewCard } from "@/components/vocab/VocabReviewCard";
import { GuideNudge } from "@/components/home/GuideNudge";
import { homeArt, homeCardArt } from "@/components/home/approved-home-art";
import { Hero } from "@/components/shell/Hero";
import { HomeTodayPlan } from "@/components/planner/HomeTodayPlan";
import { Avatar } from "@/components/ui/Avatar";
import { CoverMedia } from "@/components/media/CoverMedia";
import { getCardImages, getCardVideos } from "@/lib/card-images/queries";
import { getContinueCard } from "@/lib/courses/queries";
import { fmt, formatNumber, type Messages } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/server";
import { getUnreadNotificationCount } from "@/lib/notifications/queries";
import { ensureWelcomeNotification } from "@/lib/notifications/actions";
import { getTodayTasks } from "@/lib/planner/queries";
import { getProfile } from "@/lib/profile";
import AuthorizedAnnouncementPopup from "@/components/notifications/AuthorizedAnnouncementPopup";
import { NOINDEX } from "@/lib/seo";
import "@/components/home/approved-home.css";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.home.metaTitle, robots: NOINDEX };
}
type CardKey = keyof Messages["home"]["cards"];
const CARDS: { key: CardKey; href: string; fa: string; en: string; bodyFa: string; bodyEn: string }[] = [
  { key: "courses", href: "/courses", fa: "دوره‌های من", en: "My Courses", bodyFa: "یادگیری رو ادامه بده", bodyEn: "Keep learning, step by step" },
  { key: "bookstore", href: "/shop/bookstore", fa: "فروشگاه", en: "Shop", bodyFa: "دوره‌ها، کتاب‌ها و منابع آموزشی", bodyEn: "Courses, books and learning resources" },
  { key: "aiHub", href: "/ai-hub", fa: "دستیار هوشمند", en: "AI Assistant", bodyFa: "سؤال‌هات رو از دستیار بپرس", bodyEn: "Ask your assistant" },
  { key: "koreaLife", href: "/korea-life", fa: "HaruKorea", en: "HaruKorea", bodyFa: "کره رو فراتر از درس بشناس", bodyEn: "Discover Korea beyond the lessons" },
];

export default async function HomePage() {
  const [{ m, locale }, profile, { plan, tasks }, continueCard, images, videos] = await Promise.all([
    getMessages(), getProfile(), getTodayTasks(), getContinueCard(), getCardImages(), getCardVideos(),
  ]);
  if (profile?.user.id) await ensureWelcomeNotification(profile.user.id);
  const unreadCount = await getUnreadNotificationCount();
  const t = m.home;
  const fa = locale !== "en";
  const firstName = profile?.name?.split(/\s+/)[0] ?? null;
  const donePct = continueCard?.total ? Math.round((continueCard.done / continueCard.total) * 100) : 0;

  return (
    <div id="home-view" className="page">
      <AuthorizedAnnouncementPopup />
      <header className="header">
        <Link href={profile ? "/account" : "/auth/welcome"} aria-label={t.profile} className="profile">
          {profile ? <span className="avatar"><Avatar name={profile.name} email={profile.user.email} avatarKey={profile.avatarKey} customAvatarUrl={profile.customAvatarUrl} size={42} /></span> :
            <span className="avatar" aria-hidden="true" dangerouslySetInnerHTML={{ __html: homeArt.avatar }} />}
          <span className="greeting">
            <small lang="ko">{t.greeting} 👋</small>
            <strong>{firstName ? fmt(t.welcomeNamed, { name: firstName }) : t.welcomeGuest}</strong>
          </span>
        </Link>
        <div className="tools">
          <Link href="/notifications" aria-label={t.notifications} className="iconbtn">
            <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: homeArt.notifications }} />
            {unreadCount > 0 && <span className="kf-home-notification-dot" aria-hidden="true" />}
          </Link>
          <Link href="/account/help/tickets" aria-label={m.account.helpPage.ticketsCta.title} title={m.account.helpPage.ticketsCta.title} className="iconbtn">
            <TicketIcon />
          </Link>
          <GuideNudge href="/account/help/guide" label={m.guide.helpRow.title} compact>
            <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: homeArt.guide }} />
          </GuideNudge>
        </div>
      </header>

      <Hero placement="home" locale={locale} fallbackClassName="hero" heightClassName="kf-home-hero-carousel h-48">
        <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: homeArt.branch + homeArt.sky }} />
        <div className="hero-copy">
          <span className="home-only-brand" dir="ltr">
            <Image src="/kf-exact/home-logo.png" alt="" width={28} height={28} priority />
            <strong>KoreaFarsi</strong>
          </span>
          <h1>{fa ? <>قدم‌های کوچک،<br />تغییرهای بزرگ.</> : <>Small steps,<br />big changes.</>}</h1>
          <small lang="ko">{t.hero.ko}</small>
        </div>
      </Hero>

      <div className="grid" id="grid">
        {CARDS.map(({ key, href, fa: faTitle, en, bodyFa, bodyEn }) => {
          const card = t.cards[key]; const art = homeCardArt[key];
          const image = images[`home.${key}`]; const video = videos[`home.${key}`];
          return (
            <Link key={key} href={href} className={`main-card ${art.kind}`}>
              {image || video ? <span className="kf-home-admin-media"><CoverMedia image={image} video={video} sizes="200px" /></span> : null}
              <span className="arrow" aria-hidden="true" dangerouslySetInnerHTML={{ __html: art.arrow }} />
              {art.icon && <span className="category-icon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: art.icon }} />}
              <div className="card-art original-art" aria-hidden="true" dangerouslySetInnerHTML={image || video ? undefined : { __html: art.art }} />
              <span className="card-info">
                <small className="ko" lang="ko">{card.ko}</small>
                <strong>{fa ? faTitle : en}</strong>
                <p>{fa ? bodyFa : bodyEn}</p>
              </span>
            </Link>
          );
        })}
      </div>
      <VocabReviewCard locale={locale} approvedHome />

      <section className="section">
        <h2>{t.continue.title}</h2>
        {continueCard ? (
          <Link href={continueCard.nextLessonId ? `/courses/${continueCard.course.slug}/lessons/${continueCard.nextLessonId}` : `/courses/${continueCard.course.slug}`} className="white-card">
            <span className="local-icon" dangerouslySetInnerHTML={{ __html: homeArt.local }} aria-hidden="true" />
            <span className="text">
              <strong dir="auto">{fa ? continueCard.course.title : continueCard.course.title_en || continueCard.course.title}</strong>
              <p>{continueCard.total > 0 ? fmt(m.courses.progress, { done: formatNumber(continueCard.done, locale), total: formatNumber(continueCard.total, locale) }) : m.courses.startCta}</p>
              <span className="subprogress"><span style={{ display:"block", width:`${donePct}%`, height:"100%", background:"#a991d7", borderRadius:"inherit" }} /></span>
            </span>
            <span className="play" aria-hidden="true">▶</span>
          </Link>
        ) : (
          <div className="white-card">
            <span className="local-icon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: homeArt.local }} />
            <span className="text"><strong>{t.continue.emptyTitle}</strong><p>{t.continue.emptyBody}</p><div className="subprogress" /></span>
            <span className="play" aria-hidden="true">▶</span>
          </div>
        )}
      </section>
      <section className="section">
        <div className="kf-today-heading">
          <h2>{t.today.title}</h2>
          {plan && (
            <Link href="/planner" className="kf-today-all">
              {fa ? "همهٔ فعالیت‌ها" : "All activities"}
              <span aria-hidden="true">›</span>
            </Link>
          )}
        </div>
        <div className="white-card today">
          {!plan ? (
            <>
              <p>{t.today.soon}</p>
              <Link href="/planner" prefetch={false} className="setup">{m.planner.setupCta}</Link>
            </>
          ) : tasks.length === 0 ? (
            <p>{m.planner.today.empty}</p>
          ) : (
            <HomeTodayPlan tasks={tasks} />
          )}
        </div>
      </section>
    </div>
  );
}
