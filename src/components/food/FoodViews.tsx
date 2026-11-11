"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CoverMedia } from "@/components/media/CoverMedia";
import { VideoPlayer } from "@/components/media/VideoPlayer";
import { PlayGlyph } from "@/components/music/icons";
import { mostViewedOf, trendingOf } from "@/lib/shelves";
import { BookmarkI, DownloadI, ListI, MoreI, SearchI, ShareI, VerifiedI } from "@/components/podcast/icons";
import { BackButton, CARD, CategoryChips, GRAD, PodScreen, RoundButton, SectionTitle, compact } from "@/components/podcast/parts";
import { Avatar } from "@/components/ui/Avatar";
import type { AvatarKey } from "@/lib/avatars";
import type { CardImages, CardVideos } from "@/lib/card-images/slots";
import { addFoodView, getFoodVideoUrl } from "@/lib/food/actions";
import { FOOD_CATEGORIES, type FoodCategory, type FoodTopic, type FoodVideo } from "@/lib/food/types";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { formatTime } from "@/lib/music/lyrics";
import { useFood } from "./FoodProvider";
import { BowlI, CakeI, ChefI, EyeI, MukbangI, StoreI, TagI, ThumbI, VideoListI } from "./icons";

const vTitle = (v: FoodVideo, l: Locale) => (l === "en" ? v.title_en || v.title : v.title);
const vDesc = (v: FoodVideo, l: Locale) => (l === "en" ? v.description_en || v.description : v.description);
const tTitle = (t: FoodTopic, l: Locale) => (l === "en" ? t.title_en || t.title : t.title);
const videoHref = (id: string) => `/korea-life/food/video/${id}`;

const CAT_ICON: Record<"all" | FoodCategory, (s: number) => ReactNode> = {
  all: (s) => <BowlI size={s} />,
  mukbang: (s) => <MukbangI size={s} />,
  recipes: (s) => <ChefI size={s} />,
  desserts: (s) => <CakeI size={s} />,
  reviews: (s) => <StoreI size={s} />,
};

/* ---------- cards ---------- */

/** Trending / related card (reference): thumbnail with play + length, two-line title, views. */
export function VideoCard({ v, width }: { v: FoodVideo; width?: number }) {
  const { m, locale } = useI18n();
  return (
    <Link href={videoHref(v.id)} className={`shrink-0 snap-start p-1.5 ${CARD} ${width ? "" : "w-full"}`} style={width ? { width } : undefined}>
      <span className="relative block aspect-[4/3] overflow-hidden rounded-[16px] bg-[linear-gradient(140deg,var(--mu-c),var(--mu-b))]">
        <CoverMedia image={v.thumbnail_url} video={null} sizes={`${width ?? 200}px`} still />
        <span className="absolute end-2 bottom-7 grid size-7 place-items-center rounded-full bg-black/30 text-white ring-2 ring-white/90 backdrop-blur-sm">
          <PlayGlyph size={12} className="translate-x-[1px]" />
        </span>
        {v.duration_seconds ? (
          <span dir="ltr" className="absolute end-2 bottom-1.5 rounded-md bg-black/55 px-1.5 text-[11px] font-semibold text-white tabular-nums">
            {formatTime(v.duration_seconds)}
          </span>
        ) : null}
      </span>
      <span className="mt-2 line-clamp-2 min-h-10 px-1 text-[13.5px] leading-5 font-bold" dir="auto">
        {vTitle(v, locale)}
      </span>
      <span className="flex items-center gap-1 px-1 pt-1 pb-1 text-[11.5px] text-ink-soft">
        <EyeI size={14} />
        {m.food.views.replace("{n}", compact(v.views, locale))}
      </span>
    </Link>
  );
}

function VideoRow({ v }: { v: FoodVideo }) {
  const { m, locale } = useI18n();
  const f = useFood();
  const ch = v.channel_id ? f.channelById.get(v.channel_id) : undefined;
  return (
    <li>
      <Link href={videoHref(v.id)} className={`flex items-center gap-3 p-2 ${CARD}`}>
        <span className="relative h-[78px] w-[124px] shrink-0 overflow-hidden rounded-[16px] bg-[linear-gradient(140deg,var(--mu-c),var(--mu-b))]">
          <CoverMedia image={v.thumbnail_url} video={null} sizes="124px" still />
          {v.duration_seconds ? (
            <span dir="ltr" className="absolute end-1.5 bottom-1.5 rounded-md bg-black/55 px-1.5 text-[11px] font-semibold text-white tabular-nums">
              {formatTime(v.duration_seconds)}
            </span>
          ) : null}
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-[14px] leading-5 font-bold" dir="auto">
            {vTitle(v, locale)}
          </span>
          <span className="mt-1 block truncate text-[12px] text-ink-soft" dir="auto">
            {[ch?.name, m.food.views.replace("{n}", compact(v.views, locale))].filter(Boolean).join(" · ")}
          </span>
        </span>
      </Link>
    </li>
  );
}

/** Default announcement slot while no banner is published in Admin → Announcements. */
function FoodBanner() {
  const { m } = useI18n();
  return (
    <div className="relative h-40 overflow-hidden rounded-[28px] bg-[linear-gradient(140deg,var(--mu-t),var(--mu-a))] p-5 text-white shadow-[0_20px_40px_-20px_color-mix(in_srgb,var(--mu-t)_75%,transparent)]">
      <span className="absolute -end-6 -top-6 size-32 rounded-full bg-white/15" aria-hidden="true" />
      <span className="absolute end-5 bottom-4 grid size-14 place-items-center rounded-[20px] bg-white/20 ring-1 ring-white/40 backdrop-blur-md">
        <BowlI size={30} />
      </span>
      <span className="relative flex h-full max-w-[68%] flex-col justify-center gap-1">
        <span className="font-display text-[22px] leading-tight font-extrabold">{m.food.metaTitle}</span>
        <span className="text-[13px] text-white/85">{m.food.subtitle}</span>
      </span>
    </div>
  );
}

/** Big swipeable featured card with "New Video" badge, title and play, dots below (reference hero). */
function HeroCarousel({ videos }: { videos: FoodVideo[] }) {
  const { m, locale } = useI18n();
  const router = useRouter();
  const [at, setAt] = useState(0);
  const startX = useRef<number | null>(null);
  const i = Math.min(at, videos.length - 1);
  const v = videos[i];
  if (!v) return null;
  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        onClick={() => router.push(videoHref(v.id))}
        onKeyDown={(e) => e.key === "Enter" && router.push(videoHref(v.id))}
        onPointerDown={(e) => (startX.current = e.clientX)}
        onPointerUp={(e) => {
          if (startX.current === null) return;
          const dx = e.clientX - startX.current;
          startX.current = null;
          const dir = locale === "fa" ? -1 : 1;
          if (dx < -40) setAt((a) => Math.max(0, Math.min(videos.length - 1, a + dir)));
          else if (dx > 40) setAt((a) => Math.max(0, Math.min(videos.length - 1, a - dir)));
        }}
        className="relative h-40 cursor-pointer touch-pan-y overflow-hidden rounded-[28px] bg-[linear-gradient(140deg,var(--mu-t),var(--mu-t))] shadow-[0_20px_40px_-20px_color-mix(in_srgb,var(--mu-t)_75%,transparent)] select-none"
      >
        <span key={v.id} className="absolute inset-0 animate-[kf-fade-up_0.4s_ease]">
          <CoverMedia image={v.thumbnail_url} video={null} sizes="420px" priority />
        </span>
        <span className="absolute inset-0 bg-[linear-gradient(90deg,color-mix(in_srgb,var(--mu-deep)_85%,transparent)_0%,color-mix(in_srgb,var(--mu-deep)_45%,transparent)_55%,transparent_100%)] rtl:bg-[linear-gradient(270deg,color-mix(in_srgb,var(--mu-deep)_85%,transparent)_0%,color-mix(in_srgb,var(--mu-deep)_45%,transparent)_55%,transparent_100%)]" />
        <span className="absolute inset-y-0 start-0 flex w-[66%] flex-col justify-center gap-2 ps-5 text-white">
          {v.is_new && <span className={`w-fit rounded-full px-3 py-1 text-[11.5px] font-bold ${GRAD}`}>{m.food.newVideo}</span>}
          <span className="line-clamp-3 font-display text-[21px] leading-tight font-extrabold" dir="auto">
            {vTitle(v, locale)}
          </span>
        </span>
        <span className="absolute end-4 bottom-4 grid size-12 place-items-center rounded-full bg-white/15 text-white ring-2 ring-white backdrop-blur-md">
          <PlayGlyph size={20} className="translate-x-[1px]" />
        </span>
      </div>
      <div className="mt-2.5 flex justify-center gap-1.5" dir="ltr">
        {videos.map((x, k) => (
          <button key={x.id} type="button" aria-label={String(k + 1)} onClick={() => setAt(k)} className={`h-1.5 rounded-full transition-all ${k === i ? "w-5 bg-(--mu-a)" : "w-1.5 bg-(--mu-d)"}`} />
        ))}
      </div>
    </div>
  );
}

function TopicCard({ t }: { t: FoodTopic }) {
  const { locale } = useI18n();
  return (
    <Link href={`/korea-life/food/browse?topic=${t.id}`} className={`relative w-[148px] shrink-0 snap-start overflow-hidden ${CARD}`}>
      <span className="relative block aspect-[4/3] bg-[linear-gradient(140deg,var(--mu-d),var(--mu-c))]">
        <CoverMedia image={t.image_url} video={null} sizes="142px" still />
      </span>
      <span className="absolute inset-x-0 bottom-0 bg-white/85 py-2 text-center text-[13.5px] font-bold backdrop-blur-md" dir="auto">
        {tTitle(t, locale)}
      </span>
    </Link>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <div className="pastel-cycle -mx-4 flex snap-x gap-3 overflow-x-auto overscroll-x-contain px-4 pb-2 [scrollbar-width:none]">{children}</div>;
}

/* ---------- home ---------- */

export function FoodHome({ name, avatar, announcements }: { name: string | null; avatar: { name: string | null; email: string | null; avatarKey: AvatarKey | null; customAvatarUrl: string | null }; announcements?: ReactNode }) {
  const { m } = useI18n();
  const t = m.food;
  const f = useFood();
  const [cat, setCat] = useState<"all" | FoodCategory>("all");
  const [query, setQuery] = useState<string | null>(null);
  const inCat = (v: FoodVideo) => cat === "all" || v.category === cat;
  const vids = f.videos.filter(inCat);
  const flagged = vids.filter((v) => v.is_featured);
  const hero = (flagged.length ? flagged : vids).slice(0, 5);
  const trending = trendingOf(vids);
  const mine = f.saved.map((id) => f.byId.get(id)).filter((v): v is FoodVideo => !!v);
  const chips = (["all", ...FOOD_CATEGORIES] as const).map((k) => ({ key: k, label: t.categories[k], icon: CAT_ICON[k](24) }));
  const q = (query ?? "").trim().toLowerCase();
  const hits = q ? f.videos.filter((v) => [v.title, v.title_en, ...v.tags].some((x) => x?.toLowerCase().includes(q))) : null;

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
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.searchPlaceholder}
          className="mb-4 h-12 w-full rounded-full bg-white px-5 text-[15px] shadow-[0_8px_20px_-14px_color-mix(in_srgb,var(--mu-t)_50%,transparent)] ring-1 ring-(--mu-d) outline-none focus:ring-2 focus:ring-(--mu-c)"
          dir="auto"
        />
      )}

      {hits ? (
        hits.length ? (
          <ul className="pastel-cycle flex flex-col gap-2.5">
            {hits.map((v) => (
              <VideoRow key={v.id} v={v} />
            ))}
          </ul>
        ) : (
          <p className="py-10 text-center text-sm text-ink-soft">{t.noResults}</p>
        )
      ) : (
        <>
          <section className="mb-5">{announcements ?? (hero.length > 0 ? <HeroCarousel key={cat} videos={hero} /> : <FoodBanner />)}</section>

          <section className="mb-6">
            <CategoryChips items={chips} active={cat} onChange={(k) => setCat(k as "all" | FoodCategory)} />
          </section>

          {trending.length > 0 && (
            <section className="mb-7">
              <SectionTitle icon={<FlameIcon />} title={m.shelves.trending} href={`/korea-life/food/browse${cat === "all" ? "" : `?cat=${cat}`}`} seeAll={t.seeAll} />
              <Row>
                {trending.map((v) => (
                  <VideoCard key={v.id} v={v} width={148} />
                ))}
              </Row>
            </section>
          )}

          {vids.length > 0 && (
            <section className="mb-7">
              <SectionTitle icon={<EyeI size={22} />} title={m.shelves.mostViewed} href="/korea-life/food/browse" seeAll={t.seeAll} />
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
              <p className="rounded-2xl bg-white/70 px-4 py-3 text-[13px] text-ink-soft">{f.signedIn ? m.shelves.myVideosEmpty : m.shelves.myVideosSignIn}</p>
            )}
          </section>

          {f.topics.length > 0 && (
            <section className="mb-7">
              <SectionTitle icon={<TagI size={22} />} title={t.topics} />
              <Row>
                {f.topics.map((tp) => (
                  <TopicCard key={tp.id} t={tp} />
                ))}
              </Row>
            </section>
          )}

          <section className="pastel-cycle grid grid-cols-2 gap-3">
            <Link href="/korea-life/food/categories" className={`flex items-center gap-3 p-3.5 ${CARD}`}>
              <span className={`grid size-11 place-items-center rounded-2xl text-white ${GRAD}`}>
                <BowlI size={22} />
              </span>
              <span className="text-[14px] font-bold">{t.categoriesTitle}</span>
            </Link>
            <Link href="/korea-life/food/playlists" className={`flex items-center gap-3 p-3.5 ${CARD}`}>
              <span className={`grid size-11 place-items-center rounded-2xl text-white ${GRAD}`}>
                <ListI size={22} />
              </span>
              <span className="text-[14px] font-bold">{t.playlists}</span>
            </Link>
          </section>

          {f.videos.length === 0 && <p className={`mt-5 p-8 text-center text-sm text-ink-soft ${CARD}`}>{t.empty}</p>}
        </>
      )}
    </PodScreen>
  );
}

const FlameIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12.5 2.5c.6 3.3-1.5 5.1-3 6.8C8 11 7 12.6 7 15a5 5 0 0 0 10 0c0-2-.8-3.4-1.8-4.6-.2 1.3-.9 2.2-1.9 2.6.7-3.4-.2-7.2-.8-10.5z" />
  </svg>
);

/* ---------- video page ---------- */

function Action({ icon, label, on, onClick, disabled }: { icon: ReactNode; label: string; on?: boolean; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={on} className="flex min-w-0 flex-1 flex-col items-center gap-1.5 disabled:opacity-40">
      <span className={`grid size-12 place-items-center rounded-full transition active:scale-90 ${on ? "bg-(--mu-d) text-(--mu-a)" : "bg-white text-ink shadow-[0_8px_18px_-12px_color-mix(in_srgb,var(--mu-t)_45%,transparent)] ring-1 ring-(--mu-d)"}`}>{icon}</span>
      <span className="max-w-full truncate text-[11.5px] text-ink-soft">{label}</span>
    </button>
  );
}

export function FoodVideoView({ id }: { id: string }) {
  const { m, locale } = useI18n();
  const t = m.food;
  const f = useFood();
  const [more, setMore] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const counted = useRef(false);
  const v = f.byId.get(id);

  useEffect(() => {
    if (!v || counted.current) return;
    counted.current = true;
    void addFoodView(v.id);
  }, [v]);

  if (!v) return <PodScreen>{<p className={`mt-10 p-8 text-center text-sm text-ink-soft ${CARD}`}>{t.empty}</p>}</PodScreen>;
  const ch = v.channel_id ? f.channelById.get(v.channel_id) : undefined;
  const reaction = f.reactions[v.id];
  const saved = f.saved.includes(v.id);
  const subbed = ch ? f.subscribed.includes(ch.id) : false;
  const related = f.videos
    .filter((x) => x.id !== v.id && (x.category === v.category || (v.topic_id && x.topic_id === v.topic_id)))
    .slice(0, 10);
  const about = vDesc(v, locale);
  const flash = (text: string) => {
    setToast(text);
    setTimeout(() => setToast(null), 2000);
  };

  async function share() {
    const url = `${location.origin}${videoHref(id)}`;
    try {
      if (navigator.share) await navigator.share({ title: v ? vTitle(v, locale) : "", url });
      else {
        await navigator.clipboard.writeText(url);
        flash(t.shared);
      }
    } catch {
      /* cancelled */
    }
  }
  async function download() {
    const url = await getFoodVideoUrl(id, true);
    if (url) window.location.assign(url);
    else flash(f.signedIn ? t.unavailable : t.signIn);
  }

  return (
    <PodScreen>
      <div className="mb-3 flex items-center">
        <BackButton href="/korea-life/food" label={t.backToFood} />
      </div>
      <VideoPlayer
        loadSrc={() => getFoodVideoUrl(id)}
        enabled={f.signedIn}
        poster={v.thumbnail_url}
        transcript={v.transcript}
        durationHint={v.duration_seconds}
        labels={{ play: t.play, cc: t.cc, speed: t.speed, fullscreen: t.fullscreen, unavailable: f.signedIn ? t.unavailable : t.signIn }}
      />

      <h1 className="mt-4 font-display text-[20px] leading-snug font-extrabold" dir="auto">
        {vTitle(v, locale)}
      </h1>
      <p className="mt-1 flex items-center gap-1 text-[12.5px] text-ink-soft">
        <EyeI size={14} />
        {t.views.replace("{n}", compact(v.views, locale))}
      </p>

      {ch && (
        <div className="mt-3 flex items-center gap-3">
          <span className="relative size-12 shrink-0 overflow-hidden rounded-full bg-(--mu-d) ring-2 ring-white">
            <CoverMedia image={ch.avatar_url} video={null} sizes="48px" still />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1 text-[15px] font-bold" dir="auto">
              <span className="truncate">{locale === "en" ? ch.name_en || ch.name : ch.name}</span>
              {ch.is_verified && <VerifiedI size={16} />}
            </span>
            <span className="block text-[12px] text-ink-soft">{t.subscribers.replace("{n}", compact(f.subscribersOf(ch.id), locale))}</span>
          </span>
          {f.signedIn && (
            <button type="button" onClick={() => f.toggleSubscribe(ch.id)} className={`h-10 shrink-0 rounded-full px-5 text-[13.5px] font-bold ${subbed ? "bg-(--mu-e) text-ink-soft" : `${GRAD} text-white shadow-[0_10px_20px_-10px_color-mix(in_srgb,var(--mu-a)_90%,transparent)]`}`}>
              {subbed ? t.subscribed : t.subscribe}
            </button>
          )}
        </div>
      )}

      <div className="pastel-cycle mt-5 flex justify-between gap-1">
        <Action icon={<HeartIcon filled={reaction === 1} />} label={compact(f.likesOf(v.id), locale)} on={reaction === 1} onClick={() => f.react(v.id, 1)} disabled={!f.signedIn} />
        <Action icon={<ThumbI size={21} down />} label={t.dislike} on={reaction === -1} onClick={() => f.react(v.id, -1)} disabled={!f.signedIn} />
        <Action icon={<BookmarkI size={20} filled={saved} />} label={t.save} on={saved} onClick={() => f.toggleSave(v.id)} disabled={!f.signedIn} />
        <Action icon={<DownloadI size={21} />} label={t.download} onClick={download} />
        <Action icon={<ShareI size={20} />} label={t.share} onClick={share} />
      </div>

      {(about || v.tags.length > 0) && (
        <div className={`mt-5 p-4 ${CARD}`}>
          {about && (
            <>
              <p className={`text-[14px] leading-7 text-ink-soft ${more ? "" : "line-clamp-2"}`} dir="auto">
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
                <Link key={tag} href={`/korea-life/food/browse?q=${encodeURIComponent(tag)}`} className="rounded-full bg-(--mu-e) px-3.5 py-1.5 text-[13px] font-semibold" dir="auto">
                  #{tag}
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {related.length > 0 && (
        <section className="mt-7">
          <SectionTitle icon={<VideoListI size={22} />} title={t.related} href={`/korea-life/food/browse?cat=${v.category}`} seeAll={t.seeAll} />
          <Row>
            {related.map((x) => (
              <VideoCard key={x.id} v={x} width={148} />
            ))}
          </Row>
        </section>
      )}

      {toast && <p className="fixed inset-x-0 bottom-32 z-[80] mx-auto w-fit rounded-full bg-ink px-4 py-2 text-xs text-white">{toast}</p>}
    </PodScreen>
  );
}

const HeartIcon = ({ filled }: { filled?: boolean }) => (
  <svg width="21" height="21" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z" />
  </svg>
);

/* ---------- categories (reference: 2×2 photo cards) ---------- */

export function FoodCategories({ images, videos }: { images: CardImages; videos: CardVideos }) {
  const { m } = useI18n();
  const t = m.food;
  return (
    <PodScreen>
      <header className="mb-5 flex items-center gap-3">
        <BackButton href="/korea-life/food" label={t.backToFood} />
        <h1 className="flex-1 font-display text-[23px] font-extrabold">{t.categoriesTitle}</h1>
      </header>
      <div className="pastel-cycle grid grid-cols-2 gap-3">
        {FOOD_CATEGORIES.map((c) => (
          <Link key={c} href={`/korea-life/food/browse?cat=${c}`} className={`overflow-hidden ${CARD}`}>
            <span className="relative block aspect-[5/4] bg-[linear-gradient(140deg,var(--mu-d),var(--mu-c))]">
              <CoverMedia image={images[`food.${c}`]} video={videos[`food.${c}`]} sizes="200px" />
              {!images[`food.${c}`] && !videos[`food.${c}`] && <span className="absolute inset-0 grid place-items-center text-(--mu-a)/70">{CAT_ICON[c](54)}</span>}
            </span>
            <span className="flex items-start gap-2.5 bg-[linear-gradient(180deg,#fff,var(--mu-e))] p-3">
              <span className="mt-0.5 text-(--mu-a)">{CAT_ICON[c](24)}</span>
              <span className="min-w-0">
                <span className="block truncate text-[16px] font-extrabold">{t.categoryCards[c].title}</span>
                <span className="mt-0.5 block text-[11.5px] leading-5 text-ink-soft">{t.categoryCards[c].sub}</span>
              </span>
            </span>
          </Link>
        ))}
      </div>
    </PodScreen>
  );
}

/* ---------- browse (category / topic / tag) ---------- */

export function FoodBrowse({ cat, topic, q }: { cat: FoodCategory | null; topic: string | null; q: string | null }) {
  const { m, locale } = useI18n();
  const t = m.food;
  const f = useFood();
  const tp = topic ? f.topicById.get(topic) : undefined;
  const needle = q?.toLowerCase() ?? null;
  const list = f.videos.filter((v) => (!cat || v.category === cat) && (!topic || v.topic_id === topic) && (!needle || [v.title, v.title_en, ...v.tags].some((x) => x?.toLowerCase().includes(needle))));
  const title = tp ? tTitle(tp, locale) : cat ? t.categoryCards[cat].title : q ? `#${q}` : t.allVideos;
  return (
    <PodScreen>
      <header className="mb-5 flex items-center gap-3">
        <BackButton href="/korea-life/food" label={t.backToFood} />
        <div className="min-w-0">
          <h1 className="truncate font-display text-[22px] font-extrabold" dir="auto">
            {title}
          </h1>
          <p className="text-[12.5px] text-ink-soft">{t.videos.replace("{n}", formatNumber(list.length, locale))}</p>
        </div>
      </header>
      {list.length ? (
        <div className="pastel-cycle grid grid-cols-2 gap-3">
          {list.map((v) => (
            <VideoCard key={v.id} v={v} />
          ))}
        </div>
      ) : (
        <p className="py-10 text-center text-sm text-ink-soft">{t.noResults}</p>
      )}
    </PodScreen>
  );
}

/* ---------- playlists (reference: rows with a thumbnail, count and more) ---------- */

export function FoodPlaylists() {
  const { m, locale } = useI18n();
  const t = m.food;
  const f = useFood();
  const rows = [
    ...(f.signedIn ? [{ id: "saved", title: t.saved, ids: f.saved, cover: f.byId.get(f.saved[0] ?? "")?.thumbnail_url ?? null }] : []),
    ...f.playlists.map((p) => ({ id: p.id, title: locale === "en" ? p.title_en || p.title : p.title, ids: p.video_ids, cover: p.cover_url ?? f.byId.get(p.video_ids[0] ?? "")?.thumbnail_url ?? null })),
  ];
  return (
    <PodScreen>
      <header className="mb-5 flex items-center gap-3">
        <BackButton href="/korea-life/food" label={t.backToFood} />
        <h1 className="flex flex-1 items-center gap-2 font-display text-[23px] font-extrabold">
          <span className="text-(--mu-a)">
            <ListI size={26} />
          </span>
          {t.playlists}
        </h1>
      </header>
      <ul className="pastel-cycle flex flex-col gap-3">
        {rows.map((r) => (
          <li key={r.id}>
            <Link href={`/korea-life/food/playlist/${r.id}`} className={`flex items-center gap-3.5 p-2 pe-3 ${CARD}`}>
              <span className="relative grid h-[78px] w-[124px] shrink-0 place-items-center overflow-hidden rounded-[16px] bg-[linear-gradient(140deg,var(--mu-d),var(--mu-c))]">
                <CoverMedia image={r.cover} video={null} sizes="128px" still />
                <span className="relative grid size-10 place-items-center rounded-full bg-black/25 text-white ring-2 ring-white/90 backdrop-blur-sm">
                  <PlayGlyph size={15} className="translate-x-[1px]" />
                </span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15.5px] font-bold" dir="auto">
                  {r.title}
                </span>
                <span className="mt-0.5 block text-[13px] text-ink-soft">{t.videos.replace("{n}", formatNumber(r.ids.filter((x) => f.byId.has(x)).length, locale))}</span>
              </span>
              <span className="text-ink-soft">
                <MoreI size={20} />
              </span>
            </Link>
          </li>
        ))}
        {rows.length === 0 && <p className="py-10 text-center text-sm text-ink-soft">{t.empty}</p>}
      </ul>
    </PodScreen>
  );
}

export function FoodPlaylistView({ id }: { id: string }) {
  const { m, locale } = useI18n();
  const t = m.food;
  const f = useFood();
  const pl = f.playlists.find((p) => p.id === id);
  const ids = id === "saved" ? f.saved : (pl?.video_ids ?? []);
  const list = ids.map((x) => f.byId.get(x)).filter((v): v is FoodVideo => !!v);
  const title = id === "saved" ? t.saved : pl ? (locale === "en" ? pl.title_en || pl.title : pl.title) : t.playlists;
  return (
    <PodScreen>
      <header className="mb-5 flex items-center gap-3">
        <BackButton href="/korea-life/food/playlists" label={t.playlists} />
        <div className="min-w-0">
          <h1 className="truncate font-display text-[22px] font-extrabold" dir="auto">
            {title}
          </h1>
          <p className="text-[12.5px] text-ink-soft">{t.videos.replace("{n}", formatNumber(list.length, locale))}</p>
        </div>
      </header>
      {list.length ? (
        <ul className="pastel-cycle flex flex-col gap-2.5">
          {list.map((v) => (
            <VideoRow key={v.id} v={v} />
          ))}
        </ul>
      ) : (
        <p className="py-10 text-center text-sm text-ink-soft">{t.empty}</p>
      )}
    </PodScreen>
  );
}
