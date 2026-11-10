"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CoverMedia } from "@/components/media/CoverMedia";
import { VideoPlayer } from "@/components/media/VideoPlayer";
import { PlayGlyph } from "@/components/music/icons";
import { EyeI } from "@/components/food/icons";
import { mostViewedOf, trendingOf } from "@/lib/shelves";
import { BookmarkI, CheckI, DownloadI, HeartI, PlaylistAddI, PlusI, SearchI, ShareI, TrashI, VerifiedI } from "@/components/podcast/icons";
import { BackButton, CARD, CategoryChips, GRAD, PodScreen, RoundButton, SectionTitle, compact } from "@/components/podcast/parts";
import { Avatar } from "@/components/ui/Avatar";
import type { AvatarKey } from "@/lib/avatars";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { formatTime } from "@/lib/music/lyrics";
import { addTravelComment, addTravelView, deleteTravelComment, getTravelVideoUrl, type PlanInput } from "@/lib/travel/actions";
import { GUIDE_KINDS, TRAVEL_REGIONS, flagOf, type GuideKind, type PlanItem, type TravelComment, type TravelDestination, type TravelGuide, type TravelPlan, type TravelTrip, type TravelVideo } from "@/lib/travel/types";
import { BagI, BookI, BulbI, CalendarI, CalendarPlusI, CameraI, CheckBoxI, CoinsI, CompassI, IdCardI, MapI, PinI, PlaneI } from "./icons";
import { useTravel } from "./TravelProvider";

/* ---------- helpers ---------- */

const T = (fa: string, en: string | null, l: Locale) => (l === "en" ? en || fa : fa);
const vHref = (id: string) => `/korea-life/travel/video/${id}`;
const dName = (d: TravelDestination, l: Locale) => T(d.name, d.name_en, l);
const KIND_ICON: Record<GuideKind, ReactNode> = { tips: <PlaneI size={26} />, itineraries: <CalendarI size={26} />, budget: <CoinsI size={26} />, packing: <BagI size={26} />, visa: <IdCardI size={26} /> };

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

export function VideoCard({ v, width }: { v: TravelVideo; width?: number }) {
  const { m, locale } = useI18n();
  return (
    <Link href={vHref(v.id)} className={`shrink-0 snap-start p-1.5 ${CARD} ${width ? "" : "w-full"}`} style={width ? { width } : undefined}>
      <span className="relative block aspect-[4/3] overflow-hidden rounded-[16px] bg-[linear-gradient(140deg,var(--mu-c),var(--mu-c))]">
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
        {T(v.title, v.title_en, locale)}
      </span>
      <span className="flex items-center gap-1 px-1 pt-1 pb-1 text-[11.5px] text-ink-soft">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
          <circle cx="12" cy="12" r="2.8" />
        </svg>
        {m.travel.views.replace("{n}", compact(v.views, locale))}
      </span>
    </Link>
  );
}

function VideoRow({ v, trailing }: { v: TravelVideo; trailing?: ReactNode }) {
  const { m, locale } = useI18n();
  const tr = useTravel();
  const d = v.destination_id ? tr.destById.get(v.destination_id) : undefined;
  return (
    <li className={`flex items-center gap-3 p-2 ${CARD}`}>
      <Link href={vHref(v.id)} className="flex min-w-0 flex-1 items-center gap-3">
        <span className="relative h-[78px] w-[124px] shrink-0 overflow-hidden rounded-[16px] bg-[linear-gradient(140deg,var(--mu-c),var(--mu-c))]">
          <CoverMedia image={v.thumbnail_url} video={null} sizes="118px" still />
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
            {d && (
              <bdi className="truncate">
                {flagOf(d.country_code)} {dName(d, locale)}
              </bdi>
            )}
            {d && <span aria-hidden>·</span>}
            <bdi className="shrink-0">{m.travel.views.replace("{n}", compact(v.views, locale))}</bdi>
          </span>
        </span>
      </Link>
      {trailing}
    </li>
  );
}

function DestinationCard({ d, small = false }: { d: TravelDestination; small?: boolean }) {
  const { m, locale } = useI18n();
  const tr = useTravel();
  const count = tr.videos.filter((v) => v.destination_id === d.id).length;
  const fav = tr.favorites.includes(d.id);
  return (
    <div className={`relative overflow-hidden ${CARD} ${small ? "w-[148px] shrink-0 snap-start" : ""}`}>
      <Link href={`/korea-life/travel/destination/${d.id}`} className="block">
        <span className={`relative block ${small ? "aspect-[4/3]" : "aspect-[4/3]"} bg-[linear-gradient(140deg,var(--mu-c),var(--mu-d))]`}>
          <CoverMedia image={d.image_url} video={null} sizes={small ? "140px" : "200px"} still />
        </span>
        <span className="block bg-white/90 px-3 pt-2 pb-2.5 backdrop-blur-md">
          <span className="block truncate text-[15px] font-bold" dir="auto">
            {flagOf(d.country_code)} {dName(d, locale)}
          </span>
          <span className="block text-[12px] text-ink-soft">{m.travel.videos.replace("{n}", formatNumber(count, locale))}</span>
        </span>
      </Link>
      {!small && tr.signedIn && (
        <button type="button" onClick={() => tr.toggleFavorite(d.id)} aria-pressed={fav} aria-label="favorite" className={`absolute end-2.5 top-2.5 grid size-8 place-items-center rounded-full backdrop-blur-md ${fav ? "bg-white text-(--mu-a)" : "bg-black/25 text-white"}`}>
          <HeartI size={18} filled={fav} />
        </button>
      )}
    </div>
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
        <span className="absolute inset-0 bg-[linear-gradient(90deg,color-mix(in_srgb,var(--mu-deep)_85%,transparent)_0%,color-mix(in_srgb,var(--mu-deep)_45%,transparent)_55%,transparent_100%)] rtl:bg-[linear-gradient(270deg,color-mix(in_srgb,var(--mu-deep)_85%,transparent)_0%,color-mix(in_srgb,var(--mu-deep)_45%,transparent)_55%,transparent_100%)]" />
        <span className="absolute inset-y-0 start-0 flex w-[70%] flex-col justify-center gap-2 ps-5 text-white">
          {s.badge && (
            <span className={`flex w-fit items-center gap-1 rounded-full px-3 py-1 text-[11.5px] font-bold ${GRAD}`}>
              {s.badge} <PlaneI size={14} />
            </span>
          )}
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
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className="rtl:-scale-x-100" aria-hidden="true">
              <path d="m9 6 6 6-6 6" />
            </svg>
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

export function TravelHome({ name, avatar, announcements }: { name: string | null; avatar: { name: string | null; email: string | null; avatarKey: AvatarKey | null; customAvatarUrl: string | null }; announcements?: ReactNode }) {
  const { m, locale } = useI18n();
  const t = m.travel;
  const tr = useTravel();
  const router = useRouter();
  const [cat, setCat] = useState<"all" | TravelVideo["category"]>("all");
  const [query, setQuery] = useState<string | null>(null);
  const vids = tr.videos.filter((v) => cat === "all" || v.category === cat);
  const trending = trendingOf(vids);
  const mine = tr.saved.map((id) => tr.byId.get(id)).filter((v): v is TravelVideo => !!v);
  const popular = tr.destinations.filter((d) => d.is_popular).concat(tr.destinations.filter((d) => !d.is_popular)).slice(0, 10);
  const featured = tr.videos.filter((v) => v.is_featured).slice(0, 4);
  const slides: Slide[] = [
    { key: "explore", image: popular[0]?.image_url ?? featured[0]?.thumbnail_url ?? null, badge: t.newTrip, title: t.heroTitle, body: t.heroBody, cta: t.startExploring, href: "/korea-life/travel/destinations" },
    ...featured.map((v) => ({ key: v.id, image: v.thumbnail_url, badge: v.is_new ? t.newTrip : null, title: T(v.title, v.title_en, locale), body: T(v.description ?? "", v.description_en, locale) || null, cta: t.play, href: vHref(v.id) })),
  ];
  const chips = [
    { key: "all", label: t.chips.all, icon: <CompassI size={24} /> },
    { key: "destinations", label: t.chips.destinations, icon: <PinI size={24} /> },
    { key: "vlogs", label: t.chips.vlogs, icon: <CameraI size={24} /> },
    { key: "guides", label: t.chips.guides, icon: <BookI size={24} /> },
    { key: "tips", label: t.chips.tips, icon: <BulbI size={24} /> },
  ];
  const q = (query ?? "").trim().toLowerCase();
  const hits = q
    ? {
        dest: tr.destinations.filter((d) => [d.name, d.name_en].some((x) => x?.toLowerCase().includes(q))),
        vids: tr.videos.filter((v) => [v.title, v.title_en, v.place_name, ...v.tags].some((x) => x?.toLowerCase().includes(q))),
      }
    : null;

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
        <section className="flex flex-col gap-4">
          {hits.dest.length > 0 && (
            <Row>
              {hits.dest.map((d) => (
                <DestinationCard key={d.id} d={d} small />
              ))}
            </Row>
          )}
          <ul className="pastel-cycle flex flex-col gap-2.5">
            {hits.vids.map((v) => (
              <VideoRow key={v.id} v={v} />
            ))}
          </ul>
          {!hits.dest.length && !hits.vids.length && <p className="py-10 text-center text-sm text-ink-soft">{t.noResults}</p>}
        </section>
      ) : (
        <>
          <section className="mb-5">{announcements ?? <HeroCarousel slides={slides} />}</section>
          <section className="mb-6">
            <CategoryChips items={chips} active={cat} onChange={(k) => (k === "destinations" ? router.push("/korea-life/travel/destinations") : setCat(k as typeof cat))} />
          </section>

          {trending.length > 0 && (
            <section className="mb-7">
              <SectionTitle icon={<FlameIcon />} title={m.shelves.trending} href={`/korea-life/travel/browse${cat === "all" ? "" : `?cat=${cat}`}`} seeAll={t.seeAll} />
              <Row>
                {trending.map((v) => (
                  <VideoCard key={v.id} v={v} width={148} />
                ))}
              </Row>
            </section>
          )}

          {vids.length > 0 && (
            <section className="mb-7">
              <SectionTitle icon={<EyeI size={22} />} title={m.shelves.mostViewed} href="/korea-life/travel/browse" seeAll={t.seeAll} />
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
              <p className="rounded-2xl bg-white/70 px-4 py-3 text-[13px] text-ink-soft">{tr.signedIn ? m.shelves.myVideosEmpty : m.shelves.myVideosSignIn}</p>
            )}
          </section>

          {popular.length > 0 && (
            <section className="mb-7">
              <SectionTitle icon={<PinI size={22} />} title={t.destinations} href="/korea-life/travel/destinations" seeAll={t.seeAll} />
              <Row>
                {popular.map((d) => (
                  <DestinationCard key={d.id} d={d} small />
                ))}
              </Row>
            </section>
          )}

          <div className="pastel-cycle">
            <GuidesBanner />
            <PlanCta />
          </div>

          {tr.videos.length === 0 && tr.destinations.length === 0 && <p className={`mt-5 p-8 text-center text-sm text-ink-soft ${CARD}`}>{t.empty}</p>}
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

function GuidesBanner() {
  const { m } = useI18n();
  const tr = useTravel();
  const img = tr.trips[0]?.cover_url ?? tr.guides[0]?.cover_url ?? null;
  return (
    <Link href="/korea-life/travel/guides" className="relative mb-4 block h-[128px] overflow-hidden rounded-[26px] bg-[linear-gradient(120deg,var(--mu-deep),var(--mu-t))] text-white shadow-[0_18px_36px_-18px_color-mix(in_srgb,var(--mu-t)_80%,transparent)]">
      <span className="absolute inset-y-0 end-0 w-1/2 opacity-80">
        <CoverMedia image={img} video={null} sizes="200px" still />
      </span>
      <span className="absolute inset-0 bg-[linear-gradient(90deg,var(--mu-deep)_40%,transparent)] rtl:bg-[linear-gradient(270deg,var(--mu-deep)_40%,transparent)]" />
      <span className="relative flex h-full flex-col justify-center gap-1 ps-5">
        <span className="font-display text-[22px] font-extrabold">{m.travel.guidesTitle}</span>
        <span className="max-w-[60%] text-[12.5px] leading-5 text-white/85">{m.travel.guidesBody}</span>
      </span>
    </Link>
  );
}

function PlanCta() {
  const { m } = useI18n();
  return (
    <Link href="/korea-life/travel/plans" className="flex items-center gap-4 rounded-[26px] bg-[linear-gradient(120deg,var(--mu-b),var(--mu-a)_55%,var(--mu-t))] p-4 text-white shadow-[0_18px_36px_-18px_color-mix(in_srgb,var(--mu-a)_80%,transparent)]">
      <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/30">
        <CalendarPlusI size={30} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-[18px] font-extrabold">{m.travel.planTitle}</span>
        <span className="mt-0.5 block text-[12px] leading-5 text-white/85">{m.travel.planBody}</span>
      </span>
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/90 text-ink">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className="rtl:-scale-x-100" aria-hidden="true">
          <path d="m9 6 6 6-6 6" />
        </svg>
      </span>
    </Link>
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

function PlanSheet({ videoId, open, onClose, flash }: { videoId: string; open: boolean; onClose: () => void; flash: (t: string) => void }) {
  const { m } = useI18n();
  const t = m.travel;
  const tr = useTravel();
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[66] mx-auto flex max-w-app items-end bg-black/30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 320, damping: 32 }} onClick={(e) => e.stopPropagation()} className="max-h-[70dvh] w-full overflow-y-auto rounded-t-[30px] bg-white px-5 pt-3 pb-8">
            <span className="mx-auto mb-3 block h-1 w-10 rounded-full bg-line" />
            <h3 className="mb-3 font-display text-[17px] font-bold">{t.addToPlan}</h3>
            <ul className="pastel-cycle flex flex-col gap-1">
              {tr.plans.map((p) => {
                const has = p.video_ids.includes(videoId);
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={async () => {
                        const ids = has ? p.video_ids.filter((x) => x !== videoId) : [...p.video_ids, videoId];
                        if (await tr.savePlan(p.id, { ...p, video_ids: ids }) && !has) flash(t.addedToPlan.replace("{name}", p.title));
                      }}
                      className="flex w-full items-center gap-3 rounded-2xl p-2.5 text-start hover:bg-(--mu-e)"
                    >
                      <span className={`grid size-7 place-items-center rounded-full ${has ? `${GRAD} text-white` : "ring-2 ring-(--mu-c)"}`}>{has && <CheckI size={15} />}</span>
                      <span className="flex-1 truncate font-semibold" dir="auto">
                        {p.title}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <Link href="/korea-life/travel/plans" className={`mt-3 flex h-12 items-center justify-center gap-2 rounded-full font-bold text-white ${GRAD}`}>
              <PlusI size={18} />
              {t.newPlan}
            </Link>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function TravelVideoView({ id, comments: initial, myName }: { id: string; comments: TravelComment[]; myName: string }) {
  const { m, locale } = useI18n();
  const t = m.travel;
  const tr = useTravel();
  const [tab, setTab] = useState<"about" | "chapters" | "map" | "comments">("about");
  const [more, setMore] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [time, setTime] = useState(0);
  const [comments, setComments] = useState(initial);
  const [draft, setDraft] = useState("");
  const [flash, toast] = useFlash();
  const seek = useRef<((s: number) => void) | null>(null) as MutableRefObject<((s: number) => void) | null>;
  const counted = useRef(false);
  const v = tr.byId.get(id);

  useEffect(() => {
    if (!v || counted.current) return;
    counted.current = true;
    void addTravelView(v.id);
  }, [v]);

  if (!v) return <PodScreen>{<p className={`mt-10 p-8 text-center text-sm text-ink-soft ${CARD}`}>{t.empty}</p>}</PodScreen>;
  const ch = v.channel_id ? tr.channelById.get(v.channel_id) : undefined;
  const d = v.destination_id ? tr.destById.get(v.destination_id) : undefined;
  const liked = tr.liked.includes(v.id);
  const saved = tr.saved.includes(v.id);
  const subbed = ch ? tr.subscribed.includes(ch.id) : false;
  const about = T(v.description ?? "", v.description_en, locale);
  const related = tr.videos.filter((x) => x.id !== v.id && ((v.destination_id && x.destination_id === v.destination_id) || x.category === v.category)).slice(0, 10);
  const chapterAt = v.chapters.reduce((acc, c, i) => (c.t <= time + 0.2 ? i : acc), -1);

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
    const url = await getTravelVideoUrl(id, true);
    if (url) window.location.assign(url);
    else flash(tr.signedIn ? t.unavailable : t.signIn);
  }

  const tabs = [
    { k: "about" as const, label: t.tabs.about },
    { k: "chapters" as const, label: t.tabs.chapters },
    { k: "map" as const, label: t.tabs.map },
    { k: "comments" as const, label: `${t.tabs.comments}${comments.length ? ` ${compact(comments.length, locale)}` : ""}` },
  ];

  return (
    <PodScreen>
      <div className="mb-3 flex items-center">
        <BackButton href="/korea-life/travel" label={t.backToTravel} />
      </div>
      <VideoPlayer
        loadSrc={() => getTravelVideoUrl(id)}
        enabled={tr.signedIn}
        poster={v.thumbnail_url}
        transcript={v.transcript}
        durationHint={v.duration_seconds}
        labels={{ play: t.play, cc: t.cc, speed: t.speed, fullscreen: t.fullscreen, unavailable: tr.signedIn ? t.unavailable : t.signIn }}
        onTime={setTime}
        seekRef={seek}
      />

      <h1 className="mt-4 font-display text-[20px] leading-snug font-extrabold" dir="auto">
        {T(v.title, v.title_en, locale)} {d ? flagOf(d.country_code) : ""}
      </h1>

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
            <span className="block text-[12px] text-ink-soft">{t.subscribers.replace("{n}", compact(tr.subscribersOf(ch.id), locale))}</span>
          </span>
          {tr.signedIn && (
            <button type="button" onClick={() => tr.toggleSubscribe(ch.id)} className={`h-10 shrink-0 rounded-full px-5 text-[13.5px] font-bold ${subbed ? "bg-(--mu-d) text-ink-soft" : `${GRAD} text-white shadow-[0_10px_20px_-10px_color-mix(in_srgb,var(--mu-a)_90%,transparent)]`}`}>
              {subbed ? t.subscribed : t.subscribe}
            </button>
          )}
        </div>
      )}

      <div className="pastel-cycle mt-5 flex justify-between gap-1">
        <Action icon={<HeartI size={21} filled={liked} />} label={compact(tr.likesOf(v.id), locale)} on={liked} onClick={() => tr.toggleLike(v.id)} disabled={!tr.signedIn} />
        <Action icon={<BookmarkI size={20} filled={saved} />} label={t.save} on={saved} onClick={() => tr.toggleSave(v.id)} disabled={!tr.signedIn} />
        <Action icon={<DownloadI size={21} />} label={t.download} onClick={download} />
        <Action icon={<ShareI size={20} />} label={t.share} onClick={share} />
        <Action icon={<PlaylistAddI size={21} />} label={t.addToPlan} onClick={() => (tr.signedIn ? setSheet(true) : flash(t.signInToPlan))} />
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
                  <Link key={tag} href={`/korea-life/travel/browse?q=${encodeURIComponent(tag)}`} className="rounded-full bg-white px-3.5 py-1.5 text-[13px] font-semibold shadow-[0_6px_14px_-10px_color-mix(in_srgb,var(--mu-t)_50%,transparent)] ring-1 ring-(--mu-d)" dir="auto">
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
              {v.chapters.map((c, i) => {
                const end = v.chapters[i + 1]?.t ?? v.duration_seconds ?? c.t;
                const on = i === chapterAt && time > 0;
                return (
                  <li key={i}>
                    <button type="button" onClick={() => seek.current?.(c.t)} className={`flex w-full items-center gap-3 rounded-[18px] p-2.5 text-start ${on ? "bg-(--mu-e)" : ""}`}>
                      <span className={`grid size-10 shrink-0 place-items-center rounded-full ${on ? "bg-(--mu-a) text-white" : "bg-white shadow-[0_6px_14px_-8px_color-mix(in_srgb,var(--mu-t)_50%,transparent)]"}`}>
                        <PlayGlyph size={15} className="translate-x-[1px]" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-bold" dir="auto">
                          {c.title}
                        </span>
                        <span dir="ltr" className="block text-[12.5px] text-ink-soft tabular-nums rtl:text-end">
                          {formatTime(c.t)} – {formatTime(end)}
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

        {tab === "map" &&
          (v.lat !== null && v.lng !== null ? (
            <div className={`overflow-hidden ${CARD}`}>
              <iframe
                title={v.place_name ?? t.tabs.map}
                className="h-[240px] w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer"
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${v.lng - 0.03}%2C${v.lat - 0.018}%2C${v.lng + 0.03}%2C${v.lat + 0.018}&layer=mapnik&marker=${v.lat}%2C${v.lng}`}
              />
              <div className="flex items-center justify-between gap-3 p-3">
                <span className="flex min-w-0 items-center gap-1.5 text-[14px] font-bold" dir="auto">
                  <span className="text-(--mu-a)">
                    <PinI size={18} />
                  </span>
                  <span className="truncate">{v.place_name || (d ? dName(d, locale) : "")}</span>
                </span>
                <a href={`https://www.openstreetmap.org/?mlat=${v.lat}&mlon=${v.lng}#map=14/${v.lat}/${v.lng}`} target="_blank" rel="noreferrer" className="flex shrink-0 items-center gap-1 rounded-full bg-(--mu-d) px-3 py-1.5 text-[12.5px] font-semibold">
                  <MapI size={15} />
                  {t.openMap}
                </a>
              </div>
            </div>
          ) : (
            <p className="py-6 text-center text-sm text-ink-soft">{t.noMap}</p>
          ))}

        {tab === "comments" && (
          <div className="flex flex-col gap-3">
            {tr.signedIn ? (
              <form
                className="flex gap-2"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const body = draft.trim();
                  if (!body) return;
                  const res = await addTravelComment(v.id, body);
                  if (!res) return flash(t.unavailable);
                  setComments((c) => [{ id: res.id, body, created_at: res.created_at, author: myName || "—", mine: true }, ...c]);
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
                {comments.map((c) => (
                  <li key={c.id} className={`p-3.5 ${CARD}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2">
                        <span className={`grid size-8 place-items-center rounded-full text-[13px] font-bold text-white ${GRAD}`}>{(c.author || "?").slice(0, 1)}</span>
                        <span className="text-[13.5px] font-bold" dir="auto">
                          {c.author}
                        </span>
                      </span>
                      <span className="flex items-center gap-1 text-[11.5px] text-ink-faint">
                        {new Date(c.created_at).toLocaleDateString(locale === "fa" ? "fa-IR" : "en-US")}
                        {(c.mine || tr.isAdmin) && (
                          <button type="button" aria-label={t.deleteComment} onClick={async () => (await deleteTravelComment(c.id)) && setComments((all) => all.filter((x) => x.id !== c.id))} className="grid size-7 place-items-center rounded-full hover:text-danger">
                            <TrashI size={15} />
                          </button>
                        )}
                      </span>
                    </div>
                    <p className="mt-2 text-[14px] leading-6 whitespace-pre-line text-ink-soft" dir="auto">
                      {c.body}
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
          <SectionTitle title={t.related} />
          <Row>
            {related.map((x) => (
              <VideoCard key={x.id} v={x} width={148} />
            ))}
          </Row>
        </section>
      )}

      <PlanSheet videoId={v.id} open={sheet} onClose={() => setSheet(false)} flash={flash} />
      {toast}
    </PodScreen>
  );
}

/* ---------- destinations ---------- */

export function TravelDestinations() {
  const { m } = useI18n();
  const t = m.travel;
  const tr = useTravel();
  const [region, setRegion] = useState<"popular" | (typeof TRAVEL_REGIONS)[number]>("popular");
  const present = TRAVEL_REGIONS.filter((r) => tr.destinations.some((d) => d.region === r));
  const list = region === "popular" ? [...tr.destinations].sort((a, b) => Number(b.is_popular) - Number(a.is_popular)) : tr.destinations.filter((d) => d.region === region);
  return (
    <PodScreen>
      <header className="mb-4 flex items-center gap-3">
        <BackButton href="/korea-life/travel" label={t.backToTravel} />
        <h1 className="flex-1 font-display text-[24px] font-extrabold">{t.destinations}</h1>
      </header>
      <nav className="pastel-cycle -mx-4 mb-5 flex gap-2 overflow-x-auto overscroll-x-contain px-4 pb-1 [scrollbar-width:none]">
        {(["popular", ...present] as const).map((r) => (
          <button key={r} type="button" onClick={() => setRegion(r)} className={`h-11 shrink-0 rounded-full px-5 text-[14px] font-semibold ${region === r ? `${GRAD} text-white shadow-[0_10px_20px_-10px_color-mix(in_srgb,var(--mu-a)_90%,transparent)]` : "bg-(--mu-d) text-ink-soft"}`}>
            {t.regions[r]}
          </button>
        ))}
      </nav>
      {list.length ? (
        <div className="pastel-cycle grid grid-cols-2 gap-3">
          {list.map((d) => (
            <DestinationCard key={d.id} d={d} />
          ))}
        </div>
      ) : (
        <p className="py-10 text-center text-sm text-ink-soft">{t.empty}</p>
      )}
    </PodScreen>
  );
}

export function TravelDestinationView({ id }: { id: string }) {
  const { m, locale } = useI18n();
  const t = m.travel;
  const tr = useTravel();
  const d = tr.destById.get(id);
  if (!d) return <PodScreen>{<p className={`mt-10 p-8 text-center text-sm text-ink-soft ${CARD}`}>{t.empty}</p>}</PodScreen>;
  const videos = tr.videos.filter((v) => v.destination_id === id);
  const guides = tr.guides.filter((g) => g.destination_id === id);
  const trips = tr.trips.filter((x) => x.destination_id === id);
  const fav = tr.favorites.includes(id);
  return (
    <PodScreen bleed>
      <div className="relative h-[230px] overflow-hidden rounded-b-[34px] bg-[linear-gradient(140deg,var(--mu-a),var(--mu-a))]">
        <CoverMedia image={d.image_url} video={null} sizes="430px" />
        <span className="absolute inset-0 bg-[linear-gradient(180deg,color-mix(in_srgb,var(--mu-deep)_30%,transparent),transparent_40%,color-mix(in_srgb,var(--mu-deep)_75%,transparent))]" />
        <div className="absolute inset-x-4 top-4 flex justify-between">
          <BackButton href="/korea-life/travel/destinations" label={t.destinations} glass />
          {tr.signedIn && (
            <button type="button" onClick={() => tr.toggleFavorite(id)} aria-pressed={fav} className={`grid size-10 place-items-center rounded-full backdrop-blur-md ${fav ? "bg-white text-(--mu-a)" : "bg-black/25 text-white"}`}>
              <HeartI size={20} filled={fav} />
            </button>
          )}
        </div>
        <div className="absolute inset-x-5 bottom-4 text-white">
          <h1 className="font-display text-[28px] font-extrabold" dir="auto">
            {flagOf(d.country_code)} {dName(d, locale)}
          </h1>
          <p className="text-[13px] text-white/85">
            {t.regions[d.region]} · {t.videos.replace("{n}", formatNumber(videos.length, locale))}
          </p>
        </div>
      </div>
      <div className="px-4 pt-4">
        {T(d.description ?? "", d.description_en, locale) && (
          <p className="mb-5 text-[14px] leading-7 text-ink-soft" dir="auto">
            {T(d.description ?? "", d.description_en, locale)}
          </p>
        )}
        {videos.length > 0 && (
          <section className="mb-6">
            <SectionTitle title={m.travel.destVideos} />
            <ul className="pastel-cycle flex flex-col gap-2.5">
              {videos.map((v) => (
                <VideoRow key={v.id} v={v} />
              ))}
            </ul>
          </section>
        )}
        {trips.length > 0 && (
          <section className="mb-6">
            <SectionTitle title={t.suggestedTrips} />
            <Row>
              {trips.map((x) => (
                <TripCard key={x.id} trip={x} />
              ))}
            </Row>
          </section>
        )}
        {guides.length > 0 && (
          <section>
            <SectionTitle title={t.guides} />
            <ul className="pastel-cycle flex flex-col gap-2.5">
              {guides.map((g) => (
                <GuideRow key={g.id} g={g} />
              ))}
            </ul>
          </section>
        )}
      </div>
    </PodScreen>
  );
}

/* ---------- guides hub ---------- */

function TripCard({ trip }: { trip: TravelTrip }) {
  const { locale } = useI18n();
  return (
    <Link href={`/korea-life/travel/trip/${trip.id}`} className={`w-[148px] shrink-0 snap-start overflow-hidden ${CARD}`}>
      <span className="relative block aspect-[4/3] bg-[linear-gradient(140deg,var(--mu-c),var(--mu-d))]">
        <CoverMedia image={trip.cover_url} video={null} sizes="150px" still />
      </span>
      <span className="block px-2.5 pt-2 pb-2.5">
        <span className="block truncate text-[14px] font-bold" dir="auto">
          {T(trip.title, trip.title_en, locale)}
        </span>
        <span className="block truncate text-[11.5px] text-ink-soft" dir="auto">
          {T(trip.subtitle ?? "", trip.subtitle_en, locale)}
        </span>
      </span>
    </Link>
  );
}

function GuideRow({ g }: { g: TravelGuide }) {
  const { m, locale } = useI18n();
  return (
    <li>
      <Link href={`/korea-life/travel/guide/${g.id}`} className={`flex items-center gap-3 p-2 pe-3 ${CARD}`}>
        <span className="relative grid size-[64px] shrink-0 place-items-center overflow-hidden rounded-[16px] bg-(--mu-d) text-(--mu-a)">
          {g.cover_url ? <CoverMedia image={g.cover_url} video={null} sizes="64px" still /> : KIND_ICON[g.kind]}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14.5px] font-bold" dir="auto">
            {T(g.title, g.title_en, locale)}
          </span>
          <span className="text-[12px] text-ink-soft">{m.travel.guideKinds[g.kind]}</span>
        </span>
      </Link>
    </li>
  );
}

export function TravelGuides({ kind }: { kind: GuideKind | null }) {
  const { m } = useI18n();
  const t = m.travel;
  const tr = useTravel();
  const router = useRouter();
  const guides = kind ? tr.guides.filter((g) => g.kind === kind) : tr.guides;
  const img = tr.trips[0]?.cover_url ?? tr.guides[0]?.cover_url ?? null;
  return (
    <PodScreen>
      <div className="mb-4 flex items-center">
        <BackButton href="/korea-life/travel" label={t.backToTravel} />
      </div>
      <div className="relative mb-5 h-[150px] overflow-hidden rounded-[28px] bg-[linear-gradient(120deg,var(--mu-t),var(--mu-a))] text-white shadow-[0_18px_36px_-18px_color-mix(in_srgb,var(--mu-t)_80%,transparent)]">
        <span className="absolute inset-y-0 end-0 w-1/2">
          <CoverMedia image={img} video={null} sizes="200px" still />
        </span>
        <span className="absolute inset-0 bg-[linear-gradient(90deg,var(--mu-deep)_40%,transparent)] rtl:bg-[linear-gradient(270deg,var(--mu-deep)_40%,transparent)]" />
        <span className="relative flex h-full flex-col justify-center gap-1.5 ps-5">
          <h1 className="font-display text-[26px] font-extrabold">{t.guidesTitle}</h1>
          <span className="max-w-[60%] text-[13px] leading-5 text-white/85">{t.guidesBody}</span>
        </span>
      </div>

      <div className="pastel-cycle -mx-4 mb-6 flex gap-2.5 overflow-x-auto overscroll-x-contain px-4 pb-2 [scrollbar-width:none]">
        {GUIDE_KINDS.map((k) => {
          const on = kind === k;
          return (
            <button
              key={k}
              type="button"
              onClick={() => router.replace(on ? "/korea-life/travel/guides" : `/korea-life/travel/guides?kind=${k}`, { scroll: false })}
              className={`flex h-[86px] w-[78px] shrink-0 flex-col items-center justify-center gap-1.5 rounded-[20px] text-[11.5px] font-semibold transition ${on ? `${GRAD} text-white` : "bg-white text-ink shadow-[0_8px_20px_-14px_color-mix(in_srgb,var(--mu-t)_45%,transparent)] ring-1 ring-(--mu-d)"}`}
            >
              <span className={on ? "text-white" : "text-(--mu-a)"}>{KIND_ICON[k]}</span>
              {t.guideKinds[k]}
            </button>
          );
        })}
      </div>

      {(kind || guides.length > 0) && (
        <section className="mb-6">
          <SectionTitle title={kind ? t.guideKinds[kind] : t.guides} />
          {guides.length ? (
            <ul className="pastel-cycle flex flex-col gap-2.5">
              {guides.map((g) => (
                <GuideRow key={g.id} g={g} />
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-ink-soft">{t.noGuides}</p>
          )}
        </section>
      )}

      {tr.trips.length > 0 && (
        <section className="mb-6">
          <SectionTitle title={t.suggestedTrips} />
          <Row>
            {tr.trips.map((x) => (
              <TripCard key={x.id} trip={x} />
            ))}
          </Row>
        </section>
      )}

      <PlanCta />
    </PodScreen>
  );
}

export function TravelGuideView({ id }: { id: string }) {
  const { m, locale } = useI18n();
  const t = m.travel;
  const tr = useTravel();
  const g = tr.guides.find((x) => x.id === id);
  if (!g) return <PodScreen>{<p className={`mt-10 p-8 text-center text-sm text-ink-soft ${CARD}`}>{t.noGuides}</p>}</PodScreen>;
  const d = g.destination_id ? tr.destById.get(g.destination_id) : undefined;
  return (
    <PodScreen>
      <div className="mb-4 flex items-center">
        <BackButton href="/korea-life/travel/guides" label={t.guidesTitle} />
      </div>
      {g.cover_url && (
        <div className="relative mb-4 aspect-[16/9] overflow-hidden rounded-[26px]">
          <CoverMedia image={g.cover_url} video={null} sizes="420px" />
        </div>
      )}
      <span className="inline-flex items-center gap-1.5 rounded-full bg-(--mu-d) px-3 py-1 text-[12px] font-semibold text-(--mu-t)">{t.guideKinds[g.kind]}</span>
      <h1 className="mt-2 font-display text-[23px] leading-tight font-extrabold" dir="auto">
        {T(g.title, g.title_en, locale)}
      </h1>
      {d && (
        <Link href={`/korea-life/travel/destination/${d.id}`} className="mt-1 block text-[13.5px] font-semibold text-(--mu-a)" dir="auto">
          {flagOf(d.country_code)} {dName(d, locale)}
        </Link>
      )}
      <article className="mt-4 text-[15px] leading-8 whitespace-pre-line text-ink-soft" dir="auto">
        {T(g.body ?? "", g.body_en, locale)}
      </article>
    </PodScreen>
  );
}

export function TravelTripView({ id }: { id: string }) {
  const { m, locale } = useI18n();
  const t = m.travel;
  const tr = useTravel();
  const router = useRouter();
  const trip = tr.trips.find((x) => x.id === id);
  if (!trip) return <PodScreen>{<p className={`mt-10 p-8 text-center text-sm text-ink-soft ${CARD}`}>{t.empty}</p>}</PodScreen>;
  const videos = trip.video_ids.map((x) => tr.byId.get(x)).filter((v): v is TravelVideo => !!v);
  const body = T(trip.body ?? "", trip.body_en, locale);

  async function planIt() {
    if (!trip) return;
    // Each non-empty line of the suggested itinerary becomes a checklist item; "Day 2: …" / "روز ۲: …" sets its day.
    const items: PlanItem[] = body
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 60)
      .map((text) => {
        const digits = text.replace(/[۰-۹]/g, (c) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(c))).match(/^(?:day|روز)\s*(\d{1,2})\s*[:：-]?\s*(.*)$/i);
        return { id: crypto.randomUUID(), day: digits ? Number(digits[1]) : null, text: digits ? digits[2] || text : text, done: false };
      });
    const pid = await tr.createPlan({ title: T(trip.title, trip.title_en, locale), destination_id: trip.destination_id, start_date: null, end_date: null, items, video_ids: trip.video_ids, notes: null });
    if (pid) router.push(`/korea-life/travel/plan/${pid}`);
  }

  return (
    <PodScreen bleed>
      <div className="relative h-[220px] overflow-hidden rounded-b-[34px] bg-[linear-gradient(140deg,var(--mu-a),var(--mu-a))]">
        <CoverMedia image={trip.cover_url} video={null} sizes="430px" />
        <span className="absolute inset-0 bg-[linear-gradient(180deg,color-mix(in_srgb,var(--mu-deep)_30%,transparent),transparent_40%,color-mix(in_srgb,var(--mu-deep)_75%,transparent))]" />
        <div className="absolute inset-x-4 top-4">
          <BackButton href="/korea-life/travel/guides" label={t.guidesTitle} glass />
        </div>
        <div className="absolute inset-x-5 bottom-4 text-white">
          <h1 className="font-display text-[26px] font-extrabold" dir="auto">
            {T(trip.title, trip.title_en, locale)}
          </h1>
          <p className="text-[13px] text-white/85" dir="auto">
            {[trip.days ? t.days.replace("{n}", formatNumber(trip.days, locale)) : null, T(trip.subtitle ?? "", trip.subtitle_en, locale)].filter(Boolean).join(" · ")}
          </p>
        </div>
      </div>
      <div className="px-4 pt-4">
        {tr.signedIn && (
          <button type="button" onClick={planIt} className={`mb-5 flex h-13 w-full items-center justify-center gap-2 rounded-full font-bold text-white ${GRAD} shadow-[0_12px_24px_-12px_color-mix(in_srgb,var(--mu-a)_80%,transparent)]`}>
            <CalendarPlusI size={20} />
            {t.planTitle}
          </button>
        )}
        {body && (
          <article className={`mb-6 p-4 text-[14.5px] leading-8 whitespace-pre-line text-ink-soft ${CARD}`} dir="auto">
            {body}
          </article>
        )}
        {videos.length > 0 && (
          <ul className="pastel-cycle flex flex-col gap-2.5">
            {videos.map((v) => (
              <VideoRow key={v.id} v={v} />
            ))}
          </ul>
        )}
      </div>
    </PodScreen>
  );
}

/* ---------- my trip plans ---------- */

export function TravelPlans() {
  const { m, locale } = useI18n();
  const t = m.travel;
  const tr = useTravel();
  const router = useRouter();
  const [name, setName] = useState("");
  const [dest, setDest] = useState("");
  const saved = tr.saved.map((x) => tr.byId.get(x)).filter((v): v is TravelVideo => !!v);

  return (
    <PodScreen>
      <header className="mb-4 flex items-center gap-3">
        <BackButton href="/korea-life/travel" label={t.backToTravel} />
        <h1 className="flex-1 font-display text-[24px] font-extrabold">{t.myPlans}</h1>
      </header>
      {!tr.signedIn ? (
        <p className={`p-8 text-center text-sm text-ink-soft ${CARD}`}>{t.signInToPlan}</p>
      ) : (
        <>
          <form
            className={`mb-5 flex flex-col gap-2.5 p-3 ${CARD}`}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!name.trim()) return;
              const id = await tr.createPlan({ title: name, destination_id: dest || null, start_date: null, end_date: null, items: [], video_ids: [], notes: null });
              if (id) router.push(`/korea-life/travel/plan/${id}`);
            }}
          >
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder={t.planName} className="h-12 rounded-full bg-(--mu-e) px-5 text-[15px] outline-none focus:ring-2 focus:ring-(--mu-c)" dir="auto" />
            <div className="flex gap-2">
              <select value={dest} onChange={(e) => setDest(e.target.value)} className="h-12 min-w-0 flex-1 rounded-full bg-(--mu-e) px-4 text-[14px] outline-none">
                <option value="">{t.chooseDestination}</option>
                {tr.destinations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {flagOf(d.country_code)} {dName(d, locale)}
                  </option>
                ))}
              </select>
              <button type="submit" disabled={!name.trim()} className={`flex h-12 items-center gap-1.5 rounded-full px-5 font-bold text-white ${GRAD} disabled:opacity-50`}>
                <PlusI size={18} />
                {t.newPlan}
              </button>
            </div>
          </form>

          <ul className="pastel-cycle mb-7 flex flex-col gap-2.5">
            {tr.plans.map((p) => {
              const d = p.destination_id ? tr.destById.get(p.destination_id) : undefined;
              const done = p.items.filter((i) => i.done).length;
              return (
                <li key={p.id}>
                  <Link href={`/korea-life/travel/plan/${p.id}`} className={`flex items-center gap-3 p-2 pe-3 ${CARD}`}>
                    <span className="relative grid size-[64px] shrink-0 place-items-center overflow-hidden rounded-[16px] bg-[linear-gradient(140deg,var(--mu-a),var(--mu-a))] text-white">
                      {d?.image_url ? <CoverMedia image={d.image_url} video={null} sizes="64px" still /> : <CalendarI size={26} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-bold" dir="auto">
                        {p.title}
                      </span>
                      <span className="block truncate text-[12px] text-ink-soft" dir="auto">
                        {[d ? `${flagOf(d.country_code)} ${dName(d, locale)}` : null, p.items.length ? `${formatNumber(done, locale)}/${formatNumber(p.items.length, locale)} ✓` : null, p.start_date].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>

          {saved.length > 0 && (
            <section>
              <SectionTitle title={t.savedVideos} />
              <ul className="pastel-cycle flex flex-col gap-2.5">
                {saved.map((v) => (
                  <VideoRow key={v.id} v={v} />
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </PodScreen>
  );
}

export function TravelPlanView({ id }: { id: string }) {
  const { m, locale } = useI18n();
  const t = m.travel;
  const tr = useTravel();
  const router = useRouter();
  const plan = tr.plans.find((p) => p.id === id);
  const [form, setForm] = useState<PlanInput | null>(plan ? { ...plan } : null);
  const [text, setText] = useState("");
  const [day, setDay] = useState<string>("");
  const [flash, toast] = useFlash();
  if (!plan || !form) return <PodScreen>{<p className={`mt-10 p-8 text-center text-sm text-ink-soft ${CARD}`}>{tr.signedIn ? t.empty : t.signInToPlan}</p>}</PodScreen>;

  const set = <K extends keyof PlanInput>(k: K, v: PlanInput[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));
  const days = [...new Set(form.items.map((i) => i.day))].sort((a, b) => (a ?? 999) - (b ?? 999));
  const videos = form.video_ids.map((x) => tr.byId.get(x)).filter((v): v is TravelVideo => !!v);
  const field = "h-12 w-full rounded-full bg-(--mu-e) px-4 text-[14px] outline-none focus:ring-2 focus:ring-(--mu-c)";

  return (
    <PodScreen>
      <header className="mb-4 flex items-center gap-3">
        <BackButton href="/korea-life/travel/plans" label={t.myPlans} />
        <input value={form.title} onChange={(e) => set("title", e.target.value)} maxLength={80} className="min-w-0 flex-1 bg-transparent font-display text-[22px] font-extrabold outline-none" dir="auto" aria-label={t.planName} />
      </header>

      <div className={`mb-5 flex flex-col gap-2.5 p-3 ${CARD}`}>
        <select value={form.destination_id ?? ""} onChange={(e) => set("destination_id", e.target.value || null)} className={field}>
          <option value="">{t.chooseDestination}</option>
          {tr.destinations.map((d) => (
            <option key={d.id} value={d.id}>
              {flagOf(d.country_code)} {dName(d, locale)}
            </option>
          ))}
        </select>
        <div className="pastel-cycle grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1 text-[12px] text-ink-soft">
            {t.startDate}
            <input type="date" value={form.start_date ?? ""} onChange={(e) => set("start_date", e.target.value || null)} className={field} dir="ltr" />
          </label>
          <label className="flex flex-col gap-1 text-[12px] text-ink-soft">
            {t.endDate}
            <input type="date" value={form.end_date ?? ""} onChange={(e) => set("end_date", e.target.value || null)} className={field} dir="ltr" />
          </label>
        </div>
      </div>

      <form
        className="mb-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          set("items", [...form.items, { id: crypto.randomUUID(), day: day ? Number(day) : null, text: text.trim().slice(0, 300), done: false }]);
          setText("");
        }}
      >
        <select value={day} onChange={(e) => setDay(e.target.value)} className="h-12 w-[96px] shrink-0 rounded-full bg-white px-3 text-[13px] ring-1 ring-(--mu-d) outline-none" aria-label="day">
          <option value="">{t.anyDay}</option>
          {Array.from({ length: 30 }, (_, i) => (
            <option key={i + 1} value={i + 1}>
              {t.day.replace("{n}", formatNumber(i + 1, locale))}
            </option>
          ))}
        </select>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t.addItem} className="h-12 min-w-0 flex-1 rounded-full bg-white px-4 text-[14.5px] ring-1 ring-(--mu-d) outline-none focus:ring-2 focus:ring-(--mu-c)" dir="auto" />
        <button type="submit" disabled={!text.trim()} aria-label={t.addItem} className={`grid size-12 shrink-0 place-items-center rounded-full text-white ${GRAD} disabled:opacity-50`}>
          <PlusI size={20} />
        </button>
      </form>

      <div className="mb-6 flex flex-col gap-4">
        {days.map((dd) => (
          <section key={String(dd)}>
            <h3 className="mb-2 flex items-center gap-2 text-[14px] font-bold text-(--mu-t)">
              <CalendarI size={17} />
              {dd ? t.day.replace("{n}", formatNumber(dd, locale)) : t.anyDay}
            </h3>
            <ul className={`p-1.5 ${CARD}`}>
              {form.items
                .filter((i) => i.day === dd)
                .map((i) => (
                  <li key={i.id} className="flex items-center gap-2 rounded-2xl p-2">
                    <button type="button" onClick={() => set("items", form.items.map((x) => (x.id === i.id ? { ...x, done: !x.done } : x)))} aria-pressed={i.done} className={i.done ? "text-(--mu-a)" : "text-ink-faint"}>
                      <CheckBoxI size={24} on={i.done} />
                    </button>
                    <span className={`min-w-0 flex-1 text-[14.5px] ${i.done ? "text-ink-faint line-through" : ""}`} dir="auto">
                      {i.text}
                    </span>
                    <button type="button" onClick={() => set("items", form.items.filter((x) => x.id !== i.id))} aria-label="remove" className="grid size-8 place-items-center rounded-full text-ink-faint hover:text-danger">
                      <TrashI size={16} />
                    </button>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>

      {videos.length > 0 && (
        <section className="mb-6">
          <SectionTitle title={t.planVideos} />
          <ul className="pastel-cycle flex flex-col gap-2.5">
            {videos.map((v) => (
              <VideoRow
                key={v.id}
                v={v}
                trailing={
                  <button type="button" onClick={() => set("video_ids", form.video_ids.filter((x) => x !== v.id))} aria-label="remove" className="grid size-8 shrink-0 place-items-center rounded-full text-ink-faint hover:text-danger">
                    <TrashI size={16} />
                  </button>
                }
              />
            ))}
          </ul>
        </section>
      )}

      <label className="mb-5 flex flex-col gap-1.5 text-[13px] font-semibold">
        {t.notes}
        <textarea rows={4} value={form.notes ?? ""} onChange={(e) => set("notes", e.target.value)} className="rounded-[20px] bg-white p-4 text-[14px] leading-7 font-normal ring-1 ring-(--mu-d) outline-none focus:ring-2 focus:ring-(--mu-c)" dir="auto" />
      </label>

      <div className="flex gap-2.5">
        <button type="button" onClick={async () => (await tr.savePlan(id, form)) && flash(t.planSaved)} className={`h-13 flex-1 rounded-full font-bold text-white ${GRAD} shadow-[0_12px_24px_-12px_color-mix(in_srgb,var(--mu-a)_80%,transparent)]`}>
          {t.savePlan}
        </button>
        <button
          type="button"
          onClick={async () => {
            if (!confirm(`${t.deletePlan}: ${plan.title}?`)) return;
            if (await tr.removePlan(id)) router.push("/korea-life/travel/plans");
          }}
          aria-label={t.deletePlan}
          className="grid size-13 place-items-center rounded-full bg-white text-ink-soft ring-1 ring-(--mu-d) hover:text-danger"
        >
          <TrashI size={20} />
        </button>
      </div>
      {toast}
    </PodScreen>
  );
}

/* ---------- browse (category / tag) ---------- */

export function TravelBrowse({ cat, q }: { cat: TravelVideo["category"] | null; q: string | null }) {
  const { m, locale } = useI18n();
  const t = m.travel;
  const tr = useTravel();
  const needle = q?.toLowerCase() ?? null;
  const list = tr.videos.filter((v) => (!cat || v.category === cat) && (!needle || [v.title, v.title_en, v.place_name, ...v.tags].some((x) => x?.toLowerCase().includes(needle))));
  return (
    <PodScreen>
      <header className="mb-5 flex items-center gap-3">
        <BackButton href="/korea-life/travel" label={t.backToTravel} />
        <div className="min-w-0">
          <h1 className="truncate font-display text-[22px] font-extrabold" dir="auto">
            {cat ? t.chips[cat] : q ? `#${q}` : t.trending}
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

export type { TravelPlan };
