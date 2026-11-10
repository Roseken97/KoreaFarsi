"use client";

import Link from "next/link";
import { formatTime } from "@/lib/music/lyrics";
import { CoverMedia } from "@/components/media/CoverMedia";
import { useI18n } from "@/lib/i18n/client";
import type { MusicBrowse, MusicTrack } from "@/lib/music/types";
import { useMusic } from "./MusicProvider";
import { BackButton, MusicScreen, playlistTitle } from "./MusicHome";
import { HeartGlyph, PlayGlyph, ShuffleGlyph } from "./icons";

function TrackRow({ track, queue }: { track: MusicTrack; queue: string[] }) {
  const { m } = useI18n();
  const s = useMusic();
  const on = s.current?.id === track.id;
  const fav = s.favorites.includes(track.id);
  return (
    <li className={`flex items-center gap-3 rounded-[20px] p-2 pe-1 transition ${on ? "bg-white shadow-[0_10px_24px_-16px_color-mix(in_srgb,_var(--mu-a)_60%,_transparent)]" : ""}`}>
      <button type="button" onClick={() => (on ? s.openPlayer(true) : s.play(track.id, queue))} className="flex min-w-0 flex-1 items-center gap-3 text-start">
        <span className="relative size-[54px] shrink-0 overflow-hidden rounded-[15px] bg-[linear-gradient(140deg,#c9b3ff,#ff9cc9)]">
          <CoverMedia image={track.cover_url} video={track.cover_video_url} sizes="54px" still />
          {on && (
            <span className="absolute inset-0 grid place-items-center bg-black/30">
              <span className="flex h-4 items-end gap-[2px]">
                {[0.6, 1, 0.7].map((h, i) => (
                  <span key={i} className={`w-[3px] rounded-full bg-white ${s.playing ? "animate-[kf-wave_0.9s_ease-in-out_infinite]" : ""}`} style={{ height: `${h * 100}%`, animationDelay: `${i * 0.12}s` }} />
                ))}
              </span>
            </span>
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className={`block truncate text-[15px] font-bold ${on ? "text-(--mu-t)" : "text-ink"}`} dir="auto">
            {track.title}
          </span>
          <span className="block truncate text-[12.5px] text-ink-soft" dir="auto">
            {[track.artist, track.genre].filter(Boolean).join(" · ")}
          </span>
        </span>
        {track.duration_seconds ? <span className="shrink-0 text-xs text-ink-faint tabular-nums">{formatTime(track.duration_seconds)}</span> : null}
      </button>
      <button
        type="button"
        onClick={() => s.toggleFavorite(track.id)}
        aria-label={fav ? m.music.removeFavorite : m.music.addFavorite}
        aria-pressed={fav}
        className={`grid size-10 shrink-0 place-items-center rounded-full ${fav ? "text-(--mu-a)" : "text-ink-faint"}`}
      >
        <HeartGlyph size={19} filled={fav} />
      </button>
    </li>
  );
}

function TrackList({ tracks }: { tracks: MusicTrack[] }) {
  const ids = tracks.map((t) => t.id);
  return (
    <ul className="flex flex-col gap-1">
      {tracks.map((t) => (
        <TrackRow key={t.id} track={t} queue={ids} />
      ))}
    </ul>
  );
}

function PlayAll({ tracks }: { tracks: MusicTrack[] }) {
  const { m } = useI18n();
  const s = useMusic();
  if (!tracks.length) return null;
  const ids = tracks.map((t) => t.id);
  return (
    <div className="mb-5 flex gap-2.5">
      <button
        type="button"
        onClick={() => {
          s.play(ids[0], ids, false);
        }}
        className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[linear-gradient(160deg,var(--mu-b),var(--mu-a))] font-bold text-white shadow-[0_12px_24px_-10px_color-mix(in_srgb,_var(--mu-a)_75%,_transparent)] active:scale-[0.98]"
      >
        <PlayGlyph size={18} />
        {m.music.play}
      </button>
      <button
        type="button"
        onClick={() => {
          s.play(ids[Math.floor(Math.random() * ids.length)], ids, true);
        }}
        className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-white font-bold text-ink shadow-[0_10px_22px_-14px_rgba(80,40,140,0.5)] ring-1 ring-[#f0e6f4] active:scale-[0.98]"
      >
        <ShuffleGlyph size={18} />
        {m.music.shuffle}
      </button>
    </div>
  );
}

function Header({ title, back, sub }: { title: string; back: string; sub?: string }) {
  const { m } = useI18n();
  return (
    <header className="mb-5 flex items-center gap-3">
      <BackButton href={back} label={m.music.back} />
      <div className="min-w-0">
        <h1 className="truncate font-display text-[22px] font-extrabold text-ink" dir="auto">
          {title}
        </h1>
        {sub && <p className="text-[13px] text-ink-soft">{sub}</p>}
      </div>
    </header>
  );
}

/** All songs, or songs grouped by artist / genre / mood with a chip row to narrow to one. */
export function MusicBrowseView({ by, value }: { by: MusicBrowse; value: string | null }) {
  const { m } = useI18n();
  const t = m.music;
  const s = useMusic();
  const songs = (n: number) => t.songs.replace("{n}", String(n));

  if (by === "all") {
    return (
      <MusicScreen>
        <Header title={t.categories.all} back="/korea-life/music" sub={songs(s.tracks.length)} />
        <PlayAll tracks={s.tracks} />
        {s.tracks.length ? <TrackList tracks={s.tracks} /> : <p className="text-center text-sm text-ink-soft">{t.empty}</p>}
      </MusicScreen>
    );
  }

  const keyOf = (tr: MusicTrack) => (tr[by] ?? "").trim() || t.other;
  const groups = new Map<string, MusicTrack[]>();
  for (const tr of s.tracks) groups.set(keyOf(tr), [...(groups.get(keyOf(tr)) ?? []), tr]);
  const names = [...groups.keys()].sort((a, b) => (a === t.other ? 1 : b === t.other ? -1 : a.localeCompare(b)));
  const selected = value && groups.has(value) ? value : null;
  const chip = (active: boolean) =>
    `shrink-0 rounded-full px-4 py-2 text-[13px] font-semibold transition ${active ? "bg-[linear-gradient(160deg,var(--mu-b),var(--mu-a))] text-white shadow-[0_8px_18px_-8px_color-mix(in_srgb,_var(--mu-a)_70%,_transparent)]" : "bg-white text-ink-soft ring-1 ring-[#efe6f3]"}`;

  return (
    <MusicScreen>
      <Header title={t.categories[by]} back="/korea-life/music" />
      <nav className="-mx-4 mb-5 flex gap-2 overflow-x-auto overscroll-x-contain px-4 pb-1 [scrollbar-width:none]">
        <Link href={`/korea-life/music/browse?by=${by}`} className={chip(!selected)}>
          {t.categories.all}
        </Link>
        {names.map((n) => (
          <Link key={n} href={`/korea-life/music/browse?by=${by}&v=${encodeURIComponent(n)}`} className={chip(selected === n)} dir="auto">
            {n}
          </Link>
        ))}
      </nav>
      {s.tracks.length === 0 && <p className="text-center text-sm text-ink-soft">{t.empty}</p>}
      {selected ? (
        <>
          <PlayAll tracks={groups.get(selected)!} />
          <TrackList tracks={groups.get(selected)!} />
        </>
      ) : (
        <div className="flex flex-col gap-6">
          {names.map((n) => (
            <section key={n}>
              <h2 className="mb-2 flex items-baseline justify-between px-1">
                <span className="font-display text-[17px] font-bold text-ink" dir="auto">
                  {n}
                </span>
                <span className="text-xs text-ink-faint">{songs(groups.get(n)!.length)}</span>
              </h2>
              <TrackList tracks={groups.get(n)!} />
            </section>
          ))}
        </div>
      )}
    </MusicScreen>
  );
}

/** One playlist (or "favorites", the learner's own hearts). */
export function MusicPlaylistView({ id }: { id: string }) {
  const { m, locale } = useI18n();
  const t = m.music;
  const s = useMusic();
  const playlist = id === "favorites" ? null : s.playlists.find((p) => p.id === id);
  const ids = id === "favorites" ? s.favorites : (playlist?.track_ids ?? []);
  const tracks = ids.map((x) => s.byId.get(x)).filter((x): x is MusicTrack => !!x);
  const title = id === "favorites" ? t.favorites : playlist ? playlistTitle(playlist, locale) : t.playlists;

  return (
    <MusicScreen>
      <Header title={title} back="/korea-life/music" sub={t.songs.replace("{n}", String(tracks.length))} />
      {(playlist?.cover_url || playlist?.cover_video_url) && (
        <div className="relative mb-5 aspect-[2/1] overflow-hidden rounded-[24px] shadow-[0_18px_36px_-18px_rgba(80,40,140,0.6)]">
          <CoverMedia image={playlist.cover_url} video={playlist.cover_video_url} sizes="420px" />
        </div>
      )}
      <PlayAll tracks={tracks} />
      {tracks.length ? <TrackList tracks={tracks} /> : <p className="mt-6 text-center text-sm text-ink-soft">{t.empty}</p>}
    </MusicScreen>
  );
}
