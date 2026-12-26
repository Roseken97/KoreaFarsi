"use client";

import Link from "next/link";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { HaruPage,HaruHero,HaruCategories,HaruShelf,HaruGrid,HaruMedia,HaruShortcut } from "@/components/haru-approved/ApprovedHaru";
import { CoverMedia } from "@/components/media/CoverMedia";
import { VideoPlayer } from "@/components/media/VideoPlayer";
import { PlayGlyph } from "@/components/music/icons";
import { mostViewedOf, trendingOf } from "@/lib/shelves";
import { BookmarkI, ListI, MoreI, ShareI, VerifiedI } from "@/components/podcast/icons";
import { BackButton, CARD, GRAD, PodScreen, SectionTitle, compact } from "@/components/podcast/parts";

import type { AvatarKey } from "@/lib/avatars";
import type { CardImages, CardVideos } from "@/lib/card-images/slots";
import { addFoodView, getFoodVideoUrl } from "@/lib/food/actions";
import { FOOD_CATEGORIES, type FoodCategory, type FoodTopic, type FoodVideo } from "@/lib/food/types";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { formatTime } from "@/lib/music/lyrics";
import { useFood } from "./FoodProvider";
import { BowlI, CakeI, ChefI, EyeI, MukbangI, StoreI, ThumbI, VideoListI } from "./icons";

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


/** Big swipeable featured card with "New Video" badge, title and play, dots below (reference hero). */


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

export function FoodHome({ announcements }: { name: string | null; avatar: { name: string | null; email: string | null; avatarKey: AvatarKey | null; customAvatarUrl: string | null }; announcements?: ReactNode }) {
  const {m,locale}=useI18n();const t=m.food;const f=useFood();
  const [cat,setCat]=useState<"all"|FoodCategory>("all");const [query,setQuery]=useState<string|null>(null);
  const vids=f.videos.filter(v=>cat==="all"||v.category===cat);
  const trending=trendingOf(vids);const mine=f.saved.map(id=>f.byId.get(id)).filter((v):v is FoodVideo=>!!v);
  const q=(query??"").trim().toLowerCase();
  const hits=q?f.videos.filter(v=>[v.title,v.title_en,...v.tags].some(x=>x?.toLowerCase().includes(q))):null;
  const cards=(items:FoodVideo[])=><HaruGrid>{items.map((v,index)=><HaruMedia section="food" key={v.id} href={videoHref(v.id)} title={vTitle(v,locale)} subtitle={vDesc(v,locale)} image={v.thumbnail_url} index={index}/>)}</HaruGrid>;
  return <HaruPage section="food" search query={query} onQuery={setQuery}>
    {hits?(hits.length?<ul className="pastel-cycle flex flex-col gap-2.5">{hits.map(v=><VideoRow key={v.id} v={v}/>)}</ul>:<p className="hs-empty">{t.noResults}</p>):<>
      {announcements??<HaruHero section="food"/>}<HaruCategories section="food" active={cat} onChange={k=>setCat(k as typeof cat)}/>
      <HaruShelf section="food" index={1} href={`/korea-life/food/browse${cat==="all"?"":`?cat=${cat}`}`} empty={t.empty}>{trending.length?cards(trending):undefined}</HaruShelf>
      <HaruShelf section="food" index={2} compact href="/korea-life/food/browse">{vids.length?cards(mostViewedOf(vids)):undefined}</HaruShelf>
      <HaruShelf section="food" index={3} empty={f.signedIn?m.shelves.myVideosEmpty:m.shelves.myVideosSignIn}>{mine.length?cards(mine):undefined}</HaruShelf>
      <div className="hs-shortcuts"><HaruShortcut section="food" index={0} href="/korea-life/food/categories"/><HaruShortcut section="food" index={1} href="/korea-life/food/playlists"/></div>
      <HaruShelf section="food" index={4} compact>{f.topics.length?<Row>{f.topics.map(tp=><TopicCard key={tp.id} t={tp}/>)}</Row>:undefined}</HaruShelf>
    </>}
  </HaruPage>;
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
