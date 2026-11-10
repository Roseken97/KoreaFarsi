"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CoverMedia } from "@/components/media/CoverMedia";
import { useMusic } from "@/components/music/MusicProvider";
import { NextGlyph, PauseGlyph, PlayGlyph, PrevGlyph } from "@/components/music/icons";
import { formatPrice } from "@/lib/bookstore/format";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { formatTime } from "@/lib/music/lyrics";
import type { PodcastEpisode, PodcastShow, ProductOffer } from "@/lib/podcast/types";
import { BackI, CartI, CheckI, ChevronI, CrownI, MoreI, PlusI, VideoI } from "./icons";
import { usePodcast } from "./PodcastProvider";

/* ---------- helpers ---------- */

export const GRAD = "bg-[linear-gradient(160deg,var(--mu-b),var(--mu-a))]";
export const CARD = "rounded-[22px] bg-white shadow-[0_12px_32px_-20px_color-mix(in_srgb,var(--mu-t)_45%,transparent)] ring-1 ring-(--mu-d)";

export function compact(n: number, locale: Locale) {
  if (n < 1000) return formatNumber(n, locale);
  return n >= 1_000_000 ? `${formatNumber(Math.round(n / 100_000) / 10, locale)}M` : `${formatNumber(Math.round(n / 100) / 10, locale)}K`;
}

export function totalTime(seconds: number, locale: Locale, t: { hours: string; mins: string }) {
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  return h ? t.hours.replace("{h}", formatNumber(h, locale)).replace("{m}", formatNumber(m, locale)) : t.mins.replace("{m}", formatNumber(m, locale));
}

export const showTitle = (s: PodcastShow, locale: Locale) => (locale === "en" ? s.title_en || s.title : s.title);
export const showDescription = (s: PodcastShow, locale: Locale) => (locale === "en" ? s.description_en || s.description : s.description);
export const epTitle = (e: PodcastEpisode, locale: Locale) => (locale === "en" ? e.title_en || e.title : e.title);
export const epDescription = (e: PodcastEpisode, locale: Locale) => (locale === "en" ? e.description_en || e.description : e.description);
export const twoDigits = (n: number, locale: Locale) => formatNumber(n, locale).padStart(2, locale === "fa" ? "۰" : "0");

/** Soft lavender page that reaches the edges of the app shell (references: light podcast UI). */
export function PodScreen({ children, bleed = false }: { children: ReactNode; bleed?: boolean }) {
  return <div className={`-mx-4 -mt-6 min-h-dvh overflow-x-clip bg-[radial-gradient(120%_50%_at_50%_0%,var(--mu-e)_0%,#faf7ff_55%,#ffffff_100%)] pb-44 text-ink ${bleed ? "" : "px-4 pt-5"}`}>{children}</div>;
}

export function RoundButton({ onClick, href, label, children, className = "" }: { onClick?: () => void; href?: string; label: string; children: ReactNode; className?: string }) {
  const cls = `grid size-11 shrink-0 place-items-center rounded-full bg-white text-ink shadow-[0_8px_20px_-12px_color-mix(in_srgb,var(--mu-t)_50%,transparent)] ring-1 ring-(--mu-d) transition active:scale-95 ${className}`;
  return href ? (
    <Link href={href} aria-label={label} className={cls}>
      {children}
    </Link>
  ) : (
    <button type="button" onClick={onClick} aria-label={label} className={cls}>
      {children}
    </button>
  );
}

export function BackButton({ href, label, glass = false }: { href: string; label: string; glass?: boolean }) {
  return (
    <Link href={href} aria-label={label} className={`grid size-10 shrink-0 place-items-center rounded-full transition active:scale-95 ${glass ? "bg-black/25 text-white backdrop-blur-md" : "bg-white text-ink shadow-[0_8px_20px_-12px_color-mix(in_srgb,var(--mu-t)_50%,transparent)]"}`}>
      <BackI size={20} />
    </Link>
  );
}

export function SectionTitle({ icon, title, href, seeAll }: { icon?: ReactNode; title: string; href?: string; seeAll?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="flex items-center gap-2 font-display text-[19px] font-bold text-ink">
        {icon && <span className="text-(--mu-a)">{icon}</span>}
        {title}
      </h2>
      {href && seeAll && (
        <Link href={href} className="flex items-center gap-0.5 text-[13px] font-medium text-ink-soft">
          {seeAll}
          <ChevronI size={15} />
        </Link>
      )}
    </div>
  );
}

/* ---------- access / premium ---------- */

export function AccessLabel({ ep }: { ep: PodcastEpisode }) {
  const { m } = useI18n();
  const t = m.podcast;
  if (!ep.is_premium) return <span className="text-[#1f9a72]">{t.free}</span>;
  if (!ep.locked) return <span className="text-(--mu-t)">{t.purchased}</span>;
  return (
    <span className="inline-flex items-center gap-1 text-[#c27a00]">
      <CrownI size={11} />
      {t.premium}
    </span>
  );
}

/** Dark-violet card: "Premium Podcast · price · Buy now" (reference: show page). */
export function PremiumCard({ offer, title, body }: { offer: ProductOffer | null; title: string; body: string }) {
  const { m, locale } = useI18n();
  const t = m.podcast;
  return (
    <div className="relative overflow-hidden rounded-[26px] bg-[linear-gradient(135deg,var(--mu-deep)_0%,color-mix(in_srgb,var(--mu-deep)_80%,black)_55%,var(--mu-deep)_100%)] p-4 text-white shadow-[0_18px_40px_-20px_color-mix(in_srgb,var(--mu-deep)_90%,transparent)]">
      <span className="pointer-events-none absolute -top-10 -end-10 size-40 rounded-full bg-(--mu-a)/25 blur-3xl" aria-hidden="true" />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-display text-[18px] font-bold">
            <span className="text-[#ffc94d]">
              <CrownI size={22} />
            </span>
            {title}
          </p>
          <p className="mt-1 text-[12.5px] leading-5 text-white/75">{body}</p>
        </div>
        {offer && (
          <span className="shrink-0 rounded-full bg-white/12 px-3.5 py-2 text-[15px] font-bold ring-1 ring-white/15">
            {formatPrice(offer.price, locale, m)}
            {offer.compare_at && <span className="ms-1.5 text-[11px] font-medium text-white/45 line-through">{formatNumber(offer.compare_at, locale)}</span>}
          </span>
        )}
      </div>
      {offer?.available ? (
        <Link href={`/shop/checkout/${offer.slug}`} className={`relative mt-3.5 flex h-13 items-center justify-center gap-2 rounded-full ${GRAD} text-[16px] font-bold shadow-[0_12px_26px_-10px_color-mix(in_srgb,var(--mu-a)_80%,transparent)] active:scale-[0.98]`}>
          <CartI size={20} />
          {t.buyNow}
        </Link>
      ) : (
        <span className="relative mt-3.5 flex h-13 items-center justify-center rounded-full bg-white/10 text-[14px] font-semibold text-white/70">{t.notForSale}</span>
      )}
    </div>
  );
}

/* ---------- category chips ---------- */

export function CategoryChips({ items, active, onChange }: { items: { key: string; label: string; icon: ReactNode }[]; active: string; onChange: (k: string) => void }) {
  return (
    <div className="pastel-cycle -mx-4 flex gap-2.5 overflow-x-auto overscroll-x-contain px-4 pb-2 [scrollbar-width:none]">
      {items.map((c) => {
        const on = c.key === active;
        return (
          <button
            key={c.key}
            type="button"
            onClick={() => onChange(c.key)}
            aria-pressed={on}
            className={`flex h-[78px] w-[74px] shrink-0 flex-col items-center justify-center gap-1.5 rounded-[20px] text-[12px] font-semibold transition active:scale-95 ${
              on ? `${GRAD} text-white shadow-[0_12px_24px_-12px_color-mix(in_srgb,var(--mu-a)_90%,transparent)]` : "bg-white text-ink shadow-[0_8px_20px_-14px_color-mix(in_srgb,var(--mu-t)_45%,transparent)] ring-1 ring-(--mu-d)"
            }`}
          >
            <span className={on ? "text-white" : "text-(--mu-a)"}>{c.icon}</span>
            {c.label}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- featured carousel ---------- */

/** Centre card full-size, neighbours peeking smaller behind it, dots below (reference: Featured Podcasts). */
export function FeaturedCarousel({ shows, onPlay }: { shows: PodcastShow[]; onPlay: (s: PodcastShow) => void }) {
  const { m, locale } = useI18n();
  const [active, setActive] = useState(0);
  const startX = useRef<number | null>(null);
  const router = useRouter();
  const at = Math.min(active, Math.max(0, shows.length - 1));
  const move = (d: number) => setActive((a) => Math.max(0, Math.min(shows.length - 1, a + d)));

  return (
    <div>
      <div
        dir="ltr"
        className="relative -mx-4 h-[196px] touch-pan-y overflow-hidden select-none"
        onPointerDown={(e) => (startX.current = e.clientX)}
        onPointerUp={(e) => {
          if (startX.current === null) return;
          const dx = e.clientX - startX.current;
          startX.current = null;
          if (dx < -40) move(1);
          else if (dx > 40) move(-1);
        }}
      >
        {shows.map((s, i) => {
          const off = i - at;
          const abs = Math.abs(off);
          if (abs > 1) return null;
          return (
            <div
              key={s.id}
              role="button"
              tabIndex={0}
              onClick={() => (off === 0 ? router.push(`/korea-life/podcast/show/${s.id}`) : setActive(i))}
              onKeyDown={(e) => e.key === "Enter" && router.push(`/korea-life/podcast/show/${s.id}`)}
              className="absolute top-1/2 left-1/2 w-[72%] cursor-pointer overflow-hidden rounded-[26px] shadow-[0_18px_38px_-18px_color-mix(in_srgb,var(--mu-deep)_75%,transparent)] transition-all duration-500 ease-[cubic-bezier(.2,.8,.2,1)]"
              style={{ height: abs ? 150 : 186, transform: `translate(calc(-50% + ${off * 62}%), -50%)`, zIndex: 10 - abs, opacity: abs ? 0.9 : 1 }}
            >
              <span className="absolute inset-0 bg-[linear-gradient(140deg,var(--mu-a),var(--mu-t))]">
                <CoverMedia image={s.banner_url || s.cover_url} video={off === 0 ? s.cover_video_url : null} sizes="300px" still={off !== 0} />
              </span>
              <span className="absolute inset-0 bg-[linear-gradient(180deg,transparent_35%,color-mix(in_srgb,var(--mu-deep)_85%,transparent)_100%)]" />
              {s.is_premium && (
                <span className="absolute top-3 right-3 text-[#ffc94d] drop-shadow">
                  <CrownI size={24} />
                </span>
              )}
              {off === 0 && (
                <span className="absolute inset-x-4 bottom-3.5 flex items-end justify-between gap-3 text-white" dir={locale === "fa" ? "rtl" : "ltr"}>
                  <span className="min-w-0">
                    <span className="block truncate font-display text-[18px] font-bold">{showTitle(s, locale)}</span>
                    <span className="block truncate text-[12.5px] text-white/80">{s.category ? m.podcast.categories[s.category] : s.host}</span>
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onPlay(s);
                    }}
                    aria-label={m.podcast.play}
                    className="grid size-11 shrink-0 place-items-center rounded-full bg-white/15 ring-2 ring-white backdrop-blur-md"
                  >
                    <PlayGlyph size={18} className="translate-x-[1px]" />
                  </button>
                </span>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex justify-center gap-1.5" dir="ltr">
        {shows.map((s, i) => (
          <button key={s.id} type="button" aria-label={String(i + 1)} onClick={() => setActive(i)} className={`h-1.5 rounded-full transition-all ${i === at ? "w-5 bg-(--mu-a)" : "w-1.5 bg-(--mu-c)"}`} />
        ))}
      </div>
    </div>
  );
}

/* ---------- tiles and rows ---------- */

export function ShowTile({ show, count }: { show: PodcastShow; count: number }) {
  const { m, locale } = useI18n();
  return (
    <Link href={`/korea-life/podcast/show/${show.id}`} className={`w-[136px] shrink-0 snap-start p-1.5 ${CARD}`}>
      <span className="relative block aspect-[1.15] overflow-hidden rounded-[17px] bg-[linear-gradient(140deg,var(--mu-c),var(--mu-t))]">
        <CoverMedia image={show.cover_url} video={show.cover_video_url} sizes="136px" still />
        <span className="absolute end-2 bottom-2 grid size-8 place-items-center rounded-full bg-black/30 text-white ring-2 ring-white/90 backdrop-blur-sm">
          <PlayGlyph size={13} className="translate-x-[1px]" />
        </span>
        {show.is_premium && (
          <span className="absolute start-2 top-2 text-[#ffc94d] drop-shadow">
            <CrownI size={16} />
          </span>
        )}
      </span>
      <span className="mt-2 block truncate px-1 text-[14px] font-bold" dir="auto">
        {showTitle(show, locale)}
      </span>
      <span className="block px-1 pb-1 text-[12px] text-ink-soft">{m.podcast.episodesCount.replace("{n}", formatNumber(count, locale))}</span>
    </Link>
  );
}

/** Episode row (reference: "01. Why Learn Korean? · 24:16 • Free" with more and play). */
export function EpisodeRow({ ep, queue, showNumber = true, onMore }: { ep: PodcastEpisode; queue: string[]; showNumber?: boolean; onMore?: () => void }) {
  const { locale } = useI18n();
  const p = usePodcast();
  const music = useMusic();
  const router = useRouter();
  const on = music.current?.id === ep.id;
  const href = `/korea-life/podcast/episode/${ep.id}`;
  return (
    <li className={`flex items-center gap-3 p-2 pe-2.5 ${CARD} ${on ? "ring-2 ring-(--mu-c)" : ""}`}>
      <Link href={href} className="flex min-w-0 flex-1 items-center gap-3">
        <span className="relative size-[66px] shrink-0 overflow-hidden rounded-[16px] bg-[linear-gradient(140deg,var(--mu-c),var(--mu-t))]">
          <CoverMedia image={ep.cover_url} video={ep.cover_video_url} sizes="66px" still />
          {ep.media_type === "video" && (
            <span className="absolute start-1 bottom-1 grid size-5 place-items-center rounded-md bg-black/45 text-white">
              <VideoI size={13} />
            </span>
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14.5px] font-bold" dir="auto">
            {showNumber && ep.number ? `${twoDigits(ep.number, locale)}. ` : ""}
            {epTitle(ep, locale)}
          </span>
          <span className="mt-1 flex items-center gap-1.5 text-[12.5px] text-ink-soft">
            <span className="tabular-nums" dir="ltr">
              {ep.duration_seconds ? formatTime(ep.duration_seconds) : "--:--"}
            </span>
            <span>•</span>
            <AccessLabel ep={ep} />
          </span>
        </span>
      </Link>
      <button type="button" onClick={onMore ?? (() => p.openSheet(ep.id))} aria-label="more" className="grid size-9 shrink-0 place-items-center rounded-full text-ink-soft">
        <MoreI size={20} />
      </button>
      <button
        type="button"
        onClick={() => {
          if (ep.locked || ep.media_type === "video") return router.push(href);
          if (on) music.toggle();
          else p.playEpisode(ep.id, queue);
        }}
        aria-label="play"
        className={`grid size-10 shrink-0 place-items-center rounded-full text-white ${ep.locked ? "bg-(--mu-c)" : "bg-[linear-gradient(150deg,var(--mu-a),var(--mu-a))]"} shadow-[0_8px_16px_-8px_color-mix(in_srgb,var(--mu-t)_80%,transparent)]`}
      >
        {ep.locked ? <CrownI size={15} /> : on && music.playing ? <PauseGlyph size={15} /> : <PlayGlyph size={15} className="translate-x-[1px]" />}
      </button>
    </li>
  );
}

/* ---------- mini player (reference: purple card) ---------- */

export function PodMiniBar() {
  const { m, locale } = useI18n();
  const music = useMusic();
  const p = usePodcast();
  const router = useRouter();
  const path = usePathname();
  const { current } = music;
  const ep = current ? p.byId.get(current.id) : undefined;
  const show = ep?.show_id ? p.showById.get(ep.show_id) : undefined;
  const hidden = !current || (ep && path === `/korea-life/podcast/episode/${ep.id}`);
  const frac = music.duration > 0 ? Math.min(1, music.time / music.duration) : 0;
  return (
    <AnimatePresence>
      {!hidden && current && (
        <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} className="fixed inset-x-0 bottom-[100px] z-[45] mx-auto w-full max-w-app px-3">
          <div className="overflow-hidden rounded-[26px] bg-[linear-gradient(135deg,var(--mu-t)_0%,color-mix(in_srgb,var(--mu-t)_60%,var(--mu-a))_55%,var(--mu-a)_100%)] p-3 text-white shadow-[0_20px_44px_-18px_color-mix(in_srgb,var(--mu-deep)_85%,transparent)]">
            <button type="button" onClick={() => ep && router.push(`/korea-life/podcast/episode/${ep.id}`)} className="flex w-full items-center gap-3 text-start">
              <span className="relative size-12 shrink-0 overflow-hidden rounded-[14px] bg-white/15">
                <CoverMedia image={current.cover_url} video={current.cover_video_url} sizes="48px" still />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14.5px] font-bold" dir="auto">
                  {show ? showTitle(show, locale) : current.artist}
                </span>
                <span className="block truncate text-[12.5px] text-white/75" dir="auto">
                  {current.title}
                </span>
              </span>
            </button>
            <div dir="ltr" className="mt-2.5">
              <div className="relative h-1 rounded-full bg-white/25">
                <span className="absolute inset-y-0 left-0 rounded-full bg-(--mu-a)" style={{ width: `${frac * 100}%` }} />
                <span className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--mu-a) shadow" style={{ left: `${frac * 100}%` }} />
                <input type="range" min={0} max={music.duration || 0} step={1} value={Math.min(music.time, music.duration || 0)} onChange={(e) => music.seek(Number(e.target.value))} aria-label="seek" className="absolute inset-0 -my-2 h-5 w-full cursor-pointer opacity-0" />
              </div>
              <div className="mt-1 flex justify-between text-[11px] text-white/70 tabular-nums">
                <span>{formatTime(music.time)}</span>
                <span>{formatTime(music.duration)}</span>
              </div>
              <div className="-mt-1 flex items-center justify-center gap-8">
                <button type="button" onClick={music.previous} aria-label="previous" className="grid size-9 place-items-center">
                  <PrevGlyph size={18} />
                </button>
                <button type="button" onClick={music.toggle} aria-label={music.playing ? m.podcast.pause : m.podcast.play} className="grid size-11 place-items-center rounded-full bg-white/18 ring-1 ring-white/25">
                  {music.loading ? <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : music.playing ? <PauseGlyph size={18} /> : <PlayGlyph size={18} className="translate-x-[1px]" />}
                </button>
                <button type="button" onClick={music.next} aria-label="next" className="grid size-9 place-items-center">
                  <NextGlyph size={18} />
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------- add to playlist sheet ---------- */

export function AddToPlaylistSheet() {
  const { m } = useI18n();
  const t = m.podcast;
  const p = usePodcast();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const id = p.sheetFor;
  return (
    <AnimatePresence>
      {id && (
        <motion.div className="fixed inset-0 z-[66] mx-auto flex max-w-app items-end bg-black/30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => p.openSheet(null)}>
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[75dvh] w-full overflow-y-auto rounded-t-[30px] bg-white px-5 pt-3 pb-8"
          >
            <span className="mx-auto mb-3 block h-1 w-10 rounded-full bg-line" />
            <h3 className="mb-3 font-display text-[17px] font-bold">{t.addToPlaylist}</h3>
            {!p.signedIn ? (
              <p className="text-sm text-ink-soft">{t.signIn}</p>
            ) : (
              <>
                <ul className="pastel-cycle flex flex-col gap-1">
                  {p.userPlaylists.map((pl) => {
                    const has = pl.episode_ids.includes(id);
                    return (
                      <li key={pl.id}>
                        <button type="button" onClick={() => p.togglePlaylistEpisode(pl.id, id)} className="flex w-full items-center gap-3 rounded-2xl p-2.5 text-start hover:bg-(--mu-e)">
                          <span className={`grid size-7 place-items-center rounded-full ${has ? `${GRAD} text-white` : "ring-2 ring-(--mu-c)"}`}>{has && <CheckI size={15} />}</span>
                          <span className="flex-1 truncate font-semibold" dir="auto">
                            {pl.title}
                          </span>
                          <span className="text-xs text-ink-faint">{pl.episode_ids.length}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <form
                  className="mt-3 flex gap-2"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!name.trim()) return;
                    setBusy(true);
                    const ok = await p.createPlaylist(name, id);
                    setBusy(false);
                    if (ok) setName("");
                  }}
                >
                  <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t.newPlaylist} maxLength={80} className="h-12 min-w-0 flex-1 rounded-full bg-(--mu-e) px-4 text-[15px] outline-none focus:ring-2 focus:ring-(--mu-c)" dir="auto" />
                  <button type="submit" disabled={busy || !name.trim()} className={`grid size-12 place-items-center rounded-full ${GRAD} text-white disabled:opacity-50`} aria-label={t.create}>
                    <PlusI size={20} />
                  </button>
                </form>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
