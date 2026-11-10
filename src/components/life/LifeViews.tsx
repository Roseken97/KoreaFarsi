"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CoverMedia } from "@/components/media/CoverMedia";
import { VideoPlayer } from "@/components/media/VideoPlayer";
import { PlayGlyph } from "@/components/music/icons";
import { mostViewedOf, trendingOf } from "@/lib/shelves";
import { BookmarkI, CheckI, DownloadI, HeartI, PlaylistAddI, PlusI, SearchI, ShareI, TrashI, VerifiedI } from "@/components/podcast/icons";
import { BackButton, CARD, CategoryChips, GRAD, PodScreen, RoundButton, SectionTitle, compact } from "@/components/podcast/parts";
import { Avatar } from "@/components/ui/Avatar";
import type { AvatarKey } from "@/lib/avatars";
import type { CardImages, CardVideos } from "@/lib/card-images/slots";
import { addLifeArticleView, addLifeComment, addLifeView, deleteLifeComment, getLifeVideoUrl } from "@/lib/life/actions";
import { LIFE_CATEGORIES, type LifeArticle, type LifeCategory, type LifeComment, type LifePlaylist, type LifeVideo } from "@/lib/life/types";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { activeLine, formatTime } from "@/lib/music/lyrics";
import { useLife } from "./LifeProvider";
import { ArticleI, BriefcaseI, BuildingsI, BulbI, CapI, ClockI, EyeI, FlameI, GuideI, HeartPulseI, HomeI, LayersI, LinkI, PeopleI, PhoneI, PlaylistI, TrainI, TranscriptI, WalletI } from "./icons";

/* ---------- helpers ---------- */

const T = (fa: string, en: string | null, l: Locale) => (l === "en" ? en || fa : fa);
const vHref = (id: string) => `/korea-life/life/video/${id}`;
const listHref = (id: string) => `/korea-life/life/playlist/${id}`;
const articleHref = (id: string) => `/korea-life/life/article/${id}`;
const CAT_ICON: Record<"all" | LifeCategory, (s: number) => ReactNode> = {
  all: (s) => <HomeI size={s} />,
  daily: (s) => <BuildingsI size={s} />,
  work: (s) => <BriefcaseI size={s} />,
  study: (s) => <CapI size={s} />,
  health: (s) => <HeartPulseI size={s} />,
  money: (s) => <WalletI size={s} />,
  etiquette: (s) => <PeopleI size={s} />,
  facts: (s) => <BulbI size={s} />,
  tech: (s) => <PhoneI size={s} />,
  transport: (s) => <TrainI size={s} />,
};
/** "3 days ago" in the reader's language. */
function ago(iso: string, locale: Locale) {
  const s = (new Date(iso).getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(locale === "fa" ? "fa" : "en", { numeric: "auto" });
  for (const [unit, sec] of [["year", 31536000], ["month", 2592000], ["week", 604800], ["day", 86400], ["hour", 3600], ["minute", 60]] as const) {
    if (Math.abs(s) >= sec) return rtf.format(Math.round(s / sec), unit);
  }
  return rtf.format(0, "minute");
}
const Chevron = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className="rtl:-scale-x-100" aria-hidden="true">
    <path d="m9 6 6 6-6 6" />
  </svg>
);

function Row({ children }: { children: ReactNode }) {
  return <div className="pastel-cycle -mx-4 flex snap-x gap-3 overflow-x-auto overscroll-x-contain px-4 pb-2 [scrollbar-width:none]">{children}</div>;
}

function useFlash() {
  const [toast, setToast] = useState<string | null>(null);
  const flash = (t: string) => {
    setToast(t);
    setTimeout(() => setToast(null), 2200);
  };
  const node = toast ? <p className="fixed inset-x-0 bottom-32 z-[80] mx-auto w-fit rounded-full bg-ink px-4 py-2 text-xs text-white">{toast}</p> : null;
  return [flash, node] as const;
}

/* ---------- cards ---------- */

/** Featured / related card (reference): thumbnail with length, two-line title, views. */
export function VideoCard({ v, width }: { v: LifeVideo; width?: number }) {
  const { m, locale } = useI18n();
  return (
    <Link href={vHref(v.id)} className={`shrink-0 snap-start p-1.5 ${CARD} ${width ? "" : "w-full"}`} style={width ? { width } : undefined}>
      <span className="relative block aspect-[4/3] overflow-hidden rounded-[16px] bg-[linear-gradient(140deg,var(--mu-c),var(--mu-c))]">
        <CoverMedia image={v.thumbnail_url} video={null} sizes={`${width ?? 200}px`} still />
        {v.duration_seconds ? (
          <span dir="ltr" className="absolute end-2 bottom-1.5 rounded-md bg-black/55 px-1.5 text-[11px] font-semibold text-white tabular-nums">
            {formatTime(v.duration_seconds)}
          </span>
        ) : null}
      </span>
      <span className="mt-2 line-clamp-2 min-h-10 px-1 text-[13.5px] leading-5 font-bold" dir="auto">
        {T(v.title, v.title_en, locale)}
      </span>
      <span className="flex items-center gap-1 px-1 pt-1 pb-1 text-[11.5px] text-ink-soft">
        <EyeI size={14} />
        <bdi>{m.life.views.replace("{n}", compact(v.views, locale))}</bdi>
      </span>
    </Link>
  );
}

function VideoRow({ v, trailing }: { v: LifeVideo; trailing?: ReactNode }) {
  const { m, locale } = useI18n();
  const c = useLife();
  const ch = v.channel_id ? c.channelById.get(v.channel_id) : undefined;
  return (
    <li className={`flex items-center gap-2 p-2 ${CARD}`}>
      <Link href={vHref(v.id)} className="flex min-w-0 flex-1 items-center gap-3">
        <span className="relative h-[78px] w-[124px] shrink-0 overflow-hidden rounded-[16px] bg-[linear-gradient(140deg,var(--mu-c),var(--mu-c))]">
          <CoverMedia image={v.thumbnail_url} video={null} sizes="124px" still />
          {v.duration_seconds ? (
            <span dir="ltr" className="absolute end-1.5 bottom-1.5 rounded-md bg-black/55 px-1.5 text-[11px] font-semibold text-white tabular-nums">
              {formatTime(v.duration_seconds)}
            </span>
          ) : null}
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-[14px] leading-5 font-bold" dir="auto">
            {T(v.title, v.title_en, locale)}
          </span>
          <span className="mt-1 flex min-w-0 items-center gap-1.5 text-[12px] text-ink-soft">
            {ch && <bdi className="truncate">{T(ch.name, ch.name_en, locale)}</bdi>}
            {ch && <span aria-hidden>·</span>}
            <bdi className="shrink-0">{m.life.views.replace("{n}", compact(v.views, locale))}</bdi>
          </span>
        </span>
      </Link>
      {trailing}
    </li>
  );
}

/** Categories page tile (reference): photo on top, icon + centred title below, Korean word on the photo. */
function CategoryTile({ cat, image, video }: { cat: LifeCategory; image?: string; video?: string }) {
  const { m } = useI18n();
  const card = m.life.categoryCards[cat];
  const c = useLife();
  const fallback = c.videos.find((v) => v.category === cat)?.thumbnail_url ?? c.articles.find((a) => a.category === cat)?.cover_url ?? null;
  return (
    <Link href={`/korea-life/life/browse?cat=${cat}`} className={`block overflow-hidden ${CARD}`}>
      <span className="relative block aspect-[4/3] bg-[linear-gradient(140deg,var(--mu-c),var(--mu-d))]">
        <CoverMedia image={image ?? fallback} video={video ?? null} sizes="140px" />
        {!image && !video && !fallback && <span className="absolute inset-0 grid place-items-center text-(--mu-a)">{CAT_ICON[cat](40)}</span>}
        <span lang="ko" className="absolute start-1.5 top-1.5 rounded-full bg-black/25 px-2 py-0.5 text-[10.5px] font-semibold text-white backdrop-blur-md">
          {card.ko}
        </span>
      </span>
      <span className="flex min-h-[58px] flex-col items-center justify-center gap-0.5 px-1.5 py-2 text-center">
        <span className="line-clamp-2 text-[13px] leading-[1.35] font-extrabold">{card.title}</span>
      </span>
    </Link>
  );
}

/** Home row tile: photo with a frosted strip holding the icon and title. */
function CategoryCard({ cat, image, video, small = true }: { cat: LifeCategory; image?: string; video?: string; small?: boolean }) {
  const { m } = useI18n();
  const card = m.life.categoryCards[cat];
  const fallback = useLife().videos.find((v) => v.category === cat)?.thumbnail_url ?? null;
  return (
    <Link href={`/korea-life/life/browse?cat=${cat}`} className={`relative block overflow-hidden ${CARD} ${small ? "w-[148px] shrink-0 snap-start" : ""}`}>
      <span className={`relative block ${small ? "aspect-[4/3]" : "aspect-[5/4]"} bg-[linear-gradient(140deg,var(--mu-c),var(--mu-d))]`}>
        <CoverMedia image={image ?? fallback} video={video ?? null} sizes={small ? "150px" : "210px"} still={small} />
        {!image && !video && !fallback && <span className="absolute inset-0 grid place-items-center text-(--mu-a)/60">{CAT_ICON[cat](54)}</span>}
      </span>
      <span className="absolute inset-x-1.5 bottom-1.5 flex items-center gap-2.5 rounded-[16px] bg-white/85 px-3 py-2 backdrop-blur-md">
        <span className="shrink-0 text-(--mu-a)">{CAT_ICON[cat](small ? 20 : 26)}</span>
        <span className="min-w-0">
          <span className={`block truncate font-extrabold ${small ? "text-[13.5px]" : "text-[16px]"}`}>{small ? m.life.categories[cat] : card.title}</span>
        </span>
      </span>
    </Link>
  );
}

/** Reference article row: cover, title, summary, "3 days ago · 36K views", bookmark. */
function ArticleRow({ a }: { a: LifeArticle }) {
  const { m, locale } = useI18n();
  const c = useLife();
  const saved = c.savedArticles.includes(a.id);
  return (
    <li className={`flex items-center gap-2 p-2 ${CARD}`}>
      <Link href={articleHref(a.id)} className="flex min-w-0 flex-1 items-center gap-3">
        <span className="relative h-[78px] w-[124px] shrink-0 overflow-hidden rounded-[16px] bg-[linear-gradient(140deg,var(--mu-c),var(--mu-d))]">
          <CoverMedia image={a.cover_url} video={null} sizes="118px" still />
          {!a.cover_url && <span className="absolute inset-0 grid place-items-center text-(--mu-a)">{CAT_ICON[a.category](30)}</span>}
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-[14.5px] leading-5 font-extrabold" dir="auto">
            {T(a.title, a.title_en, locale)}
          </span>
          {a.summary && (
            <span className="mt-0.5 block truncate text-[12.5px] text-ink-soft" dir="auto">
              {T(a.summary, a.summary_en, locale)}
            </span>
          )}
          <span className="mt-1 flex min-w-0 items-center gap-1.5 text-[11.5px] text-ink-faint">
            <bdi className="truncate">{ago(a.created_at, locale)}</bdi>
            <span aria-hidden>·</span>
            <bdi className="shrink-0">{m.life.views.replace("{n}", compact(a.views, locale))}</bdi>
          </span>
        </span>
      </Link>
      {c.signedIn && (
        <button type="button" onClick={() => c.toggleArticleSave(a.id)} aria-pressed={saved} aria-label={m.life.save} className={`grid size-10 shrink-0 place-items-center rounded-full ${saved ? "text-(--mu-a)" : "text-ink-faint"}`}>
          <BookmarkI size={20} filled={saved} />
        </button>
      )}
    </li>
  );
}

/** Reference playlist row: thumbnail with play, title, subtitle, count and more. */
function PlaylistRow({ id, title, subtitle, cover, count }: { id: string; title: string; subtitle: string | null; cover: string | null; count: number }) {
  const { m, locale } = useI18n();
  return (
    <li>
      <Link href={listHref(id)} className={`flex items-center gap-3.5 p-2 pe-3 ${CARD}`}>
        <span className="relative grid h-[78px] w-[124px] shrink-0 place-items-center overflow-hidden rounded-[16px] bg-[linear-gradient(140deg,var(--mu-c),var(--mu-c))]">
          <CoverMedia image={cover} video={null} sizes="118px" still />
          <span className="absolute end-1.5 bottom-1.5 grid size-8 place-items-center rounded-full bg-black/35 text-white ring-2 ring-white/90 backdrop-blur-sm">
            <PlayGlyph size={12} className="translate-x-[1px]" />
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15.5px] font-extrabold" dir="auto">
            {title}
          </span>
          {subtitle && (
            <span className="block truncate text-[13px] text-ink-soft" dir="auto">
              {subtitle}
            </span>
          )}
          <span className="mt-0.5 block text-[12.5px] text-ink-faint">{m.life.videos.replace("{n}", formatNumber(count, locale))}</span>
        </span>
        <span className="text-ink-faint">
          <Chevron size={18} />
        </span>
      </Link>
    </li>
  );
}

/** Reference "Korean Life Guide" banner; opens the guide playlist when one is set, otherwise the categories. */
function GuideCta() {
  const { m } = useI18n();
  const c = useLife();
  const guide = c.playlists.find((p) => p.is_guide);
  return (
    <Link
      href={guide ? listHref(guide.id) : "/korea-life/life/categories"}
      className="flex items-center gap-4 rounded-[26px] bg-[linear-gradient(120deg,var(--mu-b),var(--mu-a)_55%,var(--mu-t))] p-4 text-white shadow-[0_18px_36px_-18px_color-mix(in_srgb,var(--mu-a)_80%,transparent)]"
    >
      <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/30">
        <GuideI size={30} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-[18px] font-extrabold">{m.life.guideTitle}</span>
        <span className="mt-0.5 block text-[12px] leading-5 text-white/85">{m.life.guideBody}</span>
      </span>
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/90 text-ink">
        <Chevron />
      </span>
    </Link>
  );
}

/* ---------- home ---------- */

type Slide = { key: string; image: string | null; badge: string | null; title: string; body: string | null; cta: string; href: string };

function HeroCarousel({ slides }: { slides: Slide[] }) {
  const { locale } = useI18n();
  const router = useRouter();
  const [at, setAt] = useState(0);
  const startX = useRef<number | null>(null);
  const i = Math.min(at, slides.length - 1);
  const s = slides[i];
  if (!s) return null;
  return (
    <div>
      <div
        onPointerDown={(e) => (startX.current = e.clientX)}
        onPointerUp={(e) => {
          if (startX.current === null) return;
          const dx = e.clientX - startX.current;
          startX.current = null;
          const dir = locale === "fa" ? -1 : 1;
          if (dx < -40) setAt((a) => Math.max(0, Math.min(slides.length - 1, a + dir)));
          else if (dx > 40) setAt((a) => Math.max(0, Math.min(slides.length - 1, a - dir)));
        }}
        className="relative h-[236px] touch-pan-y overflow-hidden rounded-[30px] bg-[linear-gradient(140deg,var(--mu-t),var(--mu-a))] shadow-[0_22px_44px_-22px_color-mix(in_srgb,var(--mu-t)_80%,transparent)] select-none"
      >
        <span key={s.key} className="absolute inset-0 animate-[kf-fade-up_0.4s_ease]">
          <CoverMedia image={s.image} video={null} sizes="420px" priority />
        </span>
        <span className="absolute inset-0 bg-[linear-gradient(90deg,color-mix(in_srgb,var(--mu-deep)_88%,transparent)_0%,color-mix(in_srgb,var(--mu-deep)_45%,transparent)_55%,transparent_100%)] rtl:bg-[linear-gradient(270deg,color-mix(in_srgb,var(--mu-deep)_88%,transparent)_0%,color-mix(in_srgb,var(--mu-deep)_45%,transparent)_55%,transparent_100%)]" />
        <span className="absolute inset-y-0 start-0 flex w-[70%] flex-col justify-center gap-2 ps-5 text-white">
          {s.badge && <span className={`w-fit rounded-full px-3 py-1 text-[11.5px] font-bold ${GRAD}`}>{s.badge}</span>}
          <span className="line-clamp-2 font-display text-[26px] leading-[1.15] font-extrabold" dir="auto">
            {s.title}
          </span>
          {s.body && (
            <span className="line-clamp-2 text-[12.5px] leading-5 text-white/85" dir="auto">
              {s.body}
            </span>
          )}
          <button type="button" onClick={() => router.push(s.href)} className="mt-1 flex w-fit items-center gap-1 rounded-full bg-white px-4 py-2 text-[13px] font-bold text-ink">
            {s.cta}
            <Chevron size={14} />
          </button>
        </span>
      </div>
      {slides.length > 1 && (
        <div className="mt-2.5 flex justify-center gap-1.5" dir="ltr">
          {slides.map((x, k) => (
            <button key={x.key} type="button" aria-label={String(k + 1)} onClick={() => setAt(k)} className={`h-1.5 rounded-full transition-all ${k === i ? "w-5 bg-(--mu-a)" : "w-1.5 bg-(--mu-d)"}`} />
          ))}
        </div>
      )}
    </div>
  );
}

export function LifeHome({
  name,
  avatar,
  announcements,
  images,
  videos: cardVideos,
}: {
  name: string | null;
  avatar: { name: string | null; email: string | null; avatarKey: AvatarKey | null; customAvatarUrl: string | null };
  announcements?: ReactNode;
  images: CardImages;
  videos: CardVideos;
}) {
  const { m, locale } = useI18n();
  const t = m.life;
  const c = useLife();
  const [cat, setCat] = useState<"all" | LifeCategory>("all");
  const [query, setQuery] = useState<string | null>(null);
  const vids = c.videos.filter((v) => cat === "all" || v.category === cat);
  const featured = trendingOf(vids);
  const mine = c.saved.map((id) => c.byId.get(id)).filter((v): v is LifeVideo => !!v);
  const heroVids = c.videos.filter((v) => v.is_featured).slice(0, 4);
  const slides: Slide[] = [
    { key: "discover", image: images["life.daily"] ?? heroVids[0]?.thumbnail_url ?? c.videos[0]?.thumbnail_url ?? null, badge: t.badge, title: t.heroTitle, body: t.heroBody, cta: t.explore, href: "/korea-life/life/categories" },
    ...heroVids.map((v) => ({ key: v.id, image: v.thumbnail_url, badge: v.is_new ? t.newVideo : t.categories[v.category], title: T(v.title, v.title_en, locale), body: T(v.description ?? "", v.description_en, locale) || null, cta: t.play, href: vHref(v.id) })),
  ];
  const chips = (["all", ...LIFE_CATEGORIES] as const).map((k) => ({ key: k, label: t.categories[k], icon: CAT_ICON[k](24) }));
  const lists = c.playlists.filter((p) => !p.is_guide).slice(0, 3);
  const latest = c.articles.filter((a) => cat === "all" || a.category === cat).slice(0, 3);
  const q = (query ?? "").trim().toLowerCase();
  const hits = q ? c.videos.filter((v) => [v.title, v.title_en, ...v.tags].some((x) => x?.toLowerCase().includes(q))) : null;
  const articleHits = q ? c.articles.filter((a) => [a.title, a.title_en, a.summary].some((x) => x?.toLowerCase().includes(q))) : [];

  return (
    <PodScreen>
      <header className="mb-4 flex items-center gap-3">
        <span className="rounded-full bg-[linear-gradient(140deg,var(--mu-c),var(--mu-c))] p-[3px]">
          <Avatar name={avatar.name} email={avatar.email} avatarKey={avatar.avatarKey} customAvatarUrl={avatar.customAvatarUrl} size={50} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[20px] font-extrabold">{name ? t.greeting.replace("{name}", name) : t.greetingAnon}</p>
          <p className="truncate text-[13px] text-ink-soft">{t.subtitle}</p>
        </div>
        <RoundButton label={t.search} onClick={() => setQuery((v) => (v === null ? "" : null))} className={query !== null ? "ring-2 ring-(--mu-c)" : ""}>
          <SearchI size={20} />
        </RoundButton>
        <BackButton href="/korea-life" label={t.back} />
      </header>

      {query !== null && (
        <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.searchPlaceholder} className="mb-4 h-12 w-full rounded-full bg-white px-5 text-[15px] shadow-[0_8px_20px_-14px_color-mix(in_srgb,var(--mu-t)_50%,transparent)] ring-1 ring-(--mu-d) outline-none focus:ring-2 focus:ring-(--mu-c)" dir="auto" />
      )}

      {hits ? (
        hits.length || articleHits.length ? (
          <ul className="pastel-cycle flex flex-col gap-2.5">
            {hits.map((v) => (
              <VideoRow key={v.id} v={v} />
            ))}
            {articleHits.map((a) => (
              <ArticleRow key={a.id} a={a} />
            ))}
          </ul>
        ) : (
          <p className="py-10 text-center text-sm text-ink-soft">{t.noResults}</p>
        )
      ) : (
        <>
          <section className="mb-5">{announcements ?? <HeroCarousel slides={slides} />}</section>
          <section className="mb-6">
            <CategoryChips items={chips} active={cat} onChange={(k) => setCat(k as typeof cat)} />
          </section>

          {featured.length > 0 && (
            <section className="mb-7">
              <SectionTitle icon={<FlameI />} title={m.shelves.trending} href={`/korea-life/life/browse${cat === "all" ? "" : `?cat=${cat}`}`} seeAll={t.seeAll} />
              <Row>
                {featured.map((v) => (
                  <VideoCard key={v.id} v={v} width={148} />
                ))}
              </Row>
            </section>
          )}

          {vids.length > 0 && (
            <section className="mb-7">
              <SectionTitle icon={<EyeI size={22} />} title={m.shelves.mostViewed} href="/korea-life/life/browse" seeAll={t.seeAll} />
              <Row>
                {mostViewedOf(vids).map((v) => (
                  <VideoCard key={v.id} v={v} width={148} />
                ))}
              </Row>
            </section>
          )}

          <section className="mb-7">
            <SectionTitle icon={<BookmarkI size={22} />} title={m.shelves.myVideos} />
            {mine.length > 0 ? (
              <Row>
                {mine.map((v) => (
                  <VideoCard key={v.id} v={v} width={148} />
                ))}
              </Row>
            ) : (
              <p className="rounded-2xl bg-white/70 px-4 py-3 text-[13px] text-ink-soft">{c.signedIn ? m.shelves.myVideosEmpty : m.shelves.myVideosSignIn}</p>
            )}
          </section>

          <section className="mb-7">
            <SectionTitle icon={<LayersI size={22} />} title={t.categoriesTitle} href="/korea-life/life/categories" seeAll={t.seeAll} />
            <Row>
              {LIFE_CATEGORIES.map((k) => (
                <CategoryCard key={k} cat={k} image={images[`life.${k}`]} video={cardVideos[`life.${k}`]} small />
              ))}
            </Row>
          </section>

          {latest.length > 0 && (
            <section className="mb-7">
              <SectionTitle icon={<ArticleI size={22} />} title={t.articles} href="/korea-life/life/articles" seeAll={t.seeAll} />
              <ul className="pastel-cycle flex flex-col gap-2.5">
                {latest.map((a) => (
                  <ArticleRow key={a.id} a={a} />
                ))}
              </ul>
            </section>
          )}

          {lists.length > 0 && (
            <section className="mb-6">
              <SectionTitle icon={<PlaylistI size={22} />} title={t.playlists} href="/korea-life/life/playlists" seeAll={t.seeAll} />
              <ul className="pastel-cycle flex flex-col gap-2.5">
                {lists.map((p) => (
                  <PlaylistRow key={p.id} id={p.id} title={T(p.title, p.title_en, locale)} subtitle={p.subtitle ? T(p.subtitle, p.subtitle_en, locale) : null} cover={p.cover_url ?? c.byId.get(p.video_ids[0] ?? "")?.thumbnail_url ?? null} count={p.video_ids.filter((x) => c.byId.has(x)).length} />
                ))}
              </ul>
            </section>
          )}

          <GuideCta />

          {c.videos.length === 0 && c.articles.length === 0 && <p className={`mt-5 p-8 text-center text-sm text-ink-soft ${CARD}`}>{t.empty}</p>}
        </>
      )}
    </PodScreen>
  );
}

/* ---------- video page ---------- */

function Action({ icon, label, on, onClick, disabled }: { icon: ReactNode; label: string; on?: boolean; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={on} className="flex min-w-0 flex-1 flex-col items-center gap-1.5 disabled:opacity-40">
      <span className={`grid size-12 place-items-center rounded-full transition active:scale-90 ${on ? "bg-(--mu-d) text-(--mu-a)" : "bg-white text-ink shadow-[0_8px_18px_-12px_color-mix(in_srgb,var(--mu-t)_45%,transparent)] ring-1 ring-(--mu-d)"}`}>{icon}</span>
      <span className="max-w-full truncate text-[11.5px] text-ink-soft">{label}</span>
    </button>
  );
}

/** "Add to Playlist": tick the learner's own playlists, or name a new one with this video in it. */
function ListSheet({ videoId, open, onClose, flash }: { videoId: string; open: boolean; onClose: () => void; flash: (t: string) => void }) {
  const { m } = useI18n();
  const t = m.life;
  const c = useLife();
  const [name, setName] = useState("");
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[66] mx-auto flex max-w-app items-end bg-black/30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 320, damping: 32 }} onClick={(e) => e.stopPropagation()} className="max-h-[70dvh] w-full overflow-y-auto rounded-t-[30px] bg-white px-5 pt-3 pb-8">
            <span className="mx-auto mb-3 block h-1 w-10 rounded-full bg-line" />
            <h3 className="mb-3 font-display text-[17px] font-bold">{t.addToPlaylist}</h3>
            <ul className="pastel-cycle flex flex-col gap-1">
              {c.lists.map((l) => {
                const has = l.video_ids.includes(videoId);
                return (
                  <li key={l.id}>
                    <button
                      type="button"
                      onClick={async () => {
                        const ids = has ? l.video_ids.filter((x) => x !== videoId) : [...l.video_ids, videoId];
                        if ((await c.saveList(l.id, l.title, ids)) && !has) flash(t.addedTo.replace("{name}", l.title));
                      }}
                      className="flex w-full items-center gap-3 rounded-2xl p-2.5 text-start hover:bg-(--mu-e)"
                    >
                      <span className={`grid size-7 place-items-center rounded-full ${has ? `${GRAD} text-white` : "ring-2 ring-(--mu-c)"}`}>{has && <CheckI size={15} />}</span>
                      <span className="flex-1 truncate font-semibold" dir="auto">
                        {l.title}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <form
              className="mt-3 flex gap-2"
              onSubmit={async (e) => {
                e.preventDefault();
                const title = name.trim();
                if (!title) return;
                if (await c.createList(title, [videoId])) {
                  setName("");
                  flash(t.addedTo.replace("{name}", title));
                }
              }}
            >
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder={t.listName} className="h-12 min-w-0 flex-1 rounded-full bg-(--mu-e) px-5 text-[14.5px] outline-none focus:ring-2 focus:ring-(--mu-c)" dir="auto" />
              <button type="submit" disabled={!name.trim()} className={`flex h-12 items-center gap-1.5 rounded-full px-5 text-[14px] font-bold text-white ${GRAD} disabled:opacity-50`}>
                <PlusI size={17} />
                {t.create}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function LifeVideoView({ id, comments: initial, myName }: { id: string; comments: LifeComment[]; myName: string }) {
  const { m, locale } = useI18n();
  const t = m.life;
  const c = useLife();
  const [tab, setTab] = useState<"about" | "chapters" | "transcript" | "links" | "comments">("about");
  const [more, setMore] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [time, setTime] = useState(0);
  const [comments, setComments] = useState(initial);
  const [draft, setDraft] = useState("");
  const [flash, toast] = useFlash();
  const seek = useRef<((s: number) => void) | null>(null) as MutableRefObject<((s: number) => void) | null>;
  const counted = useRef(false);
  const v = c.byId.get(id);

  useEffect(() => {
    if (!v || counted.current) return;
    counted.current = true;
    void addLifeView(v.id);
  }, [v]);

  if (!v) return <PodScreen>{<p className={`mt-10 p-8 text-center text-sm text-ink-soft ${CARD}`}>{t.empty}</p>}</PodScreen>;
  const ch = v.channel_id ? c.channelById.get(v.channel_id) : undefined;
  const liked = c.liked.includes(v.id);
  const saved = c.saved.includes(v.id);
  const subbed = ch ? c.subscribed.includes(ch.id) : false;
  const about = T(v.description ?? "", v.description_en, locale);
  const related = c.videos.filter((x) => x.id !== v.id && x.category === v.category).concat(c.videos.filter((x) => x.id !== v.id && x.category !== v.category)).slice(0, 10);
  const chapterAt = v.chapters.reduce((acc, x, i) => (x.t <= time + 0.2 ? i : acc), -1);
  const lineAt = time > 0 ? activeLine(v.transcript, time) : -1;

  async function share() {
    const url = `${location.origin}${vHref(id)}`;
    try {
      if (navigator.share) await navigator.share({ title: v ? T(v.title, v.title_en, locale) : "", url });
      else {
        await navigator.clipboard.writeText(url);
        flash(t.shared);
      }
    } catch {
      /* cancelled */
    }
  }
  async function download() {
    const url = await getLifeVideoUrl(id, true);
    if (url) window.location.assign(url);
    else flash(c.signedIn ? t.unavailable : t.signIn);
  }

  const tabs = [
    { k: "about" as const, label: t.tabs.about },
    { k: "chapters" as const, label: t.tabs.chapters },
    { k: "transcript" as const, label: t.tabs.transcript },
    { k: "links" as const, label: t.tabs.links },
    { k: "comments" as const, label: `${t.tabs.comments}${comments.length ? ` ${compact(comments.length, locale)}` : ""}` },
  ];

  return (
    <PodScreen>
      <div className="mb-3 flex items-center">
        <BackButton href="/korea-life/life" label={t.backToLife} />
      </div>
      <VideoPlayer
        loadSrc={() => getLifeVideoUrl(id)}
        enabled={c.signedIn}
        poster={v.thumbnail_url}
        transcript={v.transcript}
        durationHint={v.duration_seconds}
        labels={{ play: t.play, cc: t.cc, speed: t.speed, fullscreen: t.fullscreen, unavailable: c.signedIn ? t.unavailable : t.signIn }}
        onTime={setTime}
        seekRef={seek}
      />

      <h1 className="mt-4 font-display text-[20px] leading-snug font-extrabold" dir="auto">
        {T(v.title, v.title_en, locale)}
      </h1>
      <p className="mt-1 flex items-center gap-1.5 text-[12.5px] text-ink-soft">
        <span className="text-(--mu-a)">{CAT_ICON[v.category](15)}</span>
        <bdi>{t.categories[v.category]}</bdi>
        <span aria-hidden>·</span>
        <bdi>{t.views.replace("{n}", compact(v.views, locale))}</bdi>
      </p>

      {ch && (
        <div className="mt-3 flex items-center gap-3">
          <span className="relative size-12 shrink-0 overflow-hidden rounded-full bg-(--mu-d) ring-2 ring-white">
            <CoverMedia image={ch.avatar_url} video={null} sizes="48px" still />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1 text-[15px] font-bold" dir="auto">
              <span className="truncate">{T(ch.name, ch.name_en, locale)}</span>
              {ch.is_verified && <VerifiedI size={16} />}
            </span>
            <span className="block text-[12px] text-ink-soft">{t.subscribers.replace("{n}", compact(c.subscribersOf(ch.id), locale))}</span>
          </span>
          {c.signedIn && (
            <button type="button" onClick={() => c.toggleSubscribe(ch.id)} className={`h-10 shrink-0 rounded-full px-5 text-[13.5px] font-bold ${subbed ? "bg-(--mu-d) text-ink-soft" : `${GRAD} text-white shadow-[0_10px_20px_-10px_color-mix(in_srgb,var(--mu-a)_90%,transparent)]`}`}>
              {subbed ? t.subscribed : t.subscribe}
            </button>
          )}
        </div>
      )}

      <div className="pastel-cycle mt-5 flex justify-between gap-1">
        <Action icon={<HeartI size={21} filled={liked} />} label={compact(c.likesOf(v.id), locale)} on={liked} onClick={() => c.toggleLike(v.id)} disabled={!c.signedIn} />
        <Action icon={<BookmarkI size={20} filled={saved} />} label={t.save} on={saved} onClick={() => c.toggleSave(v.id)} disabled={!c.signedIn} />
        <Action icon={<DownloadI size={21} />} label={t.download} onClick={download} />
        <Action icon={<ShareI size={20} />} label={t.share} onClick={share} />
        <Action icon={<PlaylistAddI size={21} />} label={t.addToPlaylist} onClick={() => (c.signedIn ? setSheet(true) : flash(t.signInToList))} />
      </div>

      <div className="pastel-cycle -mx-4 mt-6 flex gap-2 overflow-x-auto overscroll-x-contain px-4 [scrollbar-width:none]">
        {tabs.map(({ k, label }) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={`h-11 shrink-0 rounded-full px-5 text-[13.5px] font-semibold transition ${tab === k ? `${GRAD} text-white shadow-[0_10px_20px_-10px_color-mix(in_srgb,var(--mu-a)_90%,transparent)]` : "bg-(--mu-d) text-ink-soft"}`}>
            {label}
          </button>
        ))}
      </div>

      <div className="mt-4">
        {tab === "about" && (
          <div>
            {about && (
              <>
                <p className={`text-[14px] leading-7 text-ink-soft ${more ? "" : "line-clamp-3"}`} dir="auto">
                  {about}
                </p>
                <button type="button" onClick={() => setMore((x) => !x)} className="mt-1 text-[14px] font-semibold text-(--mu-a)">
                  {more ? t.showLess : t.showMore}
                </button>
              </>
            )}
            {v.tags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {v.tags.map((tag) => (
                  <Link key={tag} href={`/korea-life/life/browse?q=${encodeURIComponent(tag)}`} className="rounded-full bg-white px-3.5 py-1.5 text-[13px] font-semibold shadow-[0_6px_14px_-10px_color-mix(in_srgb,var(--mu-t)_50%,transparent)] ring-1 ring-(--mu-d)" dir="auto">
                    #{tag}
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "chapters" &&
          (v.chapters.length ? (
            <ul className={`p-2 ${CARD}`}>
              {v.chapters.map((x, i) => {
                const end = v.chapters[i + 1]?.t ?? v.duration_seconds ?? x.t;
                const on = i === chapterAt && time > 0;
                return (
                  <li key={i}>
                    <button type="button" onClick={() => seek.current?.(x.t)} className={`flex w-full items-center gap-3 rounded-[18px] p-2.5 text-start ${on ? "bg-(--mu-e)" : ""}`}>
                      <span className={`grid size-10 shrink-0 place-items-center rounded-full ${on ? "bg-(--mu-a) text-white" : "bg-white shadow-[0_6px_14px_-8px_color-mix(in_srgb,var(--mu-t)_50%,transparent)]"}`}>
                        <PlayGlyph size={15} className="translate-x-[1px]" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-bold" dir="auto">
                          {x.title}
                        </span>
                        <span dir="ltr" className="block text-[12.5px] text-ink-soft tabular-nums rtl:text-end">
                          {formatTime(x.t)} – {formatTime(end)}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-ink-soft">{t.noChapters}</p>
          ))}

        {tab === "transcript" &&
          (v.transcript.length ? (
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-[12px] text-ink-faint">
                <TranscriptI size={15} />
                {t.transcriptHint}
              </p>
              <ul className={`max-h-[420px] overflow-y-auto p-2 ${CARD}`}>
                {v.transcript.map((l, i) => {
                  const on = i === lineAt;
                  return (
                    <li key={i}>
                      <button
                        type="button"
                        disabled={l.t === null}
                        onClick={() => l.t !== null && seek.current?.(l.t)}
                        className={`flex w-full gap-3 rounded-[16px] p-2.5 text-start transition ${on ? "bg-(--mu-e)" : ""}`}
                      >
                        <span dir="ltr" className={`w-11 shrink-0 pt-0.5 text-[11.5px] tabular-nums ${on ? "font-bold text-(--mu-a)" : "text-ink-faint"}`}>
                          {l.t !== null ? formatTime(l.t) : ""}
                        </span>
                        <span className="min-w-0 flex-1">
                          {l.ko && (
                            <span lang="ko" dir="ltr" className={`block text-start text-[15px] leading-6 ${on ? "font-bold text-ink" : "font-semibold text-ink"}`}>
                              {l.ko}
                            </span>
                          )}
                          {l.fa && (
                            <span className="mt-0.5 block text-[13.5px] leading-6 text-ink-soft" dir="auto">
                              {l.fa}
                            </span>
                          )}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : (
            <p className="py-6 text-center text-sm text-ink-soft">{t.noTranscript}</p>
          ))}

        {tab === "links" &&
          (v.links.length ? (
            <ul className={`p-2 ${CARD}`}>
              {v.links.map((l, i) => (
                <li key={i}>
                  <a href={l.url} target="_blank" rel="noopener noreferrer nofollow" className="flex items-center gap-3 rounded-[16px] p-2.5 hover:bg-(--mu-e)">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-(--mu-e) text-(--mu-t)">
                      <LinkI size={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14.5px] font-bold" dir="auto">
                        {l.title}
                      </span>
                      <span dir="ltr" className="block truncate text-[12px] text-ink-faint rtl:text-end">
                        {l.url.replace(/^https?:\/\/(www\.)?/, "")}
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-ink-soft">{t.noLinks}</p>
          ))}

        {tab === "comments" && (
          <div className="flex flex-col gap-3">
            {c.signedIn ? (
              <form
                className="flex gap-2"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const body = draft.trim();
                  if (!body) return;
                  const res = await addLifeComment(v.id, body);
                  if (!res) return flash(t.unavailable);
                  setComments((all) => [{ id: res.id, body, created_at: res.created_at, author: myName || "—", mine: true }, ...all]);
                  setDraft("");
                }}
              >
                <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={1000} placeholder={t.commentPlaceholder} className="h-12 min-w-0 flex-1 rounded-full bg-white px-5 text-[14.5px] ring-1 ring-(--mu-d) outline-none focus:ring-2 focus:ring-(--mu-c)" dir="auto" />
                <button type="submit" disabled={!draft.trim()} className={`h-12 rounded-full px-5 text-[14px] font-bold text-white ${GRAD} disabled:opacity-50`}>
                  {t.send}
                </button>
              </form>
            ) : (
              <p className="text-center text-[13px] text-ink-soft">{t.signInToComment}</p>
            )}
            {comments.length ? (
              <ul className="pastel-cycle flex flex-col gap-2.5">
                {comments.map((x) => (
                  <li key={x.id} className={`p-3.5 ${CARD}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2">
                        <span className={`grid size-8 place-items-center rounded-full text-[13px] font-bold text-white ${GRAD}`}>{(x.author || "?").slice(0, 1)}</span>
                        <span className="text-[13.5px] font-bold" dir="auto">
                          {x.author}
                        </span>
                      </span>
                      <span className="flex items-center gap-1 text-[11.5px] text-ink-faint">
                        {new Date(x.created_at).toLocaleDateString(locale === "fa" ? "fa-IR" : "en-US")}
                        {(x.mine || c.isAdmin) && (
                          <button type="button" aria-label={t.deleteComment} onClick={async () => (await deleteLifeComment(x.id)) && setComments((all) => all.filter((y) => y.id !== x.id))} className="grid size-7 place-items-center rounded-full hover:text-danger">
                            <TrashI size={15} />
                          </button>
                        )}
                      </span>
                    </div>
                    <p className="mt-2 text-[14px] leading-6 whitespace-pre-line text-ink-soft" dir="auto">
                      {x.body}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-6 text-center text-sm text-ink-soft">{t.noComments}</p>
            )}
          </div>
        )}
      </div>

      {related.length > 0 && (
        <section className="mt-7">
          <SectionTitle title={t.related} href={`/korea-life/life/browse?cat=${v.category}`} seeAll={t.seeAll} />
          <Row>
            {related.map((x) => (
              <VideoCard key={x.id} v={x} width={148} />
            ))}
          </Row>
        </section>
      )}

      <ListSheet videoId={v.id} open={sheet} onClose={() => setSheet(false)} flash={flash} />
      {toast}
    </PodScreen>
  );
}

/* ---------- categories (reference: 2×3 photo tiles) ---------- */

export function LifeCategories({ images, videos }: { images: CardImages; videos: CardVideos }) {
  const { m } = useI18n();
  const t = m.life;
  return (
    <PodScreen>
      <header className="mb-5 flex items-center gap-3">
        <BackButton href="/korea-life/life" label={t.backToLife} />
        <h1 className="flex-1 font-display text-[23px] font-extrabold">{t.categoriesTitle}</h1>
      </header>
      <div className="pastel-cycle grid grid-cols-3 gap-2.5">
        {LIFE_CATEGORIES.map((k) => (
          <CategoryTile key={k} cat={k} image={images[`life.${k}`]} video={videos[`life.${k}`]} />
        ))}
      </div>
    </PodScreen>
  );
}

/* ---------- browse (category / tag / all) ---------- */

export function LifeBrowse({ cat, q }: { cat: LifeCategory | null; q: string | null }) {
  const { m, locale } = useI18n();
  const t = m.life;
  const c = useLife();
  const needle = q?.toLowerCase() ?? null;
  const list = c.videos.filter((v) => (!cat || v.category === cat) && (!needle || [v.title, v.title_en, ...v.tags].some((x) => x?.toLowerCase().includes(needle))));
  const title = cat ? t.categoryCards[cat].title : q ? `#${q}` : t.allVideos;
  const arts = c.articles.filter((a) => (!cat || a.category === cat) && (!needle || [a.title, a.title_en, a.summary].some((x) => x?.toLowerCase().includes(needle))));
  return (
    <PodScreen>
      <header className="mb-5 flex items-center gap-3">
        <BackButton href="/korea-life/life" label={t.backToLife} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-[22px] font-extrabold" dir="auto">
            {title}
          </h1>
          <p className="text-[12.5px] text-ink-soft">{t.videos.replace("{n}", formatNumber(list.length, locale))}</p>
        </div>
        {cat && <span className="grid size-11 place-items-center rounded-2xl bg-white text-(--mu-a) shadow-[0_8px_18px_-12px_color-mix(in_srgb,var(--mu-t)_45%,transparent)]">{CAT_ICON[cat](24)}</span>}
      </header>
      {list.length > 0 && (
        <div className="pastel-cycle grid grid-cols-2 gap-3">
          {list.map((v) => (
            <VideoCard key={v.id} v={v} />
          ))}
        </div>
      )}
      {arts.length > 0 && (
        <section className="mt-6">
          <SectionTitle icon={<ArticleI size={22} />} title={t.articles} />
          <ul className="pastel-cycle flex flex-col gap-2.5">
            {arts.map((a) => (
              <ArticleRow key={a.id} a={a} />
            ))}
          </ul>
        </section>
      )}
      {!list.length && !arts.length && <p className="py-10 text-center text-sm text-ink-soft">{t.noResults}</p>}
    </PodScreen>
  );
}

/* ---------- playlists (reference: rows with thumbnail, subtitle, count; guide banner) ---------- */

export function LifePlaylists() {
  const { m, locale } = useI18n();
  const t = m.life;
  const c = useLife();
  const cover = (p: { cover_url?: string | null; video_ids: string[] }) => p.cover_url ?? c.byId.get(p.video_ids[0] ?? "")?.thumbnail_url ?? null;
  const count = (ids: string[]) => ids.filter((x) => c.byId.has(x)).length;
  const curated = c.playlists.filter((p) => !p.is_guide);
  return (
    <PodScreen>
      <header className="mb-5 flex items-center gap-3">
        <BackButton href="/korea-life/life" label={t.backToLife} />
        <h1 className="flex flex-1 items-center gap-2 font-display text-[23px] font-extrabold">
          <span className="text-(--mu-a)">
            <PlaylistI size={26} />
          </span>
          {t.playlists}
        </h1>
      </header>

      {curated.length > 0 ? (
        <ul className="pastel-cycle mb-6 flex flex-col gap-3">
          {curated.map((p) => (
            <PlaylistRow key={p.id} id={p.id} title={T(p.title, p.title_en, locale)} subtitle={p.subtitle ? T(p.subtitle, p.subtitle_en, locale) : null} cover={cover(p)} count={count(p.video_ids)} />
          ))}
        </ul>
      ) : (
        <p className={`mb-6 p-8 text-center text-sm text-ink-soft ${CARD}`}>{t.empty}</p>
      )}

      {c.signedIn && (
        <section className="mb-6">
          <SectionTitle title={t.myLists} />
          <ul className="pastel-cycle flex flex-col gap-3">
            <PlaylistRow id="saved" title={t.saved} subtitle={null} cover={c.byId.get(c.saved[0] ?? "")?.thumbnail_url ?? null} count={count(c.saved)} />
            {c.lists.map((l) => (
              <PlaylistRow key={l.id} id={l.id} title={l.title} subtitle={null} cover={cover(l)} count={count(l.video_ids)} />
            ))}
          </ul>
        </section>
      )}

      <GuideCta />
    </PodScreen>
  );
}

export function LifePlaylistView({ id }: { id: string }) {
  const { m, locale } = useI18n();
  const t = m.life;
  const c = useLife();
  const router = useRouter();
  const pl: LifePlaylist | undefined = c.playlists.find((p) => p.id === id);
  const mine = c.lists.find((l) => l.id === id);
  const ids = id === "saved" ? c.saved : (mine?.video_ids ?? pl?.video_ids ?? []);
  const list = ids.map((x) => c.byId.get(x)).filter((v): v is LifeVideo => !!v);
  const title = id === "saved" ? t.saved : mine ? mine.title : pl ? T(pl.title, pl.title_en, locale) : t.playlists;
  const sub = pl?.subtitle ? T(pl.subtitle, pl.subtitle_en, locale) : null;
  return (
    <PodScreen>
      <header className="mb-5 flex items-center gap-3">
        <BackButton href="/korea-life/life/playlists" label={t.playlists} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-[22px] font-extrabold" dir="auto">
            {title}
          </h1>
          <p className="truncate text-[12.5px] text-ink-soft" dir="auto">
            {[sub, t.videos.replace("{n}", formatNumber(list.length, locale))].filter(Boolean).join(" · ")}
          </p>
        </div>
        {mine && (
          <button
            type="button"
            aria-label={t.deleteList}
            onClick={async () => {
              if (!confirm(`${t.deleteList}?`)) return;
              if (await c.removeList(mine.id)) router.push("/korea-life/life/playlists");
            }}
            className="grid size-11 place-items-center rounded-full bg-white text-ink-soft shadow-[0_8px_18px_-12px_color-mix(in_srgb,var(--mu-t)_45%,transparent)] hover:text-danger"
          >
            <TrashI size={18} />
          </button>
        )}
      </header>
      {list.length ? (
        <ul className="pastel-cycle flex flex-col gap-2.5">
          {list.map((v) => (
            <VideoRow
              key={v.id}
              v={v}
              trailing={
                mine ? (
                  <button type="button" aria-label={t.removeFromList} onClick={() => c.saveList(mine.id, mine.title, mine.video_ids.filter((x) => x !== v.id))} className="grid size-9 shrink-0 place-items-center rounded-full text-ink-faint hover:text-danger">
                    <TrashI size={16} />
                  </button>
                ) : id === "saved" ? (
                  <button type="button" aria-label={t.removeFromList} onClick={() => c.toggleSave(v.id)} className="grid size-9 shrink-0 place-items-center rounded-full text-ink-faint hover:text-danger">
                    <TrashI size={16} />
                  </button>
                ) : null
              }
            />
          ))}
        </ul>
      ) : (
        <p className="py-10 text-center text-sm text-ink-soft">{t.empty}</p>
      )}
    </PodScreen>
  );
}

/* ---------- articles (reference: "Articles & info" with Newest / Popular / Most viewed / Vlogs tabs) ---------- */

type ArticleTab = "new" | "popular" | "viewed" | "vlogs" | "saved";

export function LifeArticles({ tab: initial }: { tab: ArticleTab | null }) {
  const { m } = useI18n();
  const t = m.life;
  const c = useLife();
  const [tab, setTab] = useState<ArticleTab>(initial ?? "new");
  const [query, setQuery] = useState<string | null>(null);
  const q = (query ?? "").trim().toLowerCase();
  const match = (a: LifeArticle) => !q || [a.title, a.title_en, a.summary].some((x) => x?.toLowerCase().includes(q));
  const list =
    tab === "popular"
      ? [...c.articles].sort((a, b) => c.articleSavesOf(b.id) - c.articleSavesOf(a.id) || b.views - a.views)
      : tab === "viewed"
        ? [...c.articles].sort((a, b) => b.views - a.views)
        : tab === "saved"
          ? c.savedArticles.map((id) => c.articleById.get(id)).filter((a): a is LifeArticle => !!a)
          : c.articles;
  const vlogs = c.videos.filter((v) => !q || [v.title, v.title_en, ...v.tags].some((x) => x?.toLowerCase().includes(q)));
  const tabs: { k: ArticleTab; label: string }[] = [
    { k: "new", label: t.articleTabs.new },
    { k: "popular", label: t.articleTabs.popular },
    { k: "viewed", label: t.articleTabs.viewed },
    { k: "vlogs", label: t.articleTabs.vlogs },
    ...(c.signedIn ? [{ k: "saved" as const, label: t.articleTabs.saved }] : []),
  ];
  return (
    <PodScreen>
      <header className="mb-4 flex items-center gap-3">
        <BackButton href="/korea-life/life" label={t.backToLife} />
        <h1 className="min-w-0 flex-1 truncate font-display text-[23px] font-extrabold">{t.articles}</h1>
        <RoundButton label={t.search} onClick={() => setQuery((v) => (v === null ? "" : null))} className={query !== null ? "ring-2 ring-(--mu-c)" : ""}>
          <SearchI size={20} />
        </RoundButton>
      </header>
      {query !== null && (
        <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.searchPlaceholder} className="mb-4 h-12 w-full rounded-full bg-white px-5 text-[15px] ring-1 ring-(--mu-d) outline-none focus:ring-2 focus:ring-(--mu-c)" dir="auto" />
      )}
      <div className="pastel-cycle -mx-4 mb-4 flex gap-2 overflow-x-auto overscroll-x-contain px-4 [scrollbar-width:none]">
        {tabs.map(({ k, label }) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={`h-11 shrink-0 rounded-full px-5 text-[13.5px] font-semibold transition ${tab === k ? `${GRAD} text-white shadow-[0_10px_20px_-10px_color-mix(in_srgb,var(--mu-a)_90%,transparent)]` : "bg-(--mu-e) text-ink-soft ring-1 ring-(--mu-d)"}`}>
            {label}
          </button>
        ))}
      </div>
      {tab === "vlogs" ? (
        vlogs.length ? (
          <ul className="pastel-cycle flex flex-col gap-2.5">
            {vlogs.map((v) => (
              <VideoRow key={v.id} v={v} />
            ))}
          </ul>
        ) : (
          <p className="py-10 text-center text-sm text-ink-soft">{t.noResults}</p>
        )
      ) : list.filter(match).length ? (
        <ul className="pastel-cycle flex flex-col gap-2.5">
          {list.filter(match).map((a) => (
            <ArticleRow key={a.id} a={a} />
          ))}
        </ul>
      ) : (
        <p className="py-10 text-center text-sm text-ink-soft">{tab === "saved" ? t.noSaved : t.noArticles}</p>
      )}
    </PodScreen>
  );
}

export function LifeArticleView({ id }: { id: string }) {
  const { m, locale } = useI18n();
  const t = m.life;
  const c = useLife();
  const [flash, toast] = useFlash();
  const counted = useRef(false);
  const a = c.articleById.get(id);

  useEffect(() => {
    if (!a || counted.current) return;
    counted.current = true;
    void addLifeArticleView(a.id);
  }, [a]);

  if (!a) return <PodScreen>{<p className={`mt-10 p-8 text-center text-sm text-ink-soft ${CARD}`}>{t.noArticles}</p>}</PodScreen>;
  const saved = c.savedArticles.includes(a.id);
  const body = T(a.body ?? "", a.body_en, locale);
  const related = c.articles.filter((x) => x.id !== a.id && x.category === a.category).slice(0, 4);
  async function share() {
    const url = `${location.origin}${articleHref(id)}`;
    try {
      if (navigator.share) await navigator.share({ title: a ? T(a.title, a.title_en, locale) : "", url });
      else {
        await navigator.clipboard.writeText(url);
        flash(t.shared);
      }
    } catch {
      /* cancelled */
    }
  }
  return (
    <PodScreen bleed>
      <div className="relative h-[250px] overflow-hidden rounded-b-[34px] bg-[linear-gradient(140deg,var(--mu-t),var(--mu-a))]">
        <CoverMedia image={a.cover_url} video={null} sizes="430px" priority />
        <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.25)_0%,transparent_35%,color-mix(in_srgb,var(--mu-deep)_80%,transparent)_100%)]" />
        <div className="absolute inset-x-4 top-5 flex items-center justify-between">
          <BackButton href="/korea-life/life/articles" label={t.articles} />
          <div className="flex gap-2">
            <RoundButton label={t.share} onClick={share}>
              <ShareI size={19} />
            </RoundButton>
            {c.signedIn && (
              <RoundButton label={t.save} onClick={() => c.toggleArticleSave(a.id)} className={saved ? "text-(--mu-a)" : ""}>
                <BookmarkI size={19} filled={saved} />
              </RoundButton>
            )}
          </div>
        </div>
        <div className="absolute inset-x-5 bottom-5 text-white">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[12px] font-bold backdrop-blur-md">
            {CAT_ICON[a.category](15)}
            {t.categoryCards[a.category].title}
          </span>
          <h1 className="mt-2 font-display text-[23px] leading-snug font-extrabold" dir="auto">
            {T(a.title, a.title_en, locale)}
          </h1>
        </div>
      </div>
      <div className="px-4 pt-4">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-ink-soft">
          <bdi>{ago(a.created_at, locale)}</bdi>
          {a.minutes ? (
            <span className="flex items-center gap-1">
              <ClockI size={14} />
              <bdi>{t.minutes.replace("{n}", formatNumber(a.minutes, locale))}</bdi>
            </span>
          ) : null}
          <span className="flex items-center gap-1">
            <EyeI size={14} />
            <bdi>{t.views.replace("{n}", compact(a.views, locale))}</bdi>
          </span>
        </p>
        {a.summary && (
          <p className="mt-4 rounded-[20px] bg-(--mu-e) p-4 text-[14.5px] leading-7 font-semibold ring-1 ring-(--mu-d)" dir="auto">
            {T(a.summary, a.summary_en, locale)}
          </p>
        )}
        {body && (
          <div className="mt-4 flex flex-col gap-4 text-[15px] leading-8 text-ink-soft" dir="auto">
            {body.split(/\n{2,}/).map((para, i) =>
              /^#{1,3}\s/.test(para) ? (
                <h2 key={i} className="font-display text-[18px] font-extrabold text-ink">
                  {para.replace(/^#{1,3}\s/, "")}
                </h2>
              ) : (
                <p key={i} className="whitespace-pre-line">
                  {para}
                </p>
              ),
            )}
          </div>
        )}
        {related.length > 0 && (
          <section className="mt-8">
            <SectionTitle title={t.relatedArticles} />
            <ul className="pastel-cycle flex flex-col gap-2.5">
              {related.map((x) => (
                <ArticleRow key={x.id} a={x} />
              ))}
            </ul>
          </section>
        )}
      </div>
      {toast}
    </PodScreen>
  );
}
