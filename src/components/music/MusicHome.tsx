"use client";

import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { HaruPage,HaruHero,HaruCategories,HaruShelf,HaruGrid,HaruMedia,HaruShortcut } from "@/components/haru-approved/ApprovedHaru";
import type { AvatarKey } from "@/lib/avatars";
import { CoverMedia } from "@/components/media/CoverMedia";
import { useI18n } from "@/lib/i18n/client";
import type { MusicPlaylist, MusicTrack } from "@/lib/music/types";
import { useMusic } from "./MusicProvider";
import { PlayGlyph } from "./icons";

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

export function MusicHome({ banner, autoPlay }: {
  name:string|null;
  avatar:{ name:string|null; email:string|null; avatarKey:AvatarKey|null; customAvatarUrl:string|null };
  banner?:ReactNode;
  autoPlay:string|null;
}) {
  const {m,locale}=useI18n();const t=m.music;const s=useMusic();const router=useRouter();
  const all=s.tracks.map(x=>x.id);
  const flagged=s.tracks.filter(x=>x.is_trending);
  const trending=(flagged.length?flagged:s.tracks).slice(0,12);
  const mine=s.favorites.map(id=>s.byId.get(id)).filter((x):x is MusicTrack=>!!x).slice(0,12);
  const started=useRef(false);
  useEffect(()=>{
    if(!autoPlay||started.current||!s.byId.has(autoPlay))return;
    started.current=true;s.play(autoPlay,all);s.openPlayer(true);
  },[autoPlay,all,s]);
  const play=(track:MusicTrack,queue:MusicTrack[])=>{if(s.current?.id===track.id)s.openPlayer(true);else s.play(track.id,queue.map(x=>x.id));};
  const cards=(tracks:MusicTrack[])=><HaruGrid>{tracks.map((track,index)=><HaruMedia section="music" key={track.id} title={track.title} subtitle={track.artist} image={track.cover_url} video={track.cover_video_url} index={index} playing={s.current?.id===track.id&&s.playing} onClick={()=>play(track,tracks)}/>)}</HaruGrid>;
  return <HaruPage section="music">
    {banner??<HaruHero section="music" onPlay={all.length?()=>s.play(all[0],all):undefined}/>}
    <HaruCategories section="music" onChange={k=>{if(k==="radio"){if(all.length)s.play(all[Math.floor(Math.random()*all.length)],all,true);}else router.push(`/korea-life/music/browse?by=${k}`);}}/>
    <HaruShelf section="music" index={1} href="/korea-life/music/browse?by=all" empty={t.empty}>{trending.length?cards(trending):undefined}</HaruShelf>
    <HaruShelf section="music" index={2} empty={m.shelves.myEmptySongs}>{mine.length?cards(mine):undefined}</HaruShelf>
    <HaruShelf section="music" index={3} href="/korea-life/music/playlist/favorites">
      <HaruShortcut section="music" index={0} href="/korea-life/music/playlist/favorites" full/>
      {s.playlists.length>0&&<HaruGrid>{s.playlists.map((p,index)=><HaruMedia section="music" key={p.id} href={`/korea-life/music/playlist/${p.id}`} title={playlistTitle(p,locale)} subtitle={t.songs.replace("{n}",String(p.track_ids.filter(id=>s.byId.has(id)).length))} image={p.cover_url} video={p.cover_video_url} index={index}/>)}</HaruGrid>}
    </HaruShelf>
  </HaruPage>;
}
