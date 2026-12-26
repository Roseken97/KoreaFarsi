"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { HaruPage,HaruHero,HaruCategories,HaruShelf,HaruGrid,HaruMedia,HaruShortcut } from "@/components/haru-approved/ApprovedHaru";
import { CoverMedia } from "@/components/media/CoverMedia";
import { useMusic } from "@/components/music/MusicProvider";
import { PlayGlyph, ShuffleGlyph } from "@/components/music/icons";

import type { AvatarKey } from "@/lib/avatars";
import { formatNumber } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import type { PodcastEpisode, PodcastShow } from "@/lib/podcast/types";
import { HeartI, ListI, PencilI, PlusI, TrashI, BookmarkI } from "./icons";
import { BackButton, CARD, EpisodeRow, GRAD, PodScreen, RoundButton, ShowTile, epTitle, showTitle, totalTime } from "./parts";
import { usePodcast } from "./PodcastProvider";

/** Podcast home (reference): greeting, banner, categories, featured shows, trending, latest episodes, playlists. */
/** Approved HaruKorea podcast shell; the real provider supplies all content and access states. */
export function PodcastHome({banner,openEpisode}:{name:string|null;avatar:{name:string|null;email:string|null;avatarKey:AvatarKey|null;customAvatarUrl:string|null};banner?:ReactNode;openEpisode:string|null}) {
  const {m,locale}=useI18n();const t=m.podcast;const p=usePodcast();const router=useRouter();
  const [cat,setCat]=useState("all");const [query,setQuery]=useState<string|null>(null);const redirected=useRef(false);
  useEffect(()=>{if(openEpisode&&!redirected.current){redirected.current=true;router.replace(`/korea-life/podcast/episode/${openEpisode}`);}},[openEpisode,router]);
  const shows=p.shows.filter(s=>cat==="all"||s.category===cat);
  const flagged=shows.filter(s=>s.is_featured);const featured=(flagged.length?flagged:shows).slice(0,8);
  const mine=[...new Set([...p.saved,...p.liked])].map(id=>p.byId.get(id)).filter((e):e is PodcastEpisode=>!!e).slice(0,8);
  const trending=[...shows].sort((a,b)=>sum(p,b.id)-sum(p,a.id)).slice(0,10);
  const latest=p.episodes.filter(e=>cat==="all"||(e.show_id&&p.showById.get(e.show_id)?.category===cat)).slice(0,6);
  const q=(query??"").trim().toLowerCase();
  const hits=q?{shows:p.shows.filter(s=>[s.title,s.title_en,s.host,...s.tags].some(x=>x?.toLowerCase().includes(q))),episodes:p.episodes.filter(e=>[e.title,e.title_en,e.host,...e.tags].some(x=>x?.toLowerCase().includes(q)))}:null;
  function playShow(show:PodcastShow){const eps=p.episodesOf(show.id).filter(e=>!e.locked&&e.media_type==="audio");if(eps.length)p.playEpisode(eps[0].id,eps.map(e=>e.id));else router.push(`/korea-life/podcast/show/${show.id}`);}
  const showCards=(items:PodcastShow[],play=false)=><HaruGrid>{items.map((s,index)=><HaruMedia section="podcast" key={s.id} title={showTitle(s,locale)} subtitle={s.host} image={s.cover_url} video={s.cover_video_url} index={index} href={`/korea-life/podcast/show/${s.id}`} onClick={play?()=>playShow(s):undefined}/>)}</HaruGrid>;
  const episodeRows=(items:PodcastEpisode[])=><ul className="pastel-cycle flex flex-col gap-2.5 mt-[7px]">{items.map(e=><EpisodeRow key={e.id} ep={e} queue={items.map(x=>x.id)} showNumber={false}/>)}</ul>;
  return <HaruPage section="podcast" search query={query} onQuery={setQuery}>
    {hits?<>{hits.shows.length>0&&showCards(hits.shows)}{hits.episodes.length>0&&episodeRows(hits.episodes)}{!hits.shows.length&&!hits.episodes.length&&<p className="hs-empty">{t.noResults}</p>}</>:<>
      {banner??<HaruHero section="podcast"/>}<HaruCategories section="podcast" active={cat} onChange={setCat}/>
      <HaruShelf section="podcast" index={1} empty={t.empty}>{featured.length?showCards(featured,true):undefined}</HaruShelf>
      <HaruShelf section="podcast" index={2} compact>{trending.length?showCards(trending):undefined}</HaruShelf>
      <HaruShelf section="podcast" index={3} compact href="/korea-life/podcast/library">{latest.length?episodeRows(latest):undefined}</HaruShelf>
      <HaruShelf section="podcast" index={4} empty={m.shelves.myEmptyEpisodes}>{mine.length?episodeRows(mine):undefined}</HaruShelf>
      <HaruShelf section="podcast" index={5} href="/korea-life/podcast/library">
        <HaruShortcut section="podcast" index={0} href="/korea-life/podcast/library" full/>
        {p.playlists.length>0&&<HaruGrid>{p.playlists.map((pl,index)=><HaruMedia section="podcast" key={pl.id} href={`/korea-life/podcast/playlist/${pl.id}`} title={locale==="en"?pl.title_en||pl.title:pl.title} subtitle={formatNumber(pl.episode_ids.length,locale)} image={pl.cover_url} video={pl.cover_video_url} index={index}/>)}</HaruGrid>}
      </HaruShelf>
    </>}
  </HaruPage>;
}

function sum(p: ReturnType<typeof usePodcast>, showId: string) {
  return p.episodesOf(showId).reduce((n, e) => n + p.likesOf(e.id) + p.savesOf(e.id), 0);
}

/* ---------- library (reference: Playlists with tabs) ---------- */

function PlaylistRow({ href, title, count, cover, coverVideo, onDelete }: { href: string; title: string; count: number; cover: string | null; coverVideo?: string | null; onDelete?: () => void }) {
  const { m, locale } = useI18n();
  return (
    <li className={`flex items-center gap-3 p-2 pe-3 ${CARD}`}>
      <Link href={href} className="flex min-w-0 flex-1 items-center gap-3.5">
        <span className="relative grid h-[78px] w-[124px] shrink-0 place-items-center overflow-hidden rounded-[16px] bg-[linear-gradient(140deg,var(--mu-c),var(--mu-b)_60%,var(--mu-a))]">
          <CoverMedia image={cover} video={coverVideo} sizes="104px" still />
          <span className="relative grid size-9 place-items-center rounded-full bg-black/25 text-white ring-2 ring-white/90 backdrop-blur-sm">
            <PlayGlyph size={14} className="translate-x-[1px]" />
          </span>
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[15.5px] font-bold" dir="auto">
            {title}
          </span>
          <span className="mt-0.5 block text-[13px] text-ink-soft">{m.podcast.episodesCount.replace("{n}", formatNumber(count, locale))}</span>
        </span>
      </Link>
      {onDelete && (
        <button type="button" onClick={onDelete} aria-label={m.podcast.deletePlaylist} className="grid size-9 shrink-0 place-items-center rounded-full text-ink-faint hover:text-danger">
          <TrashI size={18} />
        </button>
      )}
    </li>
  );
}

export function PodcastLibrary() {
  const { m, locale } = useI18n();
  const t = m.podcast;
  const p = usePodcast();
  const [tab, setTab] = useState<"mine" | "liked" | "saved" | "followed">("mine");
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const tabs = (["mine", "liked", "saved", "followed"] as const).map((k) => ({ k, label: t.tabsLibrary[k] }));
  const eps = (ids: string[]) => ids.map((id) => p.byId.get(id)).filter((e): e is PodcastEpisode => !!e);

  return (
    <PodScreen>
      <header className="mb-4 flex items-center gap-3">
        <BackButton href="/korea-life/podcast" label={t.backToPodcast} />
        <h1 className="flex flex-1 items-center gap-2 font-display text-[24px] font-extrabold">
          <span className="text-(--mu-a)">
            <ListI size={26} />
          </span>
          {t.library}
        </h1>
        {p.signedIn && (
          <RoundButton label={t.newPlaylist} onClick={() => setCreating((v) => !v)}>
            <PlusI size={20} />
          </RoundButton>
        )}
      </header>

      {creating && (
        <form
          className="mb-4 flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await p.createPlaylist(name)) {
              setName("");
              setCreating(false);
            }
          }}
        >
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder={t.playlistName} maxLength={80} className="h-12 min-w-0 flex-1 rounded-full bg-white px-5 text-[15px] ring-1 ring-(--mu-d) outline-none focus:ring-2 focus:ring-(--mu-c)" dir="auto" />
          <button type="submit" disabled={!name.trim()} className={`h-12 rounded-full px-5 font-bold text-white ${GRAD} disabled:opacity-50`}>
            {t.create}
          </button>
        </form>
      )}

      <nav className="pastel-cycle -mx-4 mb-5 flex gap-2 overflow-x-auto overscroll-x-contain px-4 pb-1 [scrollbar-width:none]">
        {tabs.map(({ k, label }) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`h-11 shrink-0 rounded-full px-5 text-[14px] font-semibold transition ${tab === k ? `${GRAD} text-white shadow-[0_10px_20px_-10px_color-mix(in_srgb,var(--mu-a)_90%,transparent)]` : "bg-(--mu-d) text-ink-soft"}`}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === "mine" && (
        <ul className="pastel-cycle flex flex-col gap-3">
          <PlaylistRow href="/korea-life/podcast/playlist/saved" title={t.savedTitle} count={eps(p.saved).length} cover={null} />
          {p.userPlaylists.map((pl) => (
            <PlaylistRow
              key={pl.id}
              href={`/korea-life/podcast/playlist/${pl.id}`}
              title={pl.title}
              count={eps(pl.episode_ids).length}
              cover={eps(pl.episode_ids)[0]?.cover_url ?? null}
              onDelete={() => confirm(`${t.deletePlaylist}: ${pl.title}?`) && void p.removePlaylist(pl.id)}
            />
          ))}
          {p.playlists.map((pl) => (
            <PlaylistRow key={pl.id} href={`/korea-life/podcast/playlist/${pl.id}`} title={locale === "en" ? pl.title_en || pl.title : pl.title} count={pl.episode_ids.length} cover={pl.cover_url} coverVideo={pl.cover_video_url} />
          ))}
        </ul>
      )}
      {(tab === "liked" || tab === "saved") && (
        <EpisodeList episodes={eps(tab === "liked" ? p.liked : p.saved)} empty={t.emptyList} />
      )}
      {tab === "followed" && (
        <div className="pastel-cycle grid grid-cols-2 gap-3">
          {p.shows
            .filter((s) => p.followed.includes(s.id))
            .map((s) => (
              <ShowTile key={s.id} show={s} count={p.episodesOf(s.id).length} />
            ))}
          {!p.followed.length && <p className="col-span-2 py-10 text-center text-sm text-ink-soft">{t.emptyList}</p>}
        </div>
      )}
    </PodScreen>
  );
}

function EpisodeList({ episodes, empty, onRemove }: { episodes: PodcastEpisode[]; empty: string; onRemove?: (id: string) => void }) {
  if (!episodes.length) return <p className="py-10 text-center text-sm text-ink-soft">{empty}</p>;
  const ids = episodes.map((e) => e.id);
  return (
    <ul className="pastel-cycle flex flex-col gap-2.5">
      {episodes.map((e) => (
        <EpisodeRow key={e.id} ep={e} queue={ids} showNumber={false} onMore={onRemove ? () => onRemove(e.id) : undefined} />
      ))}
    </ul>
  );
}

/* ---------- one playlist (reference: big cover over a soft sky, Play / Shuffle) ---------- */

export function PodcastPlaylistView({ id }: { id: string }) {
  const { m, locale } = useI18n();
  const t = m.podcast;
  const p = usePodcast();
  const music = useMusic();
  const own = p.userPlaylists.find((x) => x.id === id);
  const curated = p.playlists.find((x) => x.id === id);
  const ids = id === "saved" ? p.saved : id === "liked" ? p.liked : (own?.episode_ids ?? curated?.episode_ids ?? []);
  const episodes = ids.map((x) => p.byId.get(x)).filter((e): e is PodcastEpisode => !!e);
  const title = id === "saved" ? t.savedTitle : id === "liked" ? t.likedTitle : own ? own.title : curated ? (locale === "en" ? curated.title_en || curated.title : curated.title) : t.library;
  const cover = curated?.cover_url ?? episodes[0]?.cover_url ?? null;
  const playable = episodes.filter((e) => !e.locked && e.media_type === "audio").map((e) => e.id);
  const seconds = episodes.reduce((n, e) => n + (e.duration_seconds ?? 0), 0);

  return (
    <PodScreen bleed>
      <div className="relative overflow-hidden px-4 pt-5 pb-6">
        <span className="absolute inset-0 scale-125 opacity-70 blur-2xl">
          <CoverMedia image={cover} video={null} sizes="420px" still />
        </span>
        <span className="absolute inset-0 bg-[linear-gradient(180deg,color-mix(in_srgb,var(--mu-t)_55%,transparent),var(--mu-e)_92%)]" />
        <div className="relative flex items-center justify-between">
          <BackButton href="/korea-life/podcast/library" label={t.library} />
          {own && (
            <RoundButton
              label={t.playlistName}
              onClick={() => {
                const next = prompt(t.playlistName, own.title);
                if (next?.trim()) p.renamePlaylist(own.id, next);
              }}
            >
              <PencilI size={18} />
            </RoundButton>
          )}
        </div>
        <div className="relative mx-auto mt-2 grid size-[168px] place-items-center overflow-hidden rounded-[30px] bg-[linear-gradient(150deg,var(--mu-c),var(--mu-b)_55%,var(--mu-a))] shadow-[0_22px_40px_-18px_color-mix(in_srgb,var(--mu-t)_70%,transparent)] ring-4 ring-white/80">
          <CoverMedia image={cover} video={curated?.cover_video_url ?? null} sizes="168px" />
          {!cover && (id === "saved" ? <BookmarkI size={54} className="text-white" filled /> : <HeartI size={54} className="text-white" filled />)}
        </div>
        <h1 className="relative mt-4 text-center font-display text-[26px] font-extrabold" dir="auto">
          {title}
        </h1>
        <p className="relative mt-1 text-center text-[14px] text-ink-soft">
          {t.episodesCount.replace("{n}", formatNumber(episodes.length, locale))} • {totalTime(seconds, locale, t)}
        </p>
      </div>

      <div className="px-4">
        <div className="mb-5 flex gap-2.5">
          <button type="button" disabled={!playable.length} onClick={() => music.play(playable[0], playable, false)} className={`flex h-12 flex-1 items-center justify-center gap-2 rounded-full ${GRAD} font-bold text-white shadow-[0_12px_24px_-12px_color-mix(in_srgb,var(--mu-a)_80%,transparent)] disabled:opacity-50`}>
            <PlayGlyph size={17} />
            {t.play}
          </button>
          <button
            type="button"
            disabled={!playable.length}
            onClick={() => music.play(playable[Math.floor(Math.random() * playable.length)], playable, true)}
            className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-white font-bold shadow-[0_8px_20px_-14px_color-mix(in_srgb,var(--mu-t)_50%,transparent)] ring-1 ring-(--mu-d) disabled:opacity-50"
          >
            <ShuffleGlyph size={17} />
            {t.shuffle}
          </button>
        </div>
        <EpisodeList episodes={episodes} empty={t.emptyList} onRemove={own ? (eid) => p.togglePlaylistEpisode(own.id, eid) : undefined} />
        {own && <p className="mt-3 text-center text-[11.5px] text-ink-faint">⋯ = {t.removeFromPlaylist}</p>}
      </div>
    </PodScreen>
  );
}

export { epTitle, showTitle };
