"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { activeLine, formatTime } from "@/lib/music/lyrics";
import { CoverMedia } from "@/components/media/CoverMedia";
import { useI18n } from "@/lib/i18n/client";
import { useMusic } from "./MusicProvider";
import { ChevronDownGlyph, HeartGlyph, NextGlyph, PauseGlyph, PlayGlyph, PrevGlyph, QueueGlyph, RepeatGlyph, ShareGlyph, ShuffleGlyph, TranslateGlyph } from "./icons";

const PINK = "#ec4f9c";

/** Wavy progress line (reference): pink up to the playhead, fading grey after it. */
function WaveProgress({ value, onSeek, max }: { value: number; max: number; onSeek: (s: number) => void }) {
  const W = 300;
  const H = 28;
  const y = (x: number) => H / 2 + Math.sin((x / W) * Math.PI * 3.2 + 0.4) * 5.5;
  const d = useMemo(() => {
    let p = `M0 ${y(0).toFixed(2)}`;
    for (let x = 4; x <= W; x += 4) p += ` L${x} ${y(x).toFixed(2)}`;
    return p;
  }, []);
  const frac = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const px = frac * W;
  return (
    <div className="relative h-7 flex-1">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id="mp-rest" x1="0" x2="1">
            <stop offset="0%" stopColor="#6b6b7b" />
            <stop offset="100%" stopColor="#d9d9e0" />
          </linearGradient>
          <linearGradient id="mp-done" x1="0" x2="1">
            <stop offset="0%" stopColor="#ff5fa8" />
            <stop offset="100%" stopColor="#d93a86" />
          </linearGradient>
          <clipPath id="mp-clip">
            <rect x="0" y="-10" width={px} height={H + 20} />
          </clipPath>
        </defs>
        <path d={d} fill="none" stroke="url(#mp-rest)" strokeWidth="2" strokeLinecap="round" opacity=".55" vectorEffect="non-scaling-stroke" />
        <path d={d} fill="none" stroke="url(#mp-done)" strokeWidth="2.6" strokeLinecap="round" clipPath="url(#mp-clip)" vectorEffect="non-scaling-stroke" />
      </svg>
      <span
        className="pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ff4f9c] shadow-[0_0_0_4px_rgba(255,79,156,0.18),0_4px_10px_rgba(236,79,156,0.5)]"
        style={{ left: `${frac * 100}%`, top: `${(y(px) / H) * 100}%` }}
      />
      <input
        type="range"
        min={0}
        max={max || 0}
        step={0.1}
        value={Math.min(value, max || 0)}
        onChange={(e) => onSeek(Number(e.target.value))}
        aria-label="seek"
        className="absolute inset-0 size-full cursor-pointer opacity-0"
      />
    </div>
  );
}

/** Round cover inside a soft pink blob that slowly turns while the song plays. */
export function CoverDisc({ src, video, playing, size = 196 }: { src: string | null; video?: string | null; playing: boolean; size?: number }) {
  return (
    <div className="relative grid place-items-center" style={{ width: size + 70, height: size + 50 }}>
      <motion.svg
        viewBox="0 0 200 200"
        className="absolute inset-0 m-auto"
        style={{ width: size + 64, height: size + 64 }}
        animate={playing ? { rotate: 360 } : { rotate: 0 }}
        transition={playing ? { duration: 24, ease: "linear", repeat: Infinity } : { duration: 0.6 }}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="mp-blob" cx="50%" cy="50%" r="55%">
            <stop offset="55%" stopColor="#ffc2dc" stopOpacity=".85" />
            <stop offset="100%" stopColor="#ffe3ef" stopOpacity=".2" />
          </radialGradient>
        </defs>
        <path d="M104 8c30 2 52 18 70 40s24 52 14 78-34 50-64 62-60 6-84-12S4 132 8 100s16-58 40-74 30-20 56-18z" fill="url(#mp-blob)" />
        <path d="M100 22c26 0 44 10 58 28s20 44 12 66-28 42-54 50-50 2-68-14-24-38-20-60 14-42 32-56 22-14 40-14z" fill="#ffd1e5" opacity=".55" />
      </motion.svg>
      {[
        [8, 22],
        [92, 18],
        [3, 56],
        [97, 64],
        [22, 92],
        [80, 90],
      ].map(([x, y], i) => (
        <span key={i} className="absolute size-1.5 rounded-full bg-[#ff7ab6]/70" style={{ left: `${x}%`, top: `${y}%` }} aria-hidden="true" />
      ))}
      <div className="relative rounded-full p-[5px] shadow-[0_18px_40px_-12px_rgba(236,79,156,0.55)]" style={{ background: "linear-gradient(140deg,#ff9ccc,#ec4f9c 55%,#ffc7e1)" }}>
        <div className="relative overflow-hidden rounded-full bg-white ring-4 ring-white" style={{ width: size, height: size }}>
          {src || video ? (
            <CoverMedia image={src} video={video} sizes={`${size}px`} />
          ) : (
            <div className="grid size-full place-items-center bg-[radial-gradient(circle_at_30%_30%,#fff,#ffe1ee)] text-[#ec4f9c]">
              <svg width="56" height="56" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M9 17.5V6.3l10-2v11.2a2.8 2.8 0 1 1-1.6-2.5V7l-6.8 1.4v9.1a2.8 2.8 0 1 1-1.6-2.5z" />
              </svg>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Bars({ active }: { active: boolean }) {
  return (
    <span className="flex h-5 items-center gap-[3px]" aria-hidden="true">
      {[0.35, 0.7, 1, 0.55, 0.25].map((h, i) => (
        <span
          key={i}
          className={`w-[2.5px] rounded-full bg-[#ec4f9c] ${active ? "animate-[kf-wave_0.9s_ease-in-out_infinite]" : ""}`}
          style={{ height: `${h * 100}%`, animationDelay: `${i * 0.1}s`, opacity: 0.35 + h * 0.6 }}
        />
      ))}
    </span>
  );
}

/** Full-screen player (reference "Music Player"): cover, title, a tall synced-lyrics column, wave progress, smaller controls. */
export function Player() {
  const { m, locale } = useI18n();
  const t = m.music;
  const s = useMusic();
  const { current } = s;
  const lyricsRef = useRef<HTMLDivElement>(null);
  const userScrollAt = useRef(0);
  const [queueOpen, setQueueOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const lines = current?.lyrics ?? [];
  const active = activeLine(lines, s.time);
  const fav = current ? s.favorites.includes(current.id) : false;

  // Keep the sung line in the middle, unless the learner scrolled the lyrics in the last few seconds.
  useEffect(() => {
    if (!s.playerOpen || active < 0 || Date.now() - userScrollAt.current < 3500) return;
    const box = lyricsRef.current;
    const el = box?.querySelector<HTMLElement>(`[data-line="${active}"]`);
    if (!box || !el) return;
    box.scrollTo({ top: el.offsetTop - box.clientHeight / 2 + el.clientHeight / 2, behavior: "smooth" });
  }, [active, s.playerOpen]);

  async function share() {
    if (!current) return;
    const url = `${location.origin}/korea-life/music?play=${current.id}`;
    const text = `${current.title} — ${current.artist}`;
    try {
      if (navigator.share) await navigator.share({ title: text, url });
      else {
        await navigator.clipboard.writeText(url);
        setToast(t.shared);
        setTimeout(() => setToast(null), 2000);
      }
    } catch {
      /* cancelled */
    }
  }

  const roundBtn = "grid place-items-center rounded-full bg-[#f6f3f5] text-ink transition active:scale-95";

  return (
    <AnimatePresence>
      {s.playerOpen && current && (
        <motion.div
          key="player"
          initial={{ y: "100%" }}
          animate={{ y: 0 }}
          exit={{ y: "100%" }}
          transition={{ type: "spring", stiffness: 260, damping: 30 }}
          className="fixed inset-0 z-[70] mx-auto flex h-dvh w-full max-w-app flex-col overflow-hidden bg-[radial-gradient(120%_70%_at_50%_20%,#fff_0%,#fff7fb_55%,#fdeef6_100%)] text-ink"
          role="dialog"
          aria-label={t.player}
        >
          {/* Top bar */}
          <div className="flex items-center justify-between px-5 pt-[max(env(safe-area-inset-top),16px)]">
            <button type="button" onClick={() => {
                setQueueOpen(false);
                s.openPlayer(false);
              }}
              aria-label={t.close} className={`${roundBtn} size-11`}>
              <ChevronDownGlyph size={22} />
            </button>
            <span className="text-[15px] font-semibold tracking-wide text-ink-soft">{t.player}</span>
            <button
              type="button"
              onClick={() => s.toggleFavorite(current.id)}
              aria-label={fav ? t.removeFavorite : t.addFavorite}
              aria-pressed={fav}
              className={`${roundBtn} size-11 ${fav ? "bg-[#ffe3ef] text-[#ec4f9c]" : ""}`}
            >
              <HeartGlyph size={21} filled={fav} />
            </button>
          </div>

          {/* Cover */}
          <div className="flex shrink-0 justify-center pt-1">
            <CoverDisc src={current.cover_url} video={current.cover_video_url} playing={s.playing} size={150} />
          </div>

          {/* Title */}
          <div className="shrink-0 px-6 text-center">
            <h2 className="truncate font-display text-[22px] font-bold text-ink" dir="auto">
              {current.title}
            </h2>
            <p className="mt-0.5 truncate text-sm text-ink-soft" dir="auto">
              {locale === "fa" && current.title_fa ? `${current.title_fa} · ` : ""}
              {current.artist}
            </p>
          </div>

          {/* Lyrics: the tallest part of the screen */}
          <div
            ref={lyricsRef}
            onWheel={() => (userScrollAt.current = Date.now())}
            onTouchMove={() => (userScrollAt.current = Date.now())}
            className="relative mt-3 min-h-0 flex-1 overflow-y-auto px-6 [mask-image:linear-gradient(to_bottom,transparent,black_14%,black_86%,transparent)] [scrollbar-width:none]"
          >
            {lines.length === 0 ? (
              <p className="grid h-full place-items-center text-center text-sm text-ink-faint">{t.noLyrics}</p>
            ) : (
              <ol className="flex flex-col gap-3.5 py-[24%] text-center">
                {lines.map((l, i) => {
                  const on = i === active;
                  return (
                    <li key={i} data-line={i}>
                      <button
                        type="button"
                        disabled={l.t === null}
                        onClick={() => l.t !== null && s.seek(l.t)}
                        className={`mx-auto flex w-full items-center justify-center gap-3 transition-all duration-300 ${on ? "scale-100" : "scale-[0.94] opacity-55"}`}
                      >
                        {on && <Bars active={s.playing} />}
                        <span className="min-w-0">
                          <span lang="ko" className={`block leading-snug ${on ? "text-[19px] font-bold text-ink" : "text-[15px] font-medium text-ink-soft"}`}>
                            {l.ko}
                          </span>
                          {s.showFa && l.fa && (
                            <span dir="rtl" lang="fa" className={`mt-0.5 block leading-6 ${on ? "text-[14px] font-medium text-[#d23f88]" : "text-[12.5px] text-ink-faint"}`}>
                              {l.fa}
                            </span>
                          )}
                        </span>
                        {on && <Bars active={s.playing} />}
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>

          {/* Progress + controls (always left-to-right, like the timeline) */}
          <div dir="ltr" className="shrink-0 px-6 pt-2 pb-[max(env(safe-area-inset-bottom),14px)]">
            <div className="flex items-center gap-3 text-[12px] font-medium text-ink-soft tabular-nums">
              <span className="w-10">{formatTime(s.time)}</span>
              <WaveProgress value={s.time} max={s.duration} onSeek={s.seek} />
              <span className="w-10 text-end">{formatTime(s.duration)}</span>
            </div>

            <div className="mt-4 flex items-center justify-between px-1">
              <button type="button" onClick={() => s.setShuffle(!s.shuffle)} aria-label={t.shuffle} aria-pressed={s.shuffle} className={`${roundBtn} size-10 ${s.shuffle ? "text-[#ec4f9c]" : ""}`}>
                <ShuffleGlyph size={18} />
              </button>
              <button type="button" onClick={s.previous} aria-label={t.previous} className={`${roundBtn} size-11`}>
                <PrevGlyph size={18} />
              </button>
              <button
                type="button"
                onClick={s.toggle}
                aria-label={s.playing ? t.pause : t.play}
                className="grid size-[56px] place-items-center rounded-full text-white shadow-[0_12px_26px_-8px_rgba(236,79,156,0.75)] transition active:scale-95"
                style={{ background: `linear-gradient(160deg,#ff8cc4,${PINK})` }}
              >
                {s.loading ? <span className="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : s.playing ? <PauseGlyph size={22} /> : <PlayGlyph size={22} className="translate-x-[1px]" />}
              </button>
              <button type="button" onClick={s.next} aria-label={t.next} className={`${roundBtn} size-11`}>
                <NextGlyph size={18} />
              </button>
              <button type="button" onClick={s.cycleRepeat} aria-label={t.repeat} aria-pressed={s.repeat !== "off"} className={`${roundBtn} size-10 ${s.repeat !== "off" ? "text-[#ec4f9c]" : ""}`}>
                <RepeatGlyph size={18} one={s.repeat === "one"} />
              </button>
            </div>

            <div className="mt-4 flex items-center justify-around text-ink">
              <button type="button" onClick={() => setQueueOpen(true)} aria-label={t.queue} className="grid size-10 place-items-center rounded-full transition active:scale-95">
                <QueueGlyph size={21} />
              </button>
              <button
                type="button"
                onClick={() => s.setShowFa(!s.showFa)}
                aria-label={t.translation}
                aria-pressed={s.showFa}
                className={`grid size-10 place-items-center rounded-full transition active:scale-95 ${s.showFa ? "bg-[#ffe3ef] text-[#ec4f9c]" : ""}`}
              >
                <TranslateGlyph size={20} />
              </button>
              <button type="button" onClick={share} aria-label={t.share} className="grid size-10 place-items-center rounded-full transition active:scale-95">
                <ShareGlyph size={20} />
              </button>
            </div>
          </div>

          {toast && <p className="absolute inset-x-0 bottom-28 mx-auto w-fit rounded-full bg-ink px-4 py-2 text-xs text-white">{toast}</p>}

          {/* Queue sheet */}
          <AnimatePresence>
            {queueOpen && (
              <>
                <motion.button type="button" aria-label={t.close} onClick={() => setQueueOpen(false)} className="absolute inset-0 bg-ink/25" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
                <motion.div
                  initial={{ y: "100%" }}
                  animate={{ y: 0 }}
                  exit={{ y: "100%" }}
                  transition={{ type: "spring", stiffness: 300, damping: 32 }}
                  className="absolute inset-x-0 bottom-0 max-h-[60%] overflow-y-auto rounded-t-[28px] bg-white px-5 pt-3 pb-8 shadow-[0_-12px_40px_rgba(0,0,0,0.12)]"
                >
                  <span className="mx-auto mb-3 block h-1 w-10 rounded-full bg-line" />
                  <h3 className="mb-2 font-display text-base font-bold">{t.queue}</h3>
                  <ul className="flex flex-col">
                    {s.queue.map((id, i) => {
                      const tr = s.byId.get(id);
                      if (!tr) return null;
                      return (
                        <li key={`${id}-${i}`}>
                          <button type="button" onClick={() => s.play(id)} className={`flex w-full items-center gap-3 rounded-2xl p-2 text-start ${i === s.index ? "bg-[#fff0f7]" : ""}`}>
                            <span className="relative size-11 shrink-0 overflow-hidden rounded-xl bg-[#ffe3ef]">
                              <CoverMedia image={tr.cover_url} video={tr.cover_video_url} sizes="44px" still />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className={`block truncate text-sm font-semibold ${i === s.index ? "text-[#d23f88]" : "text-ink"}`} dir="auto">
                                {tr.title}
                              </span>
                              <span className="block truncate text-xs text-ink-soft" dir="auto">
                                {tr.artist}
                              </span>
                            </span>
                            {i === s.index && <Bars active={s.playing} />}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Compact bar above the bottom nav while a song is loaded and the full player is closed. */
export function MiniPlayer() {
  const { m } = useI18n();
  const t = m.music;
  const s = useMusic();
  const { current } = s;
  const frac = s.duration > 0 ? Math.min(1, s.time / s.duration) : 0;
  return (
    <>
      <AnimatePresence>
        {current && !s.playerOpen && (
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            className="fixed inset-x-0 bottom-[104px] z-[45] mx-auto w-full max-w-app px-4"
          >
            <div className="relative flex items-center gap-3 overflow-hidden rounded-[22px] border border-white/70 bg-white/90 p-2 pe-3 shadow-[0_14px_34px_-14px_rgba(236,79,156,0.55)] backdrop-blur-md">
              <button type="button" onClick={() => s.openPlayer(true)} className="flex min-w-0 flex-1 items-center gap-3 text-start" aria-label={t.nowPlaying}>
                <span className="relative size-11 shrink-0 overflow-hidden rounded-full bg-[#ffe3ef] ring-2 ring-[#ffc2dc]">
                  <CoverMedia image={current.cover_url} video={current.cover_video_url} sizes="44px" still className={`object-cover ${s.playing ? "animate-[spin_12s_linear_infinite]" : ""}`} />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold text-ink" dir="auto">
                    {current.title}
                  </span>
                  <span className="block truncate text-xs text-ink-soft" dir="auto">
                    {current.artist}
                  </span>
                </span>
              </button>
              <button
                type="button"
                onClick={s.toggle}
                aria-label={s.playing ? t.pause : t.play}
                className="grid size-10 shrink-0 place-items-center rounded-full text-white shadow-[0_8px_18px_-6px_rgba(236,79,156,0.7)]"
                style={{ background: `linear-gradient(160deg,#ff8cc4,${PINK})` }}
              >
                {s.loading ? <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : s.playing ? <PauseGlyph size={17} /> : <PlayGlyph size={17} />}
              </button>
              <button type="button" onClick={s.next} aria-label={t.next} className="grid size-9 shrink-0 place-items-center rounded-full text-ink-soft">
                <NextGlyph size={16} />
              </button>
              <span className="absolute inset-x-0 bottom-0 h-[3px] bg-[#ffe3ef]" dir="ltr">
                <span className="block h-full bg-[#ec4f9c] transition-[width] duration-300" style={{ width: `${frac * 100}%` }} />
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {s.notice && (
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            onClick={s.dismissNotice}
            className="fixed inset-x-0 bottom-[176px] z-[80] mx-auto w-fit max-w-[90%] rounded-full bg-ink px-4 py-2.5 text-center text-xs font-medium text-white shadow-lift"
          >
            {s.notice}
          </motion.p>
        )}
      </AnimatePresence>
    </>
  );
}
