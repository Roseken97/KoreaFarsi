"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CoverMedia } from "@/components/media/CoverMedia";
import { useMusic } from "@/components/music/MusicProvider";
import { PlayGlyph, ShuffleGlyph } from "@/components/music/icons";
import { Avatar } from "@/components/ui/Avatar";
import type { AvatarKey } from "@/lib/avatars";
import { formatNumber } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import type { PodcastEpisode, PodcastShow } from "@/lib/podcast/types";
import { BriefcaseI, CapI, FlameI, HangulI, HeartI, LanternI, LayersI, ListI, MicI, PencilI, PlusI, SearchI, StarI, TrashI, BookmarkI } from "./icons";
import { BackButton, CARD, CategoryChips, EpisodeRow, FeaturedCarousel, GRAD, PodScreen, RoundButton, SectionTitle, ShowTile, epTitle, showTitle, totalTime } from "./parts";
import { usePodcast } from "./PodcastProvider";

/** Banner shown when no "Podcast" announcement is active. */
export function PodcastBannerFallback() {
  const { m } = useI18n();
  const t = m.podcast.banner;
  return (
    <div className="absolute inset-0 overflow-hidden bg-[linear-gradient(120deg,var(--mu-deep)_0%,var(--mu-t)_55%,var(--mu-a)_100%)] p-5 text-white">
      <svg viewBox="0 0 400 200" preserveAspectRatio="none" className="absolute inset-0 size-full opacity-60" aria-hidden="true">
        {Array.from({ length: 34 }, (_, i) => {
          // Whole numbers, so the server and the browser draw identical bars (no hydration mismatch).
          const h = Math.round(18 + Math.abs(Math.sin(i * 1.3)) * 60);
          return <rect key={i} x={170 + i * 7} y={100 - Math.round(h / 2)} width="3" height={h} rx="1.5" style={{ fill: "var(--mu-c)" }} opacity={[0.35, 0.5, 0.65][i % 3]} />;
        })}
      </svg>
      <span className="absolute end-5 top-1/2 grid size-20 -translate-y-1/2 place-items-center rounded-[26px] bg-white/15 ring-1 ring-white/30 backdrop-blur-md">
        <MicI size={38} />
      </span>
      <div className="relative max-w-[62%]">
        <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-[11px] font-semibold ring-1 ring-white/25">{t.kicker}</span>
        <p className="mt-2.5 font-display text-[22px] leading-tight font-extrabold">{t.title}</p>
        <p className="mt-1.5 text-[12.5px] leading-5 text-white/85">{t.body}</p>
      </div>
    </div>
  );
}

const CAT_ICONS: Record<string, ReactNode> = {
  all: <LayersI size={24} />,
  education: <CapI size={24} />,
  language: <HangulI size={24} />,
  lifestyle: <HeartI size={24} />,
  culture: <LanternI size={24} />,
  business: <BriefcaseI size={24} />,
};

/** Podcast home (reference): greeting, banner, categories, featured shows, trending, latest episodes, playlists. */
export function PodcastHome({
  name,
  avatar,
  banner,
  openEpisode,
}: {
  name: string | null;
  avatar: { name: string | null; email: string | null; avatarKey: AvatarKey | null; customAvatarUrl: string | null };
  banner: ReactNode;
  openEpisode: string | null;
}) {
  const { m, locale } = useI18n();
  const t = m.podcast;
  const p = usePodcast();
  const router = useRouter();
  const [cat, setCat] = useState("all");
  const [query, setQuery] = useState<string | null>(null);
  const redirected = useRef(false);

  // Old shared links (?ep=id) open the episode page.
  useEffect(() => {
    if (openEpisode && !redirected.current) {
      redirected.current = true;
      router.replace(`/korea-life/podcast/episode/${openEpisode}`);
    }
  }, [openEpisode, router]);

  const inCat = (s: PodcastShow) => cat === "all" || s.category === cat;
  const shows = p.shows.filter(inCat);
  const flagged = shows.filter((s) => s.is_featured);
  const featured = (flagged.length ? flagged : shows).slice(0, 8);
  const mine = [...new Set([...p.saved, ...p.liked])].map((id) => p.byId.get(id)).filter((e): e is PodcastEpisode => !!e).slice(0, 8);
  const trending = [...shows].sort((a, b) => sum(p, b.id) - sum(p, a.id)).slice(0, 10);
  const latest = p.episodes.filter((e) => cat === "all" || (e.show_id && p.showById.get(e.show_id)?.category === cat)).slice(0, 6);
  const categories = ["all", "education", "language", "lifestyle", "culture", "business"].map((k) => ({ key: k, label: t.categories[k as keyof typeof t.categories], icon: CAT_ICONS[k] }));

  const q = (query ?? "").trim().toLowerCase();
  const hits = q
    ? {
        shows: p.shows.filter((s) => [s.title, s.title_en, s.host, ...s.tags].some((x) => x?.toLowerCase().includes(q))),
        episodes: p.episodes.filter((e) => [e.title, e.title_en, e.host, ...e.tags].some((x) => x?.toLowerCase().includes(q))),
      }
    : null;

  function playShow(s: PodcastShow) {
    const eps = p.episodesOf(s.id).filter((e) => !e.locked && e.media_type === "audio");
    if (eps.length) p.playEpisode(eps[0].id, eps.map((e) => e.id));
    else router.push(`/korea-life/podcast/show/${s.id}`);
  }

  return (
    <PodScreen>
      <header className="mb-4 flex items-center gap-3">
        <span className="rounded-full bg-[linear-gradient(140deg,var(--mu-c),var(--mu-c))] p-[3px]">
          <Avatar name={avatar.name} email={avatar.email} avatarKey={avatar.avatarKey} customAvatarUrl={avatar.customAvatarUrl} size={50} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[20px] font-extrabold">{name ? t.greeting.replace("{name}", name) : t.greetingAnon}</p>
          <p className="truncate text-[13px] text-ink-soft">{t.discover}</p>
        </div>
        <RoundButton label={t.search} onClick={() => setQuery((v) => (v === null ? "" : null))} className={query !== null ? "ring-2 ring-(--mu-c)" : ""}>
          <SearchI size={20} />
        </RoundButton>
        <BackButton href="/korea-life" label={t.back} />
      </header>

      {query !== null && (
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.searchPlaceholder}
          className="mb-4 h-12 w-full rounded-full bg-white px-5 text-[15px] shadow-[0_8px_20px_-14px_color-mix(in_srgb,var(--mu-t)_50%,transparent)] ring-1 ring-(--mu-d) outline-none focus:ring-2 focus:ring-(--mu-c)"
          dir="auto"
        />
      )}

      {hits ? (
        <section className="flex flex-col gap-4">
          {hits.shows.length > 0 && (
            <div className="pastel-cycle -mx-4 flex snap-x gap-3 overflow-x-auto overscroll-x-contain px-4 pb-2 [scrollbar-width:none]">
              {hits.shows.map((s) => (
                <ShowTile key={s.id} show={s} count={p.episodesOf(s.id).length} />
              ))}
            </div>
          )}
          <ul className="pastel-cycle flex flex-col gap-2.5">
            {hits.episodes.map((e) => (
              <EpisodeRow key={e.id} ep={e} queue={hits.episodes.map((x) => x.id)} showNumber={false} />
            ))}
          </ul>
          {!hits.shows.length && !hits.episodes.length && <p className="py-10 text-center text-sm text-ink-soft">{t.noResults}</p>}
        </section>
      ) : (
        <>
          <section className="mb-6">{banner}</section>

          <section className="mb-6">
            <SectionTitle icon={<MicI size={26} />} title={t.title} />
            <CategoryChips items={categories} active={cat} onChange={setCat} />
          </section>

          {featured.length > 0 && (
            <section className="mb-7">
              <SectionTitle icon={<StarI size={22} />} title={t.featured} />
              <FeaturedCarousel key={cat} shows={featured} onPlay={playShow} />
            </section>
          )}

          {trending.length > 0 && (
            <section className="mb-7">
              <SectionTitle icon={<FlameI size={22} />} title={t.trending} />
              <div className="pastel-cycle -mx-4 flex snap-x gap-3 overflow-x-auto overscroll-x-contain px-4 pb-2 [scrollbar-width:none]">
                {trending.map((s) => (
                  <ShowTile key={s.id} show={s} count={p.episodesOf(s.id).length} />
                ))}
              </div>
            </section>
          )}

          {latest.length > 0 && (
            <section className="mb-7">
              <SectionTitle icon={<ListI size={22} />} title={t.latest} href="/korea-life/podcast/library" seeAll={t.library} />
              <ul className="pastel-cycle flex flex-col gap-2.5">
                {latest.map((e) => (
                  <EpisodeRow key={e.id} ep={e} queue={latest.map((x) => x.id)} showNumber={false} />
                ))}
              </ul>
            </section>
          )}

          <section className="mb-7">
            <SectionTitle icon={<BookmarkI size={22} />} title={m.shelves.myEpisodes} href="/korea-life/podcast/library" seeAll={t.library} />
            {mine.length > 0 ? (
              <ul className="pastel-cycle flex flex-col gap-2.5">
                {mine.map((e) => (
                  <EpisodeRow key={e.id} ep={e} queue={mine.map((x) => x.id)} showNumber={false} />
                ))}
              </ul>
            ) : (
              <p className="rounded-2xl bg-white/70 px-4 py-3 text-[13px] text-ink-soft">{m.shelves.myEmptyEpisodes}</p>
            )}
          </section>

          {p.playlists.length > 0 && (
            <section>
              <SectionTitle title={t.suggested} href="/korea-life/podcast/library" seeAll={t.library} />
              <ul className="pastel-cycle flex flex-col gap-2.5">
                {p.playlists.map((pl) => (
                  <PlaylistRow key={pl.id} href={`/korea-life/podcast/playlist/${pl.id}`} title={locale === "en" ? pl.title_en || pl.title : pl.title} count={pl.episode_ids.length} cover={pl.cover_url} coverVideo={pl.cover_video_url} />
                ))}
              </ul>
            </section>
          )}

          {p.shows.length === 0 && p.episodes.length === 0 && <p className={`mt-4 p-8 text-center text-sm text-ink-soft ${CARD}`}>{t.empty}</p>}
        </>
      )}
    </PodScreen>
  );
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
