"use client";

import { useEffect, useRef, useState } from "react";
import { HeartGlyph, PlayGlyph, ShuffleGlyph } from "@/components/music/icons";
import { useMusic } from "@/components/music/MusicProvider";
import { formatNumber } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import type { PodcastEpisode } from "@/lib/podcast/types";
import { Coverflow, EpisodeRow, GlassBack, PlaylistTile, PodcastScreen, SectionHead, epDescription, minutes } from "./parts";
import { usePodcast } from "./PodcastProvider";

/** Podcast home: Spotify-style cover flow of featured episodes, playlists, and every episode. */
export function PodcastHome({ openEpisode }: { openEpisode: string | null }) {
  const { m, locale } = useI18n();
  const t = m.podcast;
  const p = usePodcast();
  const flagged = p.episodes.filter((e) => e.is_featured);
  const featured = (flagged.length >= 3 ? flagged : p.episodes).slice(0, 9);
  const [active, setActive] = useState(Math.min(1, Math.max(0, featured.length - 1)));
  const center = featured[active];
  const count = (n: number) => t.count.replace("{n}", formatNumber(n, locale));
  const opened = useRef(false);

  // Shared links (?ep=id) open that episode's card.
  useEffect(() => {
    if (!openEpisode || opened.current || !p.byId.has(openEpisode)) return;
    opened.current = true;
    p.openCard(openEpisode);
  }, [openEpisode, p]);

  return (
    <PodcastScreen>
      <header className="mb-4 flex items-center gap-3">
        <GlassBack href="/korea-life" label={t.back} />
        <div className="min-w-0">
          <h1 className="font-display text-[24px] leading-tight font-extrabold">{t.title}</h1>
          <p className="truncate text-[13px] text-white/70">{t.subtitle}</p>
        </div>
      </header>

      {featured.length === 0 ? (
        <p className="mt-16 rounded-[24px] border border-white/20 bg-white/10 p-8 text-center text-sm text-white/75">{t.empty}</p>
      ) : (
        <>
          <Coverflow items={featured} active={active} onActive={setActive} onOpen={p.openCard} />
          {center && (
            <p className="mx-auto -mt-1 mb-7 line-clamp-2 max-w-[300px] text-center text-[13.5px] leading-6 text-white/85" dir="auto">
              {epDescription(center, locale) || [center.host, minutes(center.duration_seconds, locale, t.minutes)].filter(Boolean).join(" · ")}
            </p>
          )}
        </>
      )}

      <section className="mb-7">
        <SectionHead title={t.playlists} />
        <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
          <PlaylistTile href="/korea-life/podcast/playlist/saved" title={t.saved} count={count(p.saved.filter((id) => p.byId.has(id)).length)} cover={null} icon={<HeartGlyph size={20} filled />} />
          {p.playlists.map((pl) => (
            <PlaylistTile
              key={pl.id}
              href={`/korea-life/podcast/playlist/${pl.id}`}
              title={locale === "en" ? pl.title_en || pl.title : pl.title}
              count={count(pl.episode_ids.filter((id) => p.byId.has(id)).length)}
              cover={pl.cover_url}
              coverVideo={pl.cover_video_url}
            />
          ))}
        </div>
      </section>

      {p.episodes.length > 0 && (
        <section>
          <SectionHead title={t.episodes} />
          <EpisodeList episodes={p.episodes} />
        </section>
      )}
    </PodcastScreen>
  );
}

function EpisodeList({ episodes }: { episodes: PodcastEpisode[] }) {
  const ids = episodes.map((e) => e.id);
  return (
    <ul className="flex flex-col gap-2.5">
      {episodes.map((e) => (
        <EpisodeRow key={e.id} ep={e} queue={ids} />
      ))}
    </ul>
  );
}

/** One playlist, or "saved" (the learner's own saves). */
export function PodcastPlaylistView({ id }: { id: string }) {
  const { m, locale } = useI18n();
  const t = m.podcast;
  const p = usePodcast();
  const music = useMusic();
  const list = id === "saved" ? null : p.playlists.find((x) => x.id === id);
  const ids = id === "saved" ? p.saved : (list?.episode_ids ?? []);
  const episodes = ids.map((x) => p.byId.get(x)).filter((x): x is PodcastEpisode => !!x);
  const playable = episodes.filter((e) => !e.locked).map((e) => e.id);
  const title = id === "saved" ? t.saved : list ? (locale === "en" ? list.title_en || list.title : list.title) : t.playlists;

  return (
    <PodcastScreen>
      <header className="mb-5 flex items-center gap-3">
        <GlassBack href="/korea-life/podcast" label={t.backToPodcast} />
        <div className="min-w-0">
          <h1 className="truncate font-display text-[22px] font-extrabold" dir="auto">
            {title}
          </h1>
          <p className="text-[13px] text-white/65">{t.count.replace("{n}", formatNumber(episodes.length, locale))}</p>
        </div>
      </header>
      {playable.length > 0 && (
        <div className="mb-5 flex gap-2.5">
          <button type="button" onClick={() => music.play(playable[0], playable, false)} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-white font-bold text-[#3b2f7a] active:scale-[0.98]">
            <PlayGlyph size={18} />
            {t.play}
          </button>
          <button
            type="button"
            onClick={() => music.play(playable[Math.floor(Math.random() * playable.length)], playable, true)}
            className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full border border-white/30 bg-white/12 font-bold backdrop-blur-md active:scale-[0.98]"
          >
            <ShuffleGlyph size={18} />
            {m.music.shuffle}
          </button>
        </div>
      )}
      {episodes.length ? <EpisodeList episodes={episodes} /> : <p className="mt-10 text-center text-sm text-white/70">{t.empty}</p>}
    </PodcastScreen>
  );
}
