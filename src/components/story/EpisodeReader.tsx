"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useMusic } from "@/components/music/MusicProvider";
import { PauseGlyph, PlayGlyph } from "@/components/music/icons";
import { BackButton, CARD, PodScreen, RoundButton } from "@/components/podcast/parts";
import { getStoryEpisodePages } from "@/lib/story/actions";
import { formatNumber } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import type { StoryEpisodePage, StoryPage } from "@/lib/story/types";
import { PageFlip, episodeHref } from "./StoryViews";
import { useStory } from "./StoryProvider";
import { mediaFallback } from "@/components/media/mediaFallback";

const COPY = {
  fa: { loading: "در حال بارگذاری…", failed: "این اپیزود باز نشد. وارد حساب شو یا بعداً دوباره امتحان کن.", empty: "این اپیزود هنوز صفحه‌ای ندارد.", page: "صفحه {n} از {total}", auto: "ورق‌زدن خودکار", prev: "قبلی", next: "بعدی", play: "پخش", pause: "توقف", nextEp: "اپیزود بعدی", done: "اپیزود تمام شد", back: "بازگشت به کتاب", episode: "اپیزود {n}", noVoice: "این صفحه صدا ندارد", again: "از اول" },
  en: { loading: "Loading…", failed: "This episode didn't open. Sign in or try again later.", empty: "This episode has no pages yet.", page: "Page {n} of {total}", auto: "Auto turn", prev: "Previous", next: "Next", play: "Play", pause: "Pause", nextEp: "Next episode", done: "Episode finished", back: "Back to the book", episode: "Episode {n}", noVoice: "This page has no voice", again: "From the start" },
};

/** Reads one episode: short pages, each with its own voice. The page turns when its voice ends. */
export function StoryEpisodeReader({ episodeId }: { episodeId: string }) {
  const { locale } = useI18n();
  const c = locale === "en" ? COPY.en : COPY.fa;
  const s = useStory();
  const music = useMusic();
  const ep = s.episodeById.get(episodeId);
  const chapter = ep ? s.chapterById.get(ep.chapter_id) : undefined;
  const book = chapter ? s.bookById.get(chapter.book_id) : undefined;
  const sibling = ep ? s.episodesOf(ep.chapter_id) : [];
  const next = ep ? sibling[sibling.findIndex((x) => x.id === ep.id) + 1] : undefined;
  const saved = book ? s.progressOf(book.id) : undefined;

  const [pages, setPages] = useState<StoryEpisodePage[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [index, setIndex] = useState(() => (saved?.episode_id === episodeId ? (saved.page_index ?? 0) : 0));
  const [playing, setPlaying] = useState(false);
  const [auto, setAuto] = useState(true);
  const [finished, setFinished] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const want = useRef(false);

  useEffect(() => {
    let alive = true;
    void getStoryEpisodePages(episodeId).then((r) => {
      if (!alive) return;
      if (r.ok) setPages(r.pages);
      else setFailed(true);
    });
    return () => {
      alive = false;
    };
  }, [episodeId]);

  const total = pages?.length ?? 0;
  const at = Math.min(index, Math.max(0, total - 1));
  const page = pages?.[at];
  const flipPages: StoryPage[] = (pages ?? []).map((p, i) => ({ t: i, image: p.image_url }));

  // Only one voice at a time: starting here stops the chapter narration player.
  function play() {
    if (music.playing) music.toggle();
    want.current = true;
    void audio.current?.play().catch(() => setPlaying(false));
  }
  function pause() {
    want.current = false;
    audio.current?.pause();
  }
  function go(i: number) {
    if (!total) return;
    const n = Math.max(0, Math.min(total - 1, i));
    setFinished(false);
    setIndex(n);
    if (book && chapter) s.saveEpisodeProgress(book.id, chapter.id, episodeId, n);
  }

  // A new page starts its own voice when the learner was listening.
  useEffect(() => {
    if (want.current) void audio.current?.play().catch(() => setPlaying(false));
  }, [at, page?.audio_url]);

  function onEnded() {
    if (!auto) return setPlaying(false);
    if (at < total - 1) window.setTimeout(() => go(at + 1), 500);
    else {
      want.current = false;
      setPlaying(false);
      setFinished(true);
    }
  }

  if (!ep || !chapter || !book) return <PodScreen><p className={`mt-10 p-8 text-center text-sm text-ink-soft ${CARD}`}>{c.failed}</p></PodScreen>;
  const title = (locale === "en" ? ep.title : ep.title_fa || ep.title) || c.episode.replace("{n}", formatNumber(ep.number, locale));

  return (
    <PodScreen>
      <header className="mb-4 flex items-center gap-3">
        <BackButton href={`/korea-life/story/book/${book.id}`} label={c.back} />
        <div className="min-w-0 flex-1">
          <p lang="ko" className="truncate font-display text-[18px] font-extrabold">{book.title}</p>
          <p className="truncate text-[12.5px] text-ink-soft" dir="auto">{title}</p>
        </div>
      </header>

      {failed && <p className={`p-6 text-center text-sm text-ink-soft ${CARD}`}>{c.failed}</p>}
      {!failed && !pages && <p className="py-10 text-center text-sm text-ink-soft">{c.loading}</p>}
      {pages && total === 0 && <p className={`p-6 text-center text-sm text-ink-soft ${CARD}`}>{c.empty}</p>}

      {page && (
        <div className="flex flex-col gap-4">
          <PageFlip pages={flipPages} index={at} onSwipe={(d) => go(at + (locale === "en" ? d : -d))} />

          <section className={`flex flex-col gap-2 p-5 text-center ${CARD}`}>
            {page.text_ko && <p lang="ko" className="font-display text-[22px] leading-9 font-extrabold whitespace-pre-line">{page.text_ko}</p>}
            {page.text_fa && <p className="text-[15px] leading-7 text-ink-soft whitespace-pre-line" dir="auto">{page.text_fa}</p>}
            {!page.audio_url && <p className="text-[12px] text-ink-faint">{c.noVoice}</p>}
          </section>

          <audio ref={audio} src={page.audio_url ?? undefined} onError={mediaFallback} preload="auto" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={onEnded} />

          <div className="flex items-center justify-between gap-3">
            <RoundButton label={c.prev} onClick={() => go(at - 1)} className={at === 0 ? "opacity-35" : ""}>
              <span className="text-[18px] rtl:rotate-180">‹</span>
            </RoundButton>
            <button type="button" aria-label={playing ? c.pause : c.play} onClick={() => (playing ? pause() : play())} disabled={!page.audio_url} className="grid size-16 place-items-center rounded-full bg-(--mu-a) text-white shadow-[0_14px_28px_-12px_var(--mu-a)] transition active:scale-95 disabled:opacity-40">
              {playing ? <PauseGlyph size={26} /> : <PlayGlyph size={26} className="translate-x-[2px]" />}
            </button>
            <RoundButton label={c.next} onClick={() => go(at + 1)} className={at >= total - 1 ? "opacity-35" : ""}>
              <span className="text-[18px] rtl:rotate-180">›</span>
            </RoundButton>
          </div>

          <div className="flex items-center justify-between text-[12.5px] text-ink-soft">
            <span>{c.page.replace("{n}", formatNumber(at + 1, locale)).replace("{total}", formatNumber(total, locale))}</span>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
              {c.auto}
            </label>
          </div>
          <span className="block h-1.5 overflow-hidden rounded-full bg-(--mu-d)">
            <span className="block h-full rounded-full bg-(--mu-a) transition-all" style={{ width: `${((at + 1) / total) * 100}%` }} />
          </span>

          {finished && (
            <section className={`flex flex-col items-center gap-3 p-5 text-center ${CARD}`}>
              <p className="font-display text-[18px] font-extrabold">{c.done}</p>
              <div className="flex gap-2">
                <button type="button" onClick={() => go(0)} className="rounded-full bg-(--mu-d) px-5 py-2 text-[14px] font-bold">{c.again}</button>
                {next && <Link href={episodeHref(next.id)} className="rounded-full bg-(--mu-a) px-5 py-2 text-[14px] font-bold text-white">{c.nextEp}</Link>}
              </div>
            </section>
          )}
        </div>
      )}
    </PodScreen>
  );
}
