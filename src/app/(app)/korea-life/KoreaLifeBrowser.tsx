"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, type ComponentType, type SVGProps } from "react";
import { ArrowForwardIcon, BookmarkIcon, BowlIcon, ChevronIcon, GlobeIcon, LanternIcon, MusicIcon, PodcastMicIcon, SparkleIcon } from "@/components/icons";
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
          const wide = false;
          const selected = active === c;
          // Music, Podcast, Food and Travel open their own sections; the other cards filter the articles below.
          const photo = images[`koreaLife.${c}`];
          const video = videos[`koreaLife.${c}`];
          return (
            <MotionSurface
              key={c}
              onClick={() => (c === "music" || c === "podcast" || c === "food" || c === "travel" || c === "culture" || c === "life" || c === "story" ? router.push(`/korea-life/${c}`) : setActive(selected ? null : c))}
              href={c === "music" || c === "podcast" || c === "food" || c === "travel" || c === "culture" || c === "life" || c === "story" ? `/korea-life/${c}` : undefined}
              hover={false}
              style={{ backgroundImage: MESH[mesh] }}
              className={`card-grain group @container relative flex min-h-[156px] cursor-pointer flex-col justify-between ${photo || video ? "gap-5" : "gap-1"} overflow-hidden rounded-[22px] p-3 transition ${MESH_SHADOW[mesh]} ${wide ? "col-span-2 min-h-44" : ""} ${selected ? "ring-2 ring-violet ring-offset-2 ring-offset-cream" : ""}`}
            >
              {photo || video ? <CoverMedia image={photo} video={video} sizes={wide ? "440px" : "220px"} className="object-cover [mask-image:linear-gradient(to_bottom,black_40%,transparent_82%)]" /> : null}
              <span className="relative flex items-start justify-between">
                <span className={`grid size-7 place-items-center rounded-xl bg-white/55 shadow-[0_6px_14px_-8px_rgb(30_35_64/0.35)] ${text}`}>
                  <Icon width={18} height={18} />
                </span>
                <span className={`grid size-7 place-items-center rounded-full bg-white/55 shadow-[0_6px_14px_-8px_rgb(30_35_64/0.35)] transition-transform duration-300 group-hover:translate-x-0.5 ${text} rtl:group-hover:-translate-x-0.5`}>
                  <ArrowForwardIcon width={16} height={16} />
                </span>
              </span>

              {!photo && !video && <Art className={`relative -mt-1 h-[68px] drop-shadow-[0_10px_16px_rgb(30_35_64/0.18)] transition-transform duration-500 group-hover:-translate-y-1 ${wide ? "mx-auto w-3/5" : "w-full"}`} />}

              <span className="relative flex items-end justify-between gap-2">
                <span className="min-w-0">
                  <span lang="ko" className={`block text-xs leading-none font-semibold tracking-wide ${text} opacity-85`} aria-hidden="true">
                    {ko}
                  </span>
                  <span className={`mt-1 block font-display text-[15px] leading-tight font-semibold ${text}`}>{t.categories[c]}</span>
                </span>

              </span>
            </MotionSurface>
          );
        })}
        <article className="relative flex min-h-[156px] flex-col justify-between overflow-hidden rounded-[22px] border border-[#e9e1f3] bg-[linear-gradient(140deg,#f8e9f1,#e8e1fa)] p-3 shadow-[0_8px_19px_#8c73ae16]" aria-disabled="true">
          <span className="flex items-start justify-between"><span className="grid size-7 place-items-center rounded-xl bg-white/70 text-indigo-deep"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/></svg></span><span className="rounded-full bg-white/70 px-2 py-1 text-[10px] text-ink-soft">{locale === "en" ? "Coming soon" : "به‌زودی"}</span></span>
          <Image src="/ui-refresh/haru-drama.svg" width={200} height={130} alt="" className="mx-auto h-[70px] w-auto"/>
          <span><span lang="ko" className="block text-xs text-ink-soft">드라마</span><span className="font-display text-[15px] font-semibold">{locale==="en"?"K-Drama":"کی‌دراما"}</span></span>
        </article>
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
