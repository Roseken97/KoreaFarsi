"use client";

import { useState } from "react";
import { CoverMedia } from "@/components/media/CoverMedia";
import { formatNumber } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { BookmarkI, CheckI, ClockI, HeartI, MicI, PlusI, ShareI, VerifiedI, ListI } from "./icons";
import { BackButton, CARD, EpisodeRow, PremiumCard, PodScreen, compact, showDescription, showTitle, totalTime } from "./parts";
import { usePodcast } from "./PodcastProvider";

/** A podcast's page (reference): banner, host avatar, Follow, about, stats, premium card, episodes. */
export function ShowView({ id }: { id: string }) {
  const { m, locale } = useI18n();
  const t = m.podcast;
  const p = usePodcast();
  const [more, setMore] = useState(false);
  const show = p.showById.get(id);
  if (!show) return <PodScreen>{<p className={`mt-10 p-8 text-center text-sm text-ink-soft ${CARD}`}>{t.empty}</p>}</PodScreen>;

  const episodes = p.episodesOf(show.id);
  const ids = episodes.map((e) => e.id);
  const seconds = episodes.reduce((n, e) => n + (e.duration_seconds ?? 0), 0);
  const likes = episodes.reduce((n, e) => n + p.likesOf(e.id), 0);
  const saves = episodes.reduce((n, e) => n + p.savesOf(e.id), 0);
  const following = p.followed.includes(show.id);
  const about = showDescription(show, locale);

  async function share() {
    const url = `${location.origin}/korea-life/podcast/show/${id}`;
    try {
      if (navigator.share) await navigator.share({ title: show ? showTitle(show, locale) : "", url });
      else await navigator.clipboard.writeText(url);
    } catch {
      /* cancelled */
    }
  }

  const stats = [
    { icon: <MicI size={22} />, value: formatNumber(episodes.length, locale), label: t.stats.episodes },
    { icon: <ClockI size={22} />, value: totalTime(seconds, locale, t), label: t.stats.time },
    { icon: <HeartI size={22} />, value: compact(likes, locale), label: t.stats.likes },
    { icon: <BookmarkI size={22} />, value: compact(saves, locale), label: t.stats.saved },
  ];

  return (
    <PodScreen bleed>
      {/* banner */}
      <div className="relative h-[210px] overflow-hidden rounded-b-[34px] bg-[linear-gradient(140deg,var(--mu-a),var(--mu-t))]">
        <CoverMedia image={show.banner_url || show.cover_url} video={show.cover_video_url} sizes="430px" />
        <span className="absolute inset-0 bg-[linear-gradient(180deg,color-mix(in_srgb,var(--mu-deep)_35%,transparent),transparent_40%,color-mix(in_srgb,var(--mu-deep)_25%,transparent))]" />
        <div className="absolute inset-x-4 top-4 flex items-center justify-between">
          <BackButton href="/korea-life/podcast" label={t.backToPodcast} glass />
          <button type="button" onClick={share} aria-label={t.share} className="grid size-10 place-items-center rounded-full bg-black/25 text-white backdrop-blur-md">
            <ShareI size={19} />
          </button>
        </div>
      </div>

      <div className="px-4">
        {/* host */}
        <div className="-mt-12 flex items-end gap-3">
          <span className="relative">
            <span className="relative block size-[100px] overflow-hidden rounded-full bg-(--mu-d) ring-[5px] ring-white">
              <CoverMedia image={show.host_image_url || show.cover_url} video={null} sizes="100px" still />
            </span>
            {show.is_verified && (
              <span className="absolute end-1 bottom-1">
                <VerifiedI size={24} />
              </span>
            )}
          </span>
          <span className="flex-1" />
          {p.signedIn && (
            <button
              type="button"
              onClick={() => p.toggleFollow(show.id)}
              aria-pressed={following}
              className={`mb-1.5 flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-[13.5px] font-bold transition ${following ? "bg-(--mu-d) text-(--mu-t)" : "bg-white shadow-[0_8px_20px_-12px_color-mix(in_srgb,var(--mu-t)_50%,transparent)] ring-1 ring-(--mu-d)"}`}
            >
              {following ? t.following : t.follow}
              {following ? <CheckI size={16} /> : <PlusI size={16} />}
            </button>
          )}
        </div>

        <div className="mt-3 min-w-0">
          <h1 className="font-display text-[23px] leading-tight font-extrabold" dir="auto">
            {showTitle(show, locale)}
          </h1>
          <p className="mt-0.5 text-[13.5px] text-ink-soft" dir="auto">
            {t.by.replace("{host}", show.host)}
          </p>
        </div>

        {about && (
          <p className={`mt-2.5 text-[14px] leading-7 text-ink-soft ${more ? "" : "line-clamp-3"}`} dir="auto" onClick={() => setMore((v) => !v)}>
            {about}
          </p>
        )}

        {/* stats */}
        <div className="mt-4 grid grid-cols-4 gap-1 text-center">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col items-center gap-1">
              <span className="text-(--mu-a)">{s.icon}</span>
              <span className="text-[15px] font-bold tabular-nums">{s.value}</span>
              <span className="text-[11.5px] text-ink-soft">{s.label}</span>
            </div>
          ))}
        </div>

        {show.is_premium && show.locked && (
          <div className="mt-5">
            <PremiumCard offer={show.product} title={t.premiumTitle} body={t.premiumBody} />
          </div>
        )}

        {/* episodes */}
        <section className="mt-6">
          <h2 className="mb-3 flex items-center gap-2 font-display text-[19px] font-bold">
            <span className="text-(--mu-a)">
              <ListI size={22} />
            </span>
            {t.episodesTitle.replace("{n}", formatNumber(episodes.length, locale))}
          </h2>
          {episodes.length ? (
            <ul className="pastel-cycle flex flex-col gap-2.5">
              {episodes.map((e) => (
                <EpisodeRow key={e.id} ep={e} queue={ids} />
              ))}
            </ul>
          ) : (
            <p className="py-8 text-center text-sm text-ink-soft">{t.emptyList}</p>
          )}
        </section>
      </div>
    </PodScreen>
  );
}
