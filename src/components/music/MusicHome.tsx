"use client";

import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { Avatar } from "@/components/ui/Avatar";
import type { AvatarKey } from "@/lib/avatars";
import { CoverMedia } from "@/components/media/CoverMedia";
import { useI18n } from "@/lib/i18n/client";
import type { MusicPlaylist, MusicTrack } from "@/lib/music/types";
import { useMusic } from "./MusicProvider";
import { RhythmHalo } from "./RhythmHalo";
import { AllMusicArt, ArtistArt, GenreArt, HeartGlyph, MoodArt, PlayGlyph, RadioArt } from "./icons";

/** Light lavender-pink page that reaches the edges of the app shell. */
export function MusicScreen({ children }: { children: ReactNode }) {
  return <div className="-mx-4 -mt-6 min-h-dvh overflow-x-clip bg-[radial-gradient(120%_50%_at_50%_0%,var(--mu-e)_0%,#faf7ff_55%,#ffffff_100%)] px-4 pt-5 pb-40">{children}</div>;
}

export function BackButton({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} aria-label={label} className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-ink shadow-[0_6px_16px_-8px_rgba(80,40,120,0.35)] transition active:scale-95">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="rtl:-scale-x-100" aria-hidden="true">
        <path d="M15 6l-6 6 6 6" />
      </svg>
    </Link>
  );
}

export function SectionTitle({ icon, title, href, seeAll }: { icon: ReactNode; title: string; href?: string; seeAll?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="flex items-center gap-2.5 font-display text-[19px] font-bold text-ink">
        <span className="text-(--mu-a)">{icon}</span>
        {title}
      </h2>
      {href && seeAll && (
        <Link href={href} className="flex items-center gap-0.5 text-[13px] font-medium text-ink-soft">
          {seeAll}
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="rtl:-scale-x-100" aria-hidden="true">
            <path d="m9 6 6 6-6 6" />
          </svg>
        </Link>
      )}
    </div>
  );
}

const BarsIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <rect x="3" y="10" width="4" height="11" rx="1.6" />
    <rect x="10" y="4" width="4" height="17" rx="1.6" />
    <rect x="17" y="8" width="4" height="13" rx="1.6" />
  </svg>
);
const FlameIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12.5 2.5c.6 3.3-1.5 5.1-3 6.8C8 11 7 12.6 7 15a5 5 0 0 0 10 0c0-2-.8-3.4-1.8-4.6-.2 1.3-.9 2.2-1.9 2.6.7-3.4-.2-7.2-.8-10.5z" />
  </svg>
);
const FolderIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h4l2 2.2h7A2.5 2.5 0 0 1 21 9.7v7.8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z" />
  </svg>
);

/** Banner shown when no "Music" announcement is active. */
export function MusicBannerFallback() {
  const { m } = useI18n();
  const t = m.music.banner;
  return (
    <div className="absolute inset-0 overflow-hidden bg-[linear-gradient(120deg,#5b3a8f_0%,#a35bb8_55%,#e89ac4_100%)] p-5 text-white">
      <svg viewBox="0 0 400 200" preserveAspectRatio="none" className="absolute inset-0 size-full opacity-70" aria-hidden="true">
        <path d="M0 140 C80 90 150 190 240 120 S360 60 400 100" fill="none" stroke="#ffd1ea" strokeWidth="2" opacity=".7" />
        <path d="M0 155 C90 110 160 200 250 135 S370 80 400 120" fill="none" stroke="#ffffff" strokeWidth="1.2" opacity=".5" />
        <path d="M0 125 C70 80 140 170 230 105 S350 50 400 85" fill="none" stroke="#f3a6d6" strokeWidth="1" opacity=".6" />
      </svg>
      <span className="absolute end-5 top-1/2 grid size-20 -translate-y-1/2 place-items-center rounded-[26px] bg-white/15 shadow-[0_12px_30px_rgba(40,10,80,0.35)] ring-1 ring-white/30 backdrop-blur-md">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
          <path d="M9 17.5V6.3l10-2v11.2a2.8 2.8 0 1 1-1.6-2.5V7l-6.8 1.4v9.1a2.8 2.8 0 1 1-1.6-2.5z" />
        </svg>
      </span>
      <div className="relative max-w-[62%]">
        <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-[11px] font-semibold ring-1 ring-white/25">{t.kicker}</span>
        <p className="mt-2.5 font-display text-[22px] leading-tight font-extrabold">{t.title}</p>
        <p className="mt-1.5 text-[12.5px] leading-5 text-white/85">{t.body}</p>
      </div>
    </div>
  );
}

function CategoryTile({ label, art, tint, href, onClick }: { label: string; art: ReactNode; tint: string; href?: string; onClick?: () => void }) {
  const cls = `flex flex-col items-center justify-center gap-2 rounded-[20px] py-3.5 shadow-[0_10px_22px_-14px_rgba(90,50,140,0.45),inset_0_1px_0_#fff] ring-1 ring-white transition active:scale-95 ${tint}`;
  const body = (
    <>
      {art}
      <span className="text-[11.5px] font-semibold text-ink">{label}</span>
    </>
  );
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {body}
    </button>
  );
}

export function TrackCard({ track, queue }: { track: MusicTrack; queue: string[] }) {
  const s = useMusic();
  const on = s.current?.id === track.id;
  return (
    <button
      type="button"
      onClick={() => {
        if (on) s.openPlayer(true);
        else s.play(track.id, queue);
      }}
      className="w-[148px] shrink-0 snap-start text-start"
    >
      <span className="relative block aspect-[4/3] overflow-hidden rounded-[16px] bg-[linear-gradient(140deg,#c9b3ff,#ff9cc9)] shadow-[0_12px_24px_-14px_rgba(80,40,140,0.6)]">
        <CoverMedia image={track.cover_url} video={track.cover_video_url} sizes="148px" />
        <span className="absolute end-2 bottom-2 grid size-8 place-items-center rounded-full bg-black/35 text-white ring-2 ring-white/90 backdrop-blur-sm">
          {on && s.playing ? (
            <span className="flex h-3 items-end gap-[2px]">
              {[0.6, 1, 0.7].map((h, i) => (
                <span key={i} className="w-[2.5px] animate-[kf-wave_0.9s_ease-in-out_infinite] rounded-full bg-white" style={{ height: `${h * 100}%`, animationDelay: `${i * 0.12}s` }} />
              ))}
            </span>
          ) : (
            <PlayGlyph size={13} className="translate-x-[1px]" />
          )}
        </span>
      </span>
      <span className={`mt-2 block truncate text-[14px] font-bold ${on ? "text-(--mu-t)" : "text-ink"}`} dir="auto">
        {track.title}
      </span>
      <span className="block truncate text-[12px] text-ink-soft" dir="auto">
        {track.artist}
      </span>
    </button>
  );
}

export function PlaylistCard({ href, title, count, cover, coverVideo, icon }: { href: string; title: string; count: string; cover: string | null; coverVideo?: string | null; icon: ReactNode }) {
  return (
    <Link href={href} className="w-[148px] shrink-0 snap-start">
      <span className="relative block pt-3">
        <span className="absolute inset-x-4 top-0 h-6 rounded-t-[16px] bg-[#8d79c9]/45" aria-hidden="true" />
        <span className="absolute inset-x-2 top-1.5 h-6 rounded-t-[16px] bg-[#7563b8]/60" aria-hidden="true" />
        <span className="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-[16px] bg-[linear-gradient(150deg,#ffc1dd,#b9a4ff_60%,#7d6bd6)] shadow-[0_12px_22px_-12px_rgba(80,40,140,0.55)]">
          <CoverMedia image={cover} video={coverVideo} sizes="148px" />
          <span className="relative grid size-11 place-items-center rounded-full bg-white/25 text-white ring-1 ring-white/40 backdrop-blur-sm">{icon}</span>
        </span>
      </span>
      <span className="mt-2 block truncate px-1 text-[14px] font-bold text-ink" dir="auto">
        {title}
      </span>
      <span className="block px-1 text-[12px] text-ink-soft">{count}</span>
    </Link>
  );
}

export function playlistTitle(p: MusicPlaylist, locale: string) {
  return locale === "en" ? p.title_en || p.title : p.title;
}

export function MusicHome({
  name,
  avatar,
  banner,
  autoPlay,
}: {
  name: string | null;
  avatar: { name: string | null; email: string | null; avatarKey: AvatarKey | null; customAvatarUrl: string | null };
  banner: ReactNode;
  autoPlay: string | null;
}) {
  const { m, locale } = useI18n();
  const t = m.music;
  const s = useMusic();
  const all = s.tracks.map((x) => x.id);
  const flagged = s.tracks.filter((x) => x.is_trending);
  const trending = (flagged.length ? flagged : s.tracks).slice(0, 12);
  const mine = s.favorites.map((id) => s.byId.get(id)).filter((x): x is MusicTrack => !!x).slice(0, 12);
  const songs = (n: number) => t.songs.replace("{n}", String(n));
  const started = useRef(false);

  // Shared links (?play=id) open that song in the player.
  useEffect(() => {
    if (!autoPlay || started.current || !s.byId.has(autoPlay)) return;
    started.current = true;
    s.play(autoPlay, all);
    s.openPlayer(true);
  }, [autoPlay, all, s]);

  return (
    <MusicScreen>
      {/* Greeting */}
      <header className="mb-5 flex items-center gap-3">
        <RhythmHalo size={52} ring={3} aura={1.55}>
          <Avatar name={avatar.name} email={avatar.email} avatarKey={avatar.avatarKey} customAvatarUrl={avatar.customAvatarUrl} size={52} className="ring-0!" />
        </RhythmHalo>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[21px] font-extrabold text-ink">{name ? t.greeting.replace("{name}", name) : t.greetingAnon}</p>
          <p className="truncate text-[13px] text-ink-soft">{t.subtitle}</p>
        </div>
        <BackButton href="/korea-life" label={t.back} />
      </header>

      <section className="mb-7">{banner}</section>

      {/* Categories */}
      <section className="mb-7">
        <SectionTitle icon={<BarsIcon />} title={t.categoriesTitle} />
        <div className="grid grid-cols-5 gap-2">
          <CategoryTile label={t.categories.all} art={<AllMusicArt />} tint="bg-[linear-gradient(160deg,#fff5fa,#ffe8f3)]" href="/korea-life/music/browse?by=all" />
          <CategoryTile label={t.categories.artist} art={<ArtistArt />} tint="bg-[linear-gradient(160deg,#faf6ff,#efe6ff)]" href="/korea-life/music/browse?by=artist" />
          <CategoryTile
            label={t.categories.radio}
            art={<RadioArt />}
            tint="bg-[linear-gradient(160deg,#f8f4ff,#ece2ff)]"
            onClick={() => {
              if (!all.length) return;
              s.play(all[Math.floor(Math.random() * all.length)], all, true);
            }}
          />
          <CategoryTile label={t.categories.genre} art={<GenreArt />} tint="bg-[linear-gradient(160deg,#fff7f3,#ffe9e3)]" href="/korea-life/music/browse?by=genre" />
          <CategoryTile label={t.categories.mood} art={<MoodArt />} tint="bg-[linear-gradient(160deg,#f4fffb,#e3f7f1)]" href="/korea-life/music/browse?by=mood" />
        </div>
      </section>

      {s.tracks.length === 0 ? (
        <p className="rounded-[22px] border border-dashed border-[#e9d7ef] bg-white/70 p-6 text-center text-sm text-ink-soft">{t.empty}</p>
      ) : (
        <section className="mb-7">
          <SectionTitle icon={<FlameIcon />} title={t.trending} href="/korea-life/music/browse?by=all" seeAll={t.seeAll} />
          <div className="-mx-4 flex snap-x gap-3 overflow-x-auto overscroll-x-contain px-4 pb-2 [scrollbar-width:none]">
            {trending.map((track) => (
              <TrackCard key={track.id} track={track} queue={trending.map((x) => x.id)} />
            ))}
          </div>
        </section>
      )}

      <section className="mb-7">
        <SectionTitle icon={<HeartGlyph size={20} filled />} title={m.shelves.mySongs} href="/korea-life/music/playlist/favorites" seeAll={t.seeAll} />
        {mine.length > 0 ? (
          <div className="-mx-4 flex snap-x gap-3 overflow-x-auto overscroll-x-contain px-4 pb-2 [scrollbar-width:none]">
            {mine.map((track) => (
              <TrackCard key={track.id} track={track} queue={mine.map((x) => x.id)} />
            ))}
          </div>
        ) : (
          <p className="rounded-2xl bg-white/70 px-4 py-3 text-[13px] text-ink-soft">{m.shelves.myEmptySongs}</p>
        )}
      </section>

      {/* Playlists */}
      <section>
        <SectionTitle icon={<FolderIcon />} title={t.playlists} />
        <div className="-mx-4 flex snap-x gap-3 overflow-x-auto overscroll-x-contain px-4 pb-2 [scrollbar-width:none]">
          <PlaylistCard href="/korea-life/music/playlist/favorites" title={t.favorites} count={songs(s.favorites.filter((id) => s.byId.has(id)).length)} cover={null} icon={<HeartGlyph size={22} filled />} />
          {s.playlists.map((p) => (
            <PlaylistCard
              key={p.id}
              href={`/korea-life/music/playlist/${p.id}`}
              title={playlistTitle(p, locale)}
              count={songs(p.track_ids.filter((id) => s.byId.has(id)).length)}
              cover={p.cover_url}
              coverVideo={p.cover_video_url}
              icon={<PlayGlyph size={18} className="translate-x-[1px]" />}
            />
          ))}
        </div>
      </section>
    </MusicScreen>
  );
}
