"use client";

import Link from "next/link";
import { useRef, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CoverMedia } from "@/components/media/CoverMedia";
import { useMusic } from "@/components/music/MusicProvider";
import { HeartGlyph, NextGlyph, PauseGlyph, PlayGlyph, ShareGlyph, Skip15Glyph } from "@/components/music/icons";
import { formatPrice } from "@/lib/bookstore/format";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import type { PodcastEpisode, PodcastLevel } from "@/lib/podcast/types";
import { usePodcast } from "./PodcastProvider";

/* ---------- shared bits ---------- */

/** Spotify-style night-violet page that reaches the edges of the app shell. */
export function PodcastScreen({ children }: { children: ReactNode }) {
  return (
    <div className="-mx-4 -mt-6 min-h-dvh bg-[radial-gradient(120%_60%_at_80%_0%,#8a7dc4_0%,transparent_60%),linear-gradient(180deg,#6f63a8_0%,#4a3f86_38%,#2c2563_75%,#221c4f_100%)] px-4 pt-5 pb-44 text-white">
      {children}
    </div>
  );
}

export function GlassBack({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} aria-label={label} className="grid size-11 shrink-0 place-items-center rounded-full border border-white/25 bg-white/12 text-white backdrop-blur-md transition active:scale-95">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="rtl:-scale-x-100" aria-hidden="true">
        <path d="M15 6l-6 6 6 6" />
      </svg>
    </Link>
  );
}

export function compact(n: number, locale: Locale) {
  if (n < 1000) return formatNumber(n, locale);
  const k = n >= 1_000_000 ? `${formatNumber(Math.round(n / 100_000) / 10, locale)}M` : `${formatNumber(Math.round(n / 100) / 10, locale)}K`;
  return k;
}

export function minutes(seconds: number | null, locale: Locale, tpl: string) {
  return tpl.replace("{n}", formatNumber(Math.max(1, Math.round((seconds ?? 0) / 60)), locale));
}

export const epTitle = (e: PodcastEpisode, locale: Locale) => (locale === "en" ? e.title_en || e.title : e.title);
export const epDescription = (e: PodcastEpisode, locale: Locale) => (locale === "en" ? e.description_en || e.description : e.description);

const CrownIcon = ({ size = 12 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" />
  </svg>
);

/** Small "Premium · price" / "Free" / "Purchased" tag. */
export function AccessTag({ ep, dark = false }: { ep: PodcastEpisode; dark?: boolean }) {
  const { m, locale } = useI18n();
  const t = m.podcast;
  if (!ep.is_premium) return <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${dark ? "bg-white/15 text-white/85" : "bg-[#eef8f3] text-[#1f8a6a]"}`}>{t.free}</span>;
  if (!ep.locked)
    return (
      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${dark ? "bg-white/15 text-white" : "bg-[#f2edff] text-[#6b4fd0]"}`}>
        <CrownIcon size={11} />
        {t.owned}
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[linear-gradient(135deg,#ffe29a,#ffb86b)] px-2.5 py-1 text-[11px] font-bold text-[#5a3a00]">
      <CrownIcon size={11} />
      {ep.product ? formatPrice(ep.product.price, locale, m) : t.premium}
    </span>
  );
}

/* ---------- Spotify-style cover flow ---------- */

const OFFSETS = [0, 104, 178];

/** Centre card big and flat, neighbours tilted back in 3D; swipe or tap a side card to move, tap the centre to open it. */
export function Coverflow({ items, active, onActive, onOpen }: { items: PodcastEpisode[]; active: number; onActive: (i: number) => void; onOpen: (id: string) => void }) {
  const { locale } = useI18n();
  const music = useMusic();
  const startX = useRef<number | null>(null);
  const moved = useRef(false);

  return (
    <div
      dir="ltr"
      className="relative h-[282px] touch-pan-y select-none [perspective:1100px]"
      onPointerDown={(e) => {
        startX.current = e.clientX;
        moved.current = false;
      }}
      onPointerMove={(e) => {
        if (startX.current !== null && Math.abs(e.clientX - startX.current) > 8) moved.current = true;
      }}
      onPointerUp={(e) => {
        if (startX.current === null) return;
        const dx = e.clientX - startX.current;
        startX.current = null;
        if (dx < -40 && active < items.length - 1) onActive(active + 1);
        else if (dx > 40 && active > 0) onActive(active - 1);
      }}
    >
      {items.map((ep, i) => {
        const off = i - active;
        const abs = Math.abs(off);
        if (abs > 2) return null;
        const x = Math.sign(off) * OFFSETS[abs];
        const playing = music.current?.id === ep.id && music.playing;
        return (
          <button
            key={ep.id}
            type="button"
            onClick={() => {
              if (moved.current) return;
              if (off === 0) onOpen(ep.id);
              else onActive(i);
            }}
            aria-label={epTitle(ep, locale)}
            className="absolute top-2 left-1/2 w-[172px] transition-[transform,opacity,filter] duration-500 ease-[cubic-bezier(.2,.8,.2,1)]"
            style={{
              transform: `translateX(calc(-50% + ${x}px)) translateZ(${-abs * 110}px) rotateY(${-off * 24}deg) scale(${1 - abs * 0.1})`,
              zIndex: 10 - abs,
              opacity: abs === 2 ? 0.8 : 1,
              filter: abs ? "brightness(0.82)" : "none",
            }}
          >
            <span className="block rounded-[24px] border border-white/35 bg-white/16 p-2 shadow-[0_22px_40px_-18px_rgba(10,5,40,0.75),inset_0_1px_0_rgba(255,255,255,0.35)] backdrop-blur-md">
              <span className="relative block aspect-square overflow-hidden rounded-[18px] bg-[linear-gradient(150deg,#a99be6,#5a4aa8)]">
                <CoverMedia image={ep.cover_url} video={off === 0 ? ep.cover_video_url : null} sizes="172px" still={off !== 0} />
                {ep.is_premium && (
                  <span className="absolute top-2 left-2">
                    <AccessTag ep={ep} dark />
                  </span>
                )}
                {playing && (
                  <span className="absolute right-2 bottom-2 flex h-5 items-end gap-[2px] rounded-full bg-black/35 px-1.5 py-1 backdrop-blur-sm">
                    {[0.6, 1, 0.7].map((h, k) => (
                      <span key={k} className="w-[2.5px] animate-[kf-wave_0.9s_ease-in-out_infinite] rounded-full bg-white" style={{ height: `${h * 100}%`, animationDelay: `${k * 0.12}s` }} />
                    ))}
                  </span>
                )}
              </span>
              <span className="block px-1 pt-2.5 pb-1.5 text-center">
                <span className="block truncate text-[15px] font-semibold text-white" dir="auto">
                  {epTitle(ep, locale)}
                </span>
                <span className="block truncate text-[11.5px] text-white/65" dir="auto">
                  {ep.host}
                </span>
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* ---------- list row and playlist tile ---------- */

export function EpisodeRow({ ep, queue }: { ep: PodcastEpisode; queue: string[] }) {
  const { m, locale } = useI18n();
  const p = usePodcast();
  const music = useMusic();
  const on = music.current?.id === ep.id;
  return (
    <li>
      <div className={`flex items-center gap-3 rounded-[20px] border p-2 pe-3 backdrop-blur-md transition ${on ? "border-white/40 bg-white/20" : "border-white/12 bg-white/8"}`}>
        <button type="button" onClick={() => p.openCard(ep.id)} className="flex min-w-0 flex-1 items-center gap-3 text-start">
          <span className="relative size-[58px] shrink-0 overflow-hidden rounded-[15px] bg-[linear-gradient(150deg,#a99be6,#5a4aa8)]">
            <CoverMedia image={ep.cover_url} video={ep.cover_video_url} sizes="58px" still />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-semibold" dir="auto">
              {epTitle(ep, locale)}
            </span>
            <span className="block truncate text-[12px] text-white/60" dir="auto">
              {[ep.host, minutes(ep.duration_seconds, locale, m.podcast.minutes)].filter(Boolean).join(" · ")}
            </span>
            <span className="mt-1 block">
              <AccessTag ep={ep} dark />
            </span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => (on ? music.toggle() : p.playEpisode(ep.id, queue))}
          aria-label={m.podcast.play}
          className={`grid size-10 shrink-0 place-items-center rounded-full ${ep.locked ? "bg-white/10 text-white/60" : "bg-white text-[#3b2f7a]"}`}
        >
          {ep.locked ? <CrownIcon size={15} /> : on && music.playing ? <PauseGlyph size={16} /> : <PlayGlyph size={16} className="translate-x-[1px]" />}
        </button>
      </div>
    </li>
  );
}

export function PlaylistTile({ href, title, count, cover, coverVideo, icon }: { href: string; title: string; count: string; cover: string | null; coverVideo?: string | null; icon?: ReactNode }) {
  return (
    <Link href={href} className="w-[136px] shrink-0 snap-start rounded-[22px] border border-white/25 bg-white/12 p-2 backdrop-blur-md">
      <span className="relative grid aspect-square place-items-center overflow-hidden rounded-[16px] bg-[linear-gradient(150deg,#c7b9ff,#7a68cf_55%,#463a8f)]">
        <CoverMedia image={cover} video={coverVideo} sizes="136px" />
        {icon && <span className="relative grid size-11 place-items-center rounded-full bg-white/20 text-white ring-1 ring-white/40 backdrop-blur-sm">{icon}</span>}
      </span>
      <span className="mt-2 block truncate px-1 text-[14px] font-semibold" dir="auto">
        {title}
      </span>
      <span className="block px-1 pb-0.5 text-[11.5px] text-white/60">{count}</span>
    </Link>
  );
}

export function SectionHead({ title }: { title: string }) {
  return <h2 className="mb-3 font-display text-[18px] font-bold text-white">{title}</h2>;
}

/* ---------- glass control bar (reference: Spotify bar) ---------- */

export function PodcastBar() {
  const { m, locale } = useI18n();
  const music = useMusic();
  const { current } = music;
  const frac = music.duration > 0 ? Math.min(1, music.time / music.duration) : 0;
  const btn = "grid size-10 shrink-0 place-items-center rounded-full text-white transition active:scale-90";
  return (
    <AnimatePresence>
      {current && !music.playerOpen && (
        <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} className="fixed inset-x-0 bottom-[104px] z-[45] mx-auto w-full max-w-app px-3">
          <div dir="ltr" className="flex items-center gap-1 rounded-full border border-white/30 bg-[linear-gradient(180deg,rgba(150,140,210,0.45),rgba(80,70,150,0.45))] p-1.5 shadow-[0_18px_40px_-16px_rgba(10,5,40,0.8),inset_0_1px_0_rgba(255,255,255,0.3)] backdrop-blur-xl">
            <button type="button" onClick={() => music.skip(-15)} aria-label="-15s" className={btn}>
              <Skip15Glyph size={19} />
            </button>
            <button type="button" onClick={music.toggle} aria-label={music.playing ? m.music.pause : m.music.play} className={btn}>
              {music.loading ? <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : music.playing ? <PauseGlyph size={19} /> : <PlayGlyph size={19} />}
            </button>
            <button type="button" onClick={() => music.skip(15)} aria-label="+15s" className={btn}>
              <Skip15Glyph size={19} forward />
            </button>
            <button type="button" onClick={() => music.openPlayer(true)} className="relative flex min-w-0 flex-1 items-center gap-2.5 overflow-hidden rounded-[16px] bg-[#1d1745]/80 py-1.5 ps-1.5 pe-3 text-start">
              <span className="relative size-9 shrink-0 overflow-hidden rounded-[10px] bg-white/10">
                <CoverMedia image={current.cover_url} video={current.cover_video_url} sizes="36px" still />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[12.5px] font-semibold text-white" dir="auto">
                  {current.title}
                </span>
                <span className="block truncate text-[11px] text-white/60" dir="auto">
                  {current.artist}
                </span>
              </span>
              <span className="absolute inset-x-2 bottom-0.5 h-[2px] rounded-full bg-white/15">
                <span className="block h-full rounded-full bg-white/90" style={{ width: `${frac * 100}%` }} />
              </span>
            </button>
            <button type="button" onClick={music.cycleRate} aria-label="speed" className="grid h-10 min-w-10 shrink-0 place-items-center rounded-full px-1.5 text-[12px] font-bold text-white tabular-nums">
              {formatNumber(music.rate, locale === "fa" ? "en" : locale)}×
            </button>
            <button type="button" onClick={music.next} aria-label={m.music.next} className={btn}>
              <NextGlyph size={15} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------- profile card (references: profile cards) ---------- */

const LEVEL_BARS = 20;
const LEVEL_COLORS = ["#a78bfa", "#9b7cf6", "#c084fc", "#e879c9", "#f472b6", "#fb7185", "#fb923c", "#fbbf24", "#facc15", "#a3e635", "#4ade80", "#34d399"];

function LevelBar({ level }: { level: PodcastLevel | null }) {
  const filled = level ? Math.round(((["beginner", "intermediate", "advanced"].indexOf(level) + 1) / 3) * LEVEL_BARS) : 0;
  return (
    <span className="flex items-center gap-[3px]" dir="ltr" aria-hidden="true">
      {Array.from({ length: LEVEL_BARS }, (_, i) => (
        <span key={i} className="h-3.5 w-[3px] rounded-full" style={{ background: i < filled ? LEVEL_COLORS[Math.floor((i / LEVEL_BARS) * LEVEL_COLORS.length)] : "#e6e6ec" }} />
      ))}
    </span>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-3.5">
      <span className="text-[19px] font-semibold text-ink tabular-nums">{value}</span>
      <span className="mt-0.5 text-[12px] text-ink-soft">{label}</span>
    </div>
  );
}

/** The episode's profile card: banner, round cover, level, stats, and Play or Buy. */
export function EpisodeCard() {
  const { m, locale } = useI18n();
  const t = m.podcast;
  const p = usePodcast();
  const music = useMusic();
  const ep = p.cardId ? p.byId.get(p.cardId) : undefined;
  const liked = ep ? p.liked.includes(ep.id) : false;
  const saved = ep ? p.saved.includes(ep.id) : false;

  async function share() {
    if (!ep) return;
    const url = `${location.origin}/korea-life/podcast?ep=${ep.id}`;
    try {
      if (navigator.share) await navigator.share({ title: epTitle(ep, locale), url });
      else await navigator.clipboard.writeText(url);
    } catch {
      /* cancelled */
    }
  }

  const footBtn = "flex h-12 items-center justify-center gap-1.5 text-ink transition active:scale-95";
  return (
    <AnimatePresence>
      {ep && (
        <motion.div
          key="card"
          className="fixed inset-0 z-[65] mx-auto grid max-w-app place-items-center bg-[#140f33]/55 p-5 backdrop-blur-[6px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => p.openCard(null)}
        >
          <motion.div
            role="dialog"
            aria-label={epTitle(ep, locale)}
            initial={{ y: 40, scale: 0.94 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 40, scale: 0.94 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92dvh] w-full max-w-[350px] overflow-y-auto rounded-[32px] bg-white p-2 text-ink shadow-[0_40px_80px_-30px_rgba(10,5,40,0.8)]"
          >
            {/* banner */}
            <div className="relative h-[136px] overflow-hidden rounded-[26px] bg-[linear-gradient(140deg,#c8bdf5,#8f80d8)]">
              <span className="absolute inset-0 scale-110 blur-[2px]">
                <CoverMedia image={ep.cover_url} video={ep.cover_video_url} sizes="350px" />
              </span>
              <span className="absolute inset-0 bg-gradient-to-b from-black/5 to-black/25" />
              <button type="button" onClick={() => p.openCard(null)} aria-label={t.close} className="absolute top-3 start-3 grid size-9 place-items-center rounded-full bg-white/80 text-ink backdrop-blur-md">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => p.toggleSave(ep.id)}
                aria-pressed={saved}
                className="absolute top-3 end-3 flex h-10 items-center gap-1.5 rounded-full bg-white/90 px-4 text-[14px] font-semibold text-ink shadow-[0_6px_16px_-8px_rgba(0,0,0,0.4)] backdrop-blur-md"
              >
                {saved ? t.savedState : t.save}
                <span className="text-[18px] leading-none">{saved ? "✓" : "+"}</span>
              </button>
            </div>

            {/* avatar + level */}
            <div className="-mt-12 flex items-end gap-3 px-4">
              <span className="relative size-[96px] shrink-0 overflow-hidden rounded-full bg-[#ece8fb] ring-[5px] ring-white">
                <CoverMedia image={ep.host_image_url || ep.cover_url} video={ep.host_image_url ? null : ep.cover_video_url} sizes="96px" still />
              </span>
              <span className="mb-2 flex min-w-0 flex-col gap-1">
                <span className="flex items-center gap-2 text-[12px] text-ink-soft">
                  {t.level}
                  <span className="font-semibold text-ink">{ep.level ? t.levels[ep.level] : "—"}</span>
                </span>
                <LevelBar level={ep.level} />
              </span>
            </div>

            {/* name + about */}
            <div className="px-4 pt-3">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-display text-[22px] leading-tight font-semibold" dir="auto">
                  {epTitle(ep, locale)}
                </h2>
                <span className="mt-1 shrink-0">
                  <AccessTag ep={ep} />
                </span>
              </div>
              <p className="mt-0.5 text-[13.5px] font-medium text-ink-soft" dir="auto">
                {[ep.host, ep.category].filter(Boolean).join(" · ")}
              </p>
              {epDescription(ep, locale) && (
                <p className="mt-2 line-clamp-4 text-[13.5px] leading-6 text-ink-soft" dir="auto">
                  {epDescription(ep, locale)}
                </p>
              )}
            </div>

            {/* stats */}
            <div className="mt-4 grid grid-cols-3 divide-x divide-line/70 border-y border-line/70 rtl:divide-x-reverse">
              <Stat value={minutes(ep.duration_seconds, locale, "{n}")} label={`${t.duration} (${t.minutes.replace("{n}", "").trim()})`} />
              <Stat value={compact(p.likesOf(ep.id), locale)} label={t.likes} />
              <Stat value={compact(p.savesOf(ep.id), locale)} label={t.saves} />
            </div>

            {/* main action */}
            <div className="px-2 pt-3">
              {ep.locked && <p className="mb-2 text-center text-[12px] text-ink-soft">{t.lockedHint}</p>}
              {!ep.locked ? (
                <button
                  type="button"
                  onClick={() => {
                    p.playEpisode(
                      ep.id,
                      p.episodes.map((e) => e.id),
                    );
                    p.openCard(null);
                    music.openPlayer(true);
                  }}
                  className="flex h-13 w-full items-center justify-center gap-2 rounded-[18px] bg-[linear-gradient(180deg,#7d6be0,#5443b8)] text-[16px] font-bold text-white shadow-[0_14px_28px_-12px_rgba(84,67,184,0.8)] active:scale-[0.98]"
                >
                  <PlayGlyph size={18} />
                  {t.play}
                </button>
              ) : ep.product?.available ? (
                <Link
                  href={`/shop/checkout/${ep.product.slug}`}
                  className="flex h-13 w-full items-center justify-center gap-2 rounded-[18px] bg-[linear-gradient(180deg,#2b2546,#17132b)] text-[16px] font-bold text-white shadow-[0_14px_28px_-12px_rgba(20,15,50,0.8)] active:scale-[0.98]"
                >
                  {t.buy.replace("{price}", formatPrice(ep.product.price, locale, m))}
                  {ep.product.compare_at && <span className="text-[12px] font-medium text-white/50 line-through">{formatNumber(ep.product.compare_at, locale)}</span>}
                </Link>
              ) : (
                <span className="flex h-13 w-full items-center justify-center rounded-[18px] bg-cream-deep text-[15px] font-semibold text-ink-soft">{t.notForSale}</span>
              )}
            </div>

            {/* footer actions */}
            <div className="mt-3 grid grid-cols-3 divide-x divide-line/70 overflow-hidden rounded-[22px] bg-[#f5f5f8] rtl:divide-x-reverse">
              <button type="button" onClick={() => p.toggleLike(ep.id)} aria-pressed={liked} aria-label={t.like} className={`${footBtn} ${liked ? "text-[#e2457f]" : ""}`}>
                <HeartGlyph size={20} filled={liked} />
              </button>
              <button type="button" onClick={share} aria-label={t.share} className={footBtn}>
                <ShareGlyph size={19} />
              </button>
              <button type="button" onClick={() => p.toggleSave(ep.id)} aria-pressed={saved} aria-label={t.save} className={`${footBtn} ${saved ? "text-[#5443b8]" : ""}`}>
                <svg width="19" height="19" viewBox="0 0 24 24" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6 4h12v16l-6-4-6 4z" />
                </svg>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
