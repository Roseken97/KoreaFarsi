"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CoverMedia } from "@/components/media/CoverMedia";
import { PLAYBACK_RATES, useMusic } from "@/components/music/MusicProvider";
import { PauseGlyph, PlayGlyph, Skip15Glyph } from "@/components/music/icons";
import { formatNumber } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { activeLine, formatTime } from "@/lib/music/lyrics";
import { addPodcastComment, deletePodcastComment, getPodcastAudioUrl, getPodcastDownloadUrl } from "@/lib/podcast/actions";
import type { PodcastComment, PodcastEpisode } from "@/lib/podcast/types";
import { BookmarkI, CcI, CheckI, CrownI, DownloadI, ExpandI, HeadphonesI, HeartI, MoonI, PlaylistAddI, PlusI, ShareI, TrashI } from "./icons";
import { BackButton, CARD, GRAD, PodScreen, PremiumCard, compact, epDescription, epTitle, showTitle } from "./parts";
import { usePodcast } from "./PodcastProvider";

/* ---------- small pieces ---------- */

function hashBars(seed: string, n: number) {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return Array.from({ length: n }, (_, i) => {
    h = (h * 1103515245 + 12345) >>> 0;
    const base = 0.25 + ((h >>> 8) % 1000) / 1000;
    return Math.min(1, base * (0.55 + 0.45 * Math.abs(Math.sin(i * 0.45))));
  });
}

/** Bar waveform (reference): played part pink, the rest pale; tap or drag to seek. */
function WaveSeek({ seed, value, max, onSeek }: { seed: string; value: number; max: number; onSeek: (s: number) => void }) {
  const bars = useMemo(() => hashBars(seed, 58), [seed]);
  const frac = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <div dir="ltr" className="relative h-12">
      <div className="flex h-full items-center justify-between">
        {bars.map((h, i) => (
          <span key={i} className="w-[3px] rounded-full transition-colors" style={{ height: `${h * 100}%`, background: i / bars.length <= frac ? "linear-gradient(180deg,#c084fc,#ec4899)" : "#ecdff6" }} />
        ))}
      </div>
      <input type="range" min={0} max={max || 0} step={0.5} value={Math.min(value, max || 0)} onChange={(e) => onSeek(Number(e.target.value))} aria-label="seek" className="absolute inset-0 cursor-pointer opacity-0" />
    </div>
  );
}

function SideBars({ active }: { active: boolean }) {
  return (
    <span className="flex h-24 items-center gap-[4px]" aria-hidden="true">
      {[0.3, 0.55, 0.85, 0.45, 1, 0.6, 0.35].map((h, i) => (
        <span key={i} className={`w-[3px] rounded-full bg-[linear-gradient(180deg,#f0abfc,#ec4899)] ${active ? "animate-[kf-wave_0.9s_ease-in-out_infinite]" : ""}`} style={{ height: `${h * 100}%`, animationDelay: `${i * 0.08}s`, opacity: 0.45 + h * 0.5 }} />
      ))}
    </span>
  );
}

function ActionButton({ icon, label, on, onClick, disabled }: { icon: React.ReactNode; label: string; on?: boolean; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={on} className="flex min-w-0 flex-1 flex-col items-center gap-1.5 disabled:opacity-35">
      <span className={`grid size-12 place-items-center rounded-full transition active:scale-90 ${on ? "bg-[#fde7f3] text-[#e0479e]" : "bg-white text-ink shadow-[0_8px_18px_-12px_rgba(76,45,160,0.45)] ring-1 ring-[#efeaf8]"}`}>{icon}</span>
      <span className="max-w-full truncate text-[11.5px] text-ink-soft">{label}</span>
    </button>
  );
}

/* ---------- video ---------- */

function VideoStage({ ep, onTime, seekRef }: { ep: PodcastEpisode; onTime: (t: number) => void; seekRef: React.MutableRefObject<((t: number) => void) | null> }) {
  const { m } = useI18n();
  const t = m.podcast;
  const music = useMusic();
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [dur, setDur] = useState(ep.duration_seconds ?? 0);
  const [cc, setCc] = useState(true);
  const [rate, setRate] = useState(1);

  useEffect(() => {
    let live = true;
    if (!ep.locked && music.signedIn)
      void getPodcastAudioUrl(ep.id).then((u) => {
        if (!live) return;
        if (u) setSrc(u);
        else setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [ep.id, ep.locked, music.signedIn]);

  useEffect(() => {
    seekRef.current = (s: number) => {
      if (video.current) video.current.currentTime = s;
    };
  }, [seekRef]);

  const line = activeLine(ep.transcript, time);
  const sub = line >= 0 ? ep.transcript[line] : null;
  const frac = dur > 0 ? Math.min(1, time / dur) : 0;

  return (
    <div ref={box} className="relative aspect-video overflow-hidden rounded-[26px] bg-[#120c25] shadow-[0_20px_40px_-20px_rgba(30,10,70,0.8)]">
      <video
        ref={video}
        src={src ?? undefined}
        poster={ep.cover_url ?? undefined}
        playsInline
        preload="metadata"
        className="size-full object-cover"
        onPlay={() => {
          setPlaying(true);
          music.getAudio()?.pause();
        }}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => {
          setTime(e.currentTarget.currentTime);
          onTime(e.currentTarget.currentTime);
        }}
        onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setDur(e.currentTarget.duration)}
        onClick={() => (video.current?.paused ? video.current.play() : video.current?.pause())}
      />
      {!playing && (
        <button type="button" onClick={() => video.current?.play()} disabled={!src} aria-label={t.play} className="absolute inset-0 m-auto grid size-16 place-items-center rounded-full bg-white/20 text-white ring-2 ring-white/80 backdrop-blur-md disabled:opacity-60">
          <PlayGlyph size={26} className="translate-x-[2px]" />
        </button>
      )}
      {(failed || !music.signedIn) && <p className="absolute inset-x-6 top-1/2 mt-12 text-center text-[12px] text-white/80">{music.signedIn ? t.noAudio : t.signIn}</p>}
      <div className="absolute end-3 top-3 flex gap-2">
        <button type="button" onClick={() => setCc((v) => !v)} aria-pressed={cc} aria-label={t.cc} className={`grid size-10 place-items-center rounded-full backdrop-blur-md ${cc ? "bg-[#ec4899] text-white" : "bg-black/35 text-white"}`}>
          <CcI size={20} />
        </button>
        <button
          type="button"
          onClick={() => {
            const next = PLAYBACK_RATES[(PLAYBACK_RATES.indexOf(rate as (typeof PLAYBACK_RATES)[number]) + 1) % PLAYBACK_RATES.length];
            setRate(next);
            if (video.current) video.current.playbackRate = next;
          }}
          aria-label={t.speed}
          className="grid h-10 min-w-10 place-items-center rounded-full bg-black/35 px-2 text-[12px] font-bold text-white backdrop-blur-md"
          dir="ltr"
        >
          {rate}x
        </button>
      </div>
      {cc && sub && (playing || time > 0) && (
        <p className="absolute inset-x-6 bottom-14 mx-auto w-fit max-w-[90%] rounded-2xl bg-black/55 px-4 py-2 text-center text-[13px] leading-6 text-white backdrop-blur-sm">
          {sub.fa && (
            <span className="block" dir="rtl">
              {sub.fa}
            </span>
          )}
          <span className={`block ${sub.fa ? "text-[11.5px] text-white/75" : ""}`} lang="ko">
            {sub.ko}
          </span>
        </p>
      )}
      <div dir="ltr" className="absolute inset-x-0 bottom-0 flex items-center gap-3 bg-[linear-gradient(180deg,transparent,rgba(0,0,0,0.55))] px-4 pt-6 pb-3 text-[12px] font-medium text-white tabular-nums">
        <span>{formatTime(time)}</span>
        <div className="relative h-1.5 flex-1 rounded-full bg-white/30">
          <span className="absolute inset-y-0 left-0 rounded-full bg-[#ec4899]" style={{ width: `${frac * 100}%` }} />
          <span className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ec4899] ring-2 ring-white" style={{ left: `${frac * 100}%` }} />
          <input type="range" min={0} max={dur || 0} step={0.5} value={Math.min(time, dur || 0)} onChange={(e) => video.current && (video.current.currentTime = Number(e.target.value))} aria-label="seek" className="absolute inset-0 -my-2 h-5 w-full cursor-pointer opacity-0" />
        </div>
        <span>{formatTime(dur)}</span>
        <button type="button" aria-label={t.fullscreen} onClick={() => (document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen?.())} className="grid size-8 place-items-center">
          <ExpandI size={18} />
        </button>
      </div>
    </div>
  );
}

/* ---------- audio ---------- */

function SleepMenu() {
  const { m, locale } = useI18n();
  const t = m.podcast;
  const music = useMusic();
  const [open, setOpen] = useState(false);
  const options: { v: number | "end" | null; label: string }[] = [
    { v: null, label: t.sleepOff },
    ...[15, 30, 45, 60].map((n) => ({ v: n, label: t.sleepMinutes.replace("{n}", formatNumber(n, locale)) })),
    { v: "end", label: t.sleepEnd },
  ];
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-label={t.sleep} className={`relative grid size-12 place-items-center rounded-full ${music.sleep !== null ? "bg-[#f1e8ff] text-[#7c4ddc]" : "bg-[#f4f1f9] text-ink"}`}>
        <MoonI size={21} />
        {typeof music.sleep === "number" && <span className="absolute -top-1 -end-1 rounded-full bg-[#7c4ddc] px-1.5 text-[10px] font-bold text-white">{formatNumber(music.sleep, locale)}</span>}
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} className={`absolute end-0 bottom-14 z-10 w-44 overflow-hidden p-1.5 ${CARD}`}>
            <li className="px-3 pt-1.5 pb-1 text-[11.5px] font-semibold text-ink-faint">{t.sleep}</li>
            {options.map((o) => {
              const on = o.v === null || o.v === "end" ? music.sleep === o.v : false;
              return (
                <li key={String(o.v)}>
                  <button
                    type="button"
                    onClick={() => {
                      music.setSleep(o.v);
                      setOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-start text-[14px] hover:bg-[#f7f3ff]"
                  >
                    {o.label}
                    {on && <CheckI size={16} />}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

function TranscriptBox({ ep, time, tall, onSeek }: { ep: PodcastEpisode; time: number; tall: boolean; onSeek: (t: number) => void }) {
  const { m } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const at = activeLine(ep.transcript, time);
  useEffect(() => {
    const box = ref.current;
    const el = box?.querySelector<HTMLElement>(`[data-l="${at}"]`);
    if (box && el) box.scrollTo({ top: el.offsetTop - 8, behavior: "smooth" });
  }, [at]);
  if (!ep.transcript.length) return <p className={`p-5 text-center text-[13px] text-ink-soft ${CARD}`}>{m.podcast.noTranscript}</p>;
  return (
    <div ref={ref} className={`relative overflow-y-auto p-2 [scrollbar-width:thin] ${CARD} ${tall ? "max-h-[360px]" : "max-h-[172px]"}`}>
      {ep.transcript.map((l, i) => {
        const on = i === at;
        return (
          <button key={i} data-l={i} type="button" disabled={l.t === null} onClick={() => l.t !== null && onSeek(l.t)} className={`flex w-full items-start gap-3 rounded-[16px] p-2.5 text-start transition ${on ? "bg-[#fdf0f7]" : ""}`}>
            <span dir="ltr" className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[11.5px] font-semibold tabular-nums ${on ? "bg-[#ec4899] text-white" : "bg-[#f3eef9] text-ink-soft"}`}>
              {l.t === null ? "--:--" : formatTime(l.t)}
            </span>
            <span className="min-w-0 flex-1">
              {l.fa && (
                <span className={`block text-[14px] leading-6 ${on ? "font-semibold text-ink" : "text-ink-soft"}`} dir="rtl">
                  {l.fa}
                </span>
              )}
              <span lang="ko" className={`block leading-6 ${l.fa ? "text-[12.5px] text-ink-faint" : on ? "text-[14px] font-semibold text-ink" : "text-[14px] text-ink-soft"}`}>
                {l.ko}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* ---------- the page ---------- */

export function EpisodeView({ id, comments: initialComments, myName }: { id: string; comments: PodcastComment[]; myName: string }) {
  const { m, locale } = useI18n();
  const t = m.podcast;
  const p = usePodcast();
  const music = useMusic();
  const ep = p.byId.get(id);
  const show = ep?.show_id ? p.showById.get(ep.show_id) : undefined;
  const isCurrent = music.current?.id === id;
  const [mode, setMode] = useState<"audio" | "transcript">("audio");
  const [tab, setTab] = useState<"about" | "chapters" | "comments">("about");
  const [more, setMore] = useState(false);
  const [videoTime, setVideoTime] = useState(0);
  const [comments, setComments] = useState(initialComments);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const pendingSeek = useRef<number | null>(null);
  const videoSeek = useRef<((t: number) => void) | null>(null);

  // A chapter or transcript tap before this episode is playing: start it, then jump once it's loaded.
  useEffect(() => {
    if (isCurrent && music.duration > 0 && pendingSeek.current !== null) {
      music.seek(pendingSeek.current);
      pendingSeek.current = null;
    }
  }, [isCurrent, music]);

  if (!ep) return <PodScreen>{<p className={`mt-10 p-8 text-center text-sm text-ink-soft ${CARD}`}>{t.empty}</p>}</PodScreen>;

  const queue = (show ? p.episodesOf(show.id) : p.episodes).map((e) => e.id);
  const time = ep.media_type === "video" ? videoTime : isCurrent ? music.time : 0;
  const duration = isCurrent && music.duration ? music.duration : (ep.duration_seconds ?? 0);
  const liked = p.liked.includes(ep.id);
  const saved = p.saved.includes(ep.id);
  const following = show ? p.followed.includes(show.id) : false;
  const about = epDescription(ep, locale);
  const chapterAt = ep.chapters.reduce((acc, c, i) => (c.t <= time + 0.2 ? i : acc), -1);

  function seekTo(s: number) {
    if (!ep || ep.locked) return;
    if (ep.media_type === "video") return videoSeek.current?.(s);
    if (isCurrent) music.seek(s);
    else {
      pendingSeek.current = s;
      p.playEpisode(ep.id, queue);
    }
  }
  function playPause() {
    if (!ep || ep.locked) return;
    if (isCurrent) music.toggle();
    else p.playEpisode(ep.id, queue);
  }
  function flash(text: string) {
    setToast(text);
    setTimeout(() => setToast(null), 2000);
  }
  async function share() {
    if (!ep) return;
    const url = `${location.origin}/korea-life/podcast/episode/${ep.id}`;
    try {
      if (navigator.share) await navigator.share({ title: epTitle(ep, locale), url });
      else {
        await navigator.clipboard.writeText(url);
        flash(t.shared);
      }
    } catch {
      /* cancelled */
    }
  }
  async function download() {
    if (!ep) return;
    const url = await getPodcastDownloadUrl(ep.id);
    if (url) window.location.assign(url);
    else flash(music.signedIn ? t.noAudio : t.signIn);
  }

  const heading = `${ep.number ? `${t.episode.replace("{n}", formatNumber(ep.number, locale))} – ` : ""}${epTitle(ep, locale)}`;

  return (
    <PodScreen>
      <div className="mb-3 flex items-center justify-between">
        <BackButton href={show ? `/korea-life/podcast/show/${show.id}` : "/korea-life/podcast"} label={t.backToPodcast} />
        <span className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[12px] font-semibold text-[#7c4ddc] shadow-[0_6px_16px_-10px_rgba(76,45,160,0.5)]">
          {ep.media_type === "video" ? "▶" : <HeadphonesI size={14} />}
          {ep.media_type === "video" ? "Video" : t.audio}
        </span>
      </div>

      {/* media */}
      {ep.locked ? (
        <div className="flex flex-col gap-4">
          <div className="relative mx-auto aspect-square w-[72%] overflow-hidden rounded-[30px] bg-[linear-gradient(140deg,#c4b2ff,#6d55c9)] shadow-[0_24px_44px_-20px_rgba(76,45,160,0.7)]">
            <CoverMedia image={ep.cover_url} video={null} sizes="300px" still />
            <span className="absolute inset-0 grid place-items-center bg-[#1b1240]/45 text-[#ffc94d] backdrop-blur-[2px]">
              <CrownI size={46} />
            </span>
          </div>
          {(() => {
            // Locked by its podcast's single purchase, or sold on its own?
            const byShow = !!show?.is_premium && !!ep.product && ep.product.slug === show.product?.slug;
            return <PremiumCard offer={ep.product} title={byShow ? t.premiumTitle : t.premiumEpisode} body={byShow ? t.premiumBody : t.premiumEpisodeBody} />;
          })()}
        </div>
      ) : ep.media_type === "video" ? (
        <VideoStage ep={ep} onTime={setVideoTime} seekRef={videoSeek} />
      ) : (
        <>
          {mode === "audio" && (
            <div className="flex items-center justify-center gap-3">
              <SideBars active={isCurrent && music.playing} />
              <div className="relative aspect-square w-[62%] overflow-hidden rounded-[32px] bg-[linear-gradient(140deg,#c4b2ff,#6d55c9)] shadow-[0_26px_50px_-22px_rgba(150,60,200,0.85)]">
                <CoverMedia image={ep.cover_url} video={ep.cover_video_url} sizes="260px" />
              </div>
              <SideBars active={isCurrent && music.playing} />
            </div>
          )}
        </>
      )}

      {/* title + show */}
      <h1 className={`${ep.media_type === "video" ? "mt-4 text-start" : "mt-5 text-center"} font-display text-[20px] leading-snug font-extrabold`} dir="auto">
        {heading}
      </h1>
      {show && ep.media_type === "audio" && !ep.locked ? (
        <Link href={`/korea-life/podcast/show/${show.id}`} className="mt-1 block text-center text-[14px] font-medium text-[#8b6fd6]" dir="auto">
          {showTitle(show, locale)}
        </Link>
      ) : (
        show && (
          <div className="mt-3 flex items-center gap-3">
            <Link href={`/korea-life/podcast/show/${show.id}`} className="flex min-w-0 flex-1 items-center gap-3">
              <span className="relative size-11 shrink-0 overflow-hidden rounded-[12px] bg-[#ece6fb]">
                <CoverMedia image={show.cover_url} video={null} sizes="44px" still />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-bold" dir="auto">
                  {showTitle(show, locale)}
                </span>
                <span className="block truncate text-[12.5px] text-ink-soft" dir="auto">
                  {t.by.replace("{host}", show.host)}
                </span>
              </span>
            </Link>
            {p.signedIn && (
              <button type="button" onClick={() => p.toggleFollow(show.id)} className={`flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-[13px] font-bold ${following ? "bg-[#f1ecfa] text-[#6d4bd0]" : "bg-white shadow-[0_8px_20px_-12px_rgba(76,45,160,0.5)] ring-1 ring-[#efeaf8]"}`}>
                {following ? t.following : t.follow}
                {following ? <CheckI size={15} /> : <PlusI size={15} />}
              </button>
            )}
          </div>
        )
      )}

      {/* audio controls */}
      {!ep.locked && ep.media_type === "audio" && (
        <div className="mt-4">
          <div className="mx-auto mb-3 flex w-fit rounded-full bg-[#f1ecfa] p-1">
            {(["audio", "transcript"] as const).map((k) => (
              <button key={k} type="button" onClick={() => setMode(k)} className={`flex h-10 items-center gap-1.5 rounded-full px-4 text-[13.5px] font-semibold transition ${mode === k ? `${GRAD} text-white shadow-[0_8px_18px_-10px_rgba(139,92,246,0.9)]` : "text-ink-soft"}`}>
                {k === "audio" ? <HeadphonesI size={16} /> : <CcI size={16} />}
                {k === "audio" ? t.audio : t.transcript}
              </button>
            ))}
          </div>
          <TranscriptBox ep={ep} time={time} tall={mode === "transcript"} onSeek={seekTo} />
          <div className="mt-4">
            <WaveSeek seed={ep.id} value={time} max={duration} onSeek={seekTo} />
            <div dir="ltr" className="mt-1 flex justify-between text-[12.5px] font-medium text-ink-soft tabular-nums">
              <span>{formatTime(time)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>
          <div dir="ltr" className="mt-3 flex items-center justify-between px-1">
            <button type="button" onClick={music.cycleRate} aria-label={t.speed} className="grid size-12 place-items-center rounded-full bg-[#f4f1f9] text-[14px] font-bold">
              {music.rate}x
            </button>
            <button type="button" onClick={() => (isCurrent ? music.skip(-15) : undefined)} aria-label="-15s" className="grid size-12 place-items-center rounded-full text-ink">
              <Skip15Glyph size={26} />
            </button>
            <button type="button" onClick={playPause} aria-label={isCurrent && music.playing ? t.pause : t.play} className={`grid size-[66px] place-items-center rounded-full ${GRAD} text-white shadow-[0_16px_30px_-12px_rgba(236,72,153,0.85)] active:scale-95`}>
              {isCurrent && music.loading ? <span className="size-6 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : isCurrent && music.playing ? <PauseGlyph size={26} /> : <PlayGlyph size={26} className="translate-x-[2px]" />}
            </button>
            <button type="button" onClick={() => (isCurrent ? music.skip(30) : undefined)} aria-label="+30s" className="relative grid size-12 place-items-center rounded-full text-ink">
              <Skip15Glyph size={26} forward label="30" />
            </button>
            <SleepMenu />
          </div>
        </div>
      )}

      {/* actions */}
      <div className="mt-5 flex justify-between gap-1">
        <ActionButton icon={<HeartI size={21} filled={liked} />} label={compact(p.likesOf(ep.id), locale)} on={liked} onClick={() => p.toggleLike(ep.id)} disabled={!p.signedIn} />
        <ActionButton icon={<BookmarkI size={20} filled={saved} />} label={compact(p.savesOf(ep.id), locale)} on={saved} onClick={() => p.toggleSave(ep.id)} disabled={!p.signedIn} />
        <ActionButton icon={<DownloadI size={21} />} label={t.download} onClick={download} disabled={ep.is_premium} />
        <ActionButton icon={<ShareI size={20} />} label={t.share} onClick={share} />
        <ActionButton icon={<PlaylistAddI size={21} />} label={t.addToPlaylist} onClick={() => p.openSheet(ep.id)} />
      </div>

      {/* tabs */}
      <div className="mt-6 flex gap-2">
        {(["about", "chapters", "comments"] as const).map((k) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={`h-11 flex-1 rounded-full text-[13.5px] font-semibold transition ${tab === k ? `${GRAD} text-white shadow-[0_10px_20px_-10px_rgba(139,92,246,0.9)]` : "bg-[#f1ecfa] text-ink-soft"}`}>
            {t.tabs[k]}
            {k === "comments" && comments.length > 0 ? ` ${formatNumber(comments.length, locale)}` : ""}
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
                <button type="button" onClick={() => setMore((v) => !v)} className="mt-1 text-[14px] font-semibold text-[#e0479e]">
                  {more ? t.showLess : t.showMore}
                </button>
              </>
            )}
            {ep.tags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {ep.tags.map((tag) => (
                  <span key={tag} className="rounded-full bg-[#f1ecfa] px-4 py-2 text-[13px] font-semibold" dir="auto">
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "chapters" &&
          (ep.chapters.length ? (
            <ul className={`p-2 ${CARD}`}>
              {ep.chapters.map((c, i) => {
                const end = ep.chapters[i + 1]?.t ?? duration;
                const on = i === chapterAt && (isCurrent || ep.media_type === "video");
                return (
                  <li key={i}>
                    <button type="button" onClick={() => seekTo(c.t)} disabled={ep.locked} className={`flex w-full items-center gap-3 rounded-[18px] p-2.5 text-start transition ${on ? "bg-[#fdf0f7]" : ""}`}>
                      <span className={`grid size-10 shrink-0 place-items-center rounded-full ${on ? "bg-[#ec4899] text-white" : "bg-white text-ink shadow-[0_6px_14px_-8px_rgba(76,45,160,0.5)]"}`}>
                        <PlayGlyph size={15} className="translate-x-[1px]" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-bold" dir="auto">
                          {c.title}
                        </span>
                        <span dir="ltr" className="block text-start text-[12.5px] text-ink-soft tabular-nums rtl:text-end">
                          {formatTime(c.t)} – {formatTime(end)}
                        </span>
                      </span>
                      {on && <SideBars active={music.playing || ep.media_type === "video"} />}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-ink-soft">{t.noChapters}</p>
          ))}

        {tab === "comments" && (
          <div className="flex flex-col gap-3">
            {p.signedIn ? (
              <form
                className="flex gap-2"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const body = draft.trim();
                  if (!body) return;
                  setSending(true);
                  const res = await addPodcastComment(ep.id, body);
                  setSending(false);
                  if (!res) return flash(t.noAudio);
                  setComments((c) => [{ id: res.id, body, created_at: res.created_at, author: myName || "—", mine: true }, ...c]);
                  setDraft("");
                }}
              >
                <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={1000} placeholder={t.commentPlaceholder} className="h-12 min-w-0 flex-1 rounded-full bg-white px-5 text-[14.5px] ring-1 ring-[#e8e0f7] outline-none focus:ring-2 focus:ring-[#c9b4ff]" dir="auto" />
                <button type="submit" disabled={sending || !draft.trim()} className={`h-12 rounded-full px-5 text-[14px] font-bold text-white ${GRAD} disabled:opacity-50`}>
                  {t.send}
                </button>
              </form>
            ) : (
              <p className="text-center text-[13px] text-ink-soft">{t.signInToComment}</p>
            )}
            {comments.length ? (
              <ul className="flex flex-col gap-2.5">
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
                        {(c.mine || p.isAdmin) && (
                          <button
                            type="button"
                            aria-label={t.deleteComment}
                            onClick={async () => {
                              if (await deletePodcastComment(c.id)) setComments((all) => all.filter((x) => x.id !== c.id));
                            }}
                            className="grid size-7 place-items-center rounded-full hover:text-danger"
                          >
                            <TrashI size={15} />
                          </button>
                        )}
                      </span>
                    </div>
                    <p className="mt-2 text-[14px] leading-6 text-ink-soft whitespace-pre-line" dir="auto">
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

      {toast && <p className="fixed inset-x-0 bottom-32 z-[80] mx-auto w-fit rounded-full bg-ink px-4 py-2 text-xs text-white">{toast}</p>}
    </PodScreen>
  );
}
