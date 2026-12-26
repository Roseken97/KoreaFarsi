"use client";

import { useRouter } from "next/navigation";
import { useState, type ComponentType, type SVGProps } from "react";
import { ArrowForwardIcon, BookmarkIcon, BowlIcon, ChevronIcon, GlobeIcon, LanternIcon, MusicIcon, PodcastMicIcon, SparkleIcon, VideoIcon } from "@/components/icons";
import { CultureArt, FoodArt, LifeArt, MusicArt, PodcastArt, StoryArt, TravelArt } from "@/components/illustrations/HaruKoreaArt";
import { MotionCard, MotionSurface } from "@/components/motion/MotionCard";
import { CoverMedia } from "@/components/media/CoverMedia";
import type { CardImages, CardVideos } from "@/lib/card-images/slots";
import { KOREA_LIFE_CATEGORIES as CATEGORIES, type KoreaLifeCategory, type KoreaLifePost } from "@/lib/korealife/types";
import { useI18n } from "@/lib/i18n/client";
import { MESH, MESH_SHADOW, type MeshColor } from "@/lib/ui/mesh";

type Svg = ComponentType<SVGProps<SVGSVGElement>>;

/** Each section card: mesh colour, small icon chip, Korean label, and its soft-3D illustration (same family as the Home cards). */
const CATEGORY_STYLE: Record<KoreaLifeCategory, { mesh: MeshColor; text: string; labelText: string; Icon: Svg; Art: Svg; ko: string }> = {
  culture: { mesh: "violet", text: "text-ink", labelText: "text-violet-deep", Icon: LanternIcon, Art: CultureArt, ko: "문화" },
  travel: { mesh: "indigo", text: "text-ink", labelText: "text-indigo-deep", Icon: GlobeIcon, Art: TravelArt, ko: "여행" },
  food: { mesh: "clay", text: "text-ink", labelText: "text-clay-deep", Icon: BowlIcon, Art: FoodArt, ko: "음식" },
  life: { mesh: "gold", text: "text-ink", labelText: "text-gold-deep", Icon: SparkleIcon, Art: LifeArt, ko: "생활" },
  music: { mesh: "mint", text: "text-ink", labelText: "text-teal-deep", Icon: MusicIcon, Art: MusicArt, ko: "음악" },
  podcast: { mesh: "clay", text: "text-ink", labelText: "text-clay-deep", Icon: PodcastMicIcon, Art: PodcastArt, ko: "팟캐스트" },
  story: { mesh: "violet", text: "text-ink", labelText: "text-violet-deep", Icon: BookmarkIcon, Art: StoryArt, ko: "이야기" },
};

export function KoreaLifeBrowser({ posts, images, videos }: { posts: KoreaLifePost[]; images: CardImages; videos: CardVideos; musicCount: number; podcastCount: number; foodCount: number; travelCount: number; cultureCount: number; lifeCount: number; storyCount: number }) {
  const { m, locale } = useI18n();
  const router = useRouter();
  const t = m.koreaLife;
  const [active, setActive] = useState<KoreaLifeCategory | null>(null);
  const filtered = active ? posts.filter((p) => p.category === active) : posts;

  return (
    <div>
      {/* Sections as cards (Home-style color tiles) instead of a tab strip */}
      <div className="mb-6 grid grid-cols-2 gap-3">
        {CATEGORIES.map((c) => {
          const { mesh, text, Icon, Art, ko } = CATEGORY_STYLE[c];
          const selected = active === c;
          const photo = images[`koreaLife.${c}`];
          const video = videos[`koreaLife.${c}`];
          return (
            <MotionSurface
              key={c}
              onClick={() => (c === "music" || c === "podcast" || c === "food" || c === "travel" || c === "culture" || c === "life" || c === "story" ? router.push(`/korea-life/${c}`) : setActive(selected ? null : c))}
              href={c === "music" || c === "podcast" || c === "food" || c === "travel" || c === "culture" || c === "life" || c === "story" ? `/korea-life/${c}` : undefined}
              hover={false}
              style={{ backgroundImage: MESH[mesh] }}
              className={`card-grain group @container relative flex min-h-48 cursor-pointer flex-col justify-between ${photo || video ? "gap-5" : "gap-1"} overflow-hidden rounded-hero p-4 transition ${MESH_SHADOW[mesh]} ${selected ? "ring-2 ring-violet ring-offset-2 ring-offset-cream" : ""}`}
            >
              {photo || video ? <CoverMedia image={photo} video={video} sizes="220px" className="object-cover [mask-image:linear-gradient(to_bottom,black_40%,transparent_82%)]" /> : null}
              <span className="relative flex items-start justify-between">
                <span className={`grid size-9 place-items-center rounded-xl bg-white/55 shadow-[0_6px_14px_-8px_rgb(30_35_64/0.35)] ${text}`}>
                  <Icon width={18} height={18} />
                </span>
                <span className={`grid size-9 place-items-center rounded-full bg-white/55 shadow-[0_6px_14px_-8px_rgb(30_35_64/0.35)] transition-transform duration-300 group-hover:translate-x-0.5 ${text} rtl:group-hover:-translate-x-0.5`}>
                  <ArrowForwardIcon width={16} height={16} />
                </span>
              </span>

              {!photo && !video && <Art className="relative -mt-3 h-24 w-full drop-shadow-[0_10px_16px_rgb(30_35_64/0.18)] transition-transform duration-500 group-hover:-translate-y-1" />}

              <span className="relative flex items-end justify-between gap-2">
                <span className="min-w-0">
                  <span lang="ko" className={`block text-xs leading-none font-semibold tracking-wide ${text} opacity-85`} aria-hidden="true">
                    {ko}
                  </span>
                  <span className={`mt-1.5 block font-display text-base leading-tight font-semibold ${text}`}>{t.categories[c]}</span>
                </span>
              </span>
            </MotionSurface>
          );
        })}
        <MotionSurface href="/korea-life/k-drama" hover={false} className="card-grain group relative flex min-h-48 flex-col justify-between overflow-hidden rounded-hero border border-[#ad527e]/15 bg-gradient-to-br from-[#fcebf4] to-[#efc3dd] p-4 shadow-soft transition">
          <span className="relative flex items-start justify-between text-[#ad527e]">
            <span className="grid size-9 place-items-center rounded-xl bg-white/60 shadow-soft"><VideoIcon width={18} height={18} /></span>
            <span className="grid size-9 place-items-center rounded-full bg-white/60 shadow-soft"><ArrowForwardIcon width={16} height={16} /></span>
          </span>
          <span aria-hidden="true" className="relative mx-auto grid h-24 w-28 place-items-center rounded-[28px] border-[7px] border-[#9e638b] bg-[#fff7fb] shadow-[0_12px_20px_#8f527f38] -rotate-6 transition-transform group-hover:rotate-0">
            <VideoIcon width={42} height={42} className="text-[#ad527e]" />
          </span>
          <span className="relative min-w-0 text-ink">
            <span lang="ko" dir="ltr" className="block text-xs font-semibold">한국 드라마</span>
            <span className="mt-1.5 block font-display text-base font-semibold">K-Drama</span>
          </span>
        </MotionSurface>
      </div>

      {filtered.length === 0 ? (
        <p className="mt-8 rounded-card border border-dashed border-line p-6 text-center text-sm text-ink-soft">{t.empty}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {filtered.map((p) => {
            const title = locale === "en" ? p.title_en || p.title : p.title;
            const excerpt = locale === "en" ? p.excerpt_en || p.excerpt : p.excerpt;
            return (
              <li key={p.id}>
                <MotionCard href={`/korea-life/${p.slug}`} tilt={false} className="flex items-center gap-4 rounded-card border border-line/60 bg-surface p-3.5 shadow-soft">
                  {p.cover_image_url || p.cover_video_url ? (
                    <div className="relative size-[80px] shrink-0 overflow-hidden rounded-2xl bg-cream-deep">
                      <CoverMedia image={p.cover_image_url} video={p.cover_video_url} sizes="80px" still />
                    </div>
                  ) : (
                    <span className="grid size-[80px] shrink-0 place-items-center rounded-2xl bg-blush-soft text-blush">
                      <LanternIcon width={28} height={28} />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <span className={`text-[11px] font-semibold tracking-wide uppercase ${CATEGORY_STYLE[p.category].labelText}`}>{t.categories[p.category]}</span>
                    {!p.is_available && <span className="ms-2 rounded-full bg-ink px-2 py-0.5 text-[10px] font-semibold text-white">{m.bookstore.shop.hidden}</span>}
                    <p className="truncate font-display text-base font-semibold text-ink" dir="auto">
                      {title}
                    </p>
                    {excerpt && (
                      <p className="mt-0.5 line-clamp-2 text-[13px] leading-5 text-ink-soft" dir="auto">
                        {excerpt}
                      </p>
                    )}
                  </div>
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-cream-deep text-ink-faint">
                    <ChevronIcon width={16} height={16} className="rtl:-scale-x-100" />
                  </span>
                </MotionCard>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
