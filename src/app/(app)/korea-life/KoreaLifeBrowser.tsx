"use client";

import { useRouter } from "next/navigation";
import { useState, type ComponentType, type SVGProps } from "react";
import { BookmarkIcon, BowlIcon, ChevronIcon, GlobeIcon, LanternIcon, MusicIcon, PodcastMicIcon, SparkleIcon } from "@/components/icons";
import { MotionCard, MotionSurface } from "@/components/motion/MotionCard";
import { CoverMedia } from "@/components/media/CoverMedia";
import type { CardImages, CardVideos } from "@/lib/card-images/slots";
import { KOREA_LIFE_CATEGORIES as CATEGORIES, type KoreaLifeCategory, type KoreaLifePost } from "@/lib/korealife/types";
import { useI18n } from "@/lib/i18n/client";
import { MESH, MESH_SHADOW, type MeshColor } from "@/lib/ui/mesh";

const CATEGORY_STYLE: Record<KoreaLifeCategory, { mesh: MeshColor; text: string; labelText: string; Icon: ComponentType<SVGProps<SVGSVGElement>> }> = {
  culture: { mesh: "violet", text: "text-ink", labelText: "text-violet-deep", Icon: LanternIcon },
  travel: { mesh: "indigo", text: "text-ink", labelText: "text-indigo-deep", Icon: GlobeIcon },
  food: { mesh: "clay", text: "text-ink", labelText: "text-clay-deep", Icon: BowlIcon },
  life: { mesh: "gold", text: "text-ink", labelText: "text-gold-deep", Icon: SparkleIcon },
  music: { mesh: "mint", text: "text-ink", labelText: "text-teal-deep", Icon: MusicIcon },
  podcast: { mesh: "clay", text: "text-ink", labelText: "text-clay-deep", Icon: PodcastMicIcon },
  story: { mesh: "violet", text: "text-ink", labelText: "text-violet-deep", Icon: BookmarkIcon },
};

export function KoreaLifeBrowser({ posts, images, videos, musicCount }: { posts: KoreaLifePost[]; images: CardImages; videos: CardVideos; musicCount: number }) {
  const { m, locale } = useI18n();
  const router = useRouter();
  const t = m.koreaLife;
  const [active, setActive] = useState<KoreaLifeCategory | null>(null);
  const filtered = active ? posts.filter((p) => p.category === active) : posts;

  return (
    <div>
      {/* Sections as cards (Home-style color tiles) instead of a tab strip */}
      <div className="mb-6 grid grid-cols-2 gap-3">
        {CATEGORIES.map((c, i) => {
          const { mesh, text, Icon } = CATEGORY_STYLE[c];
          const selected = active === c;
          // Music opens its own player section; the other cards filter the articles below.
          const count = c === "music" ? musicCount : posts.filter((p) => p.category === c).length;
          const photo = images[`koreaLife.${c}`];
          const video = videos[`koreaLife.${c}`];
          return (
            <MotionSurface
              key={c}
              onClick={() => (c === "music" ? router.push("/korea-life/music") : setActive(selected ? null : c))}
              hover={false}
              style={{ backgroundImage: MESH[mesh] }}
              className={`card-grain group @container relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-hero p-3.5 transition ${photo || video ? "min-h-44" : "aspect-[3/2]"} ${MESH_SHADOW[mesh]} ${i === CATEGORIES.length - 1 && CATEGORIES.length % 2 ? "col-span-2 aspect-auto! min-h-28" : ""} ${selected ? "ring-2 ring-violet ring-offset-2 ring-offset-cream" : ""}`}
            >
              {photo || video ? (
                <CoverMedia image={photo} video={video} sizes="220px" className="object-cover [mask-image:linear-gradient(to_bottom,black_40%,transparent_82%)]" />
              ) : (
                <span className="absolute -end-3 -top-3 size-16 rounded-full bg-white/10" aria-hidden="true" />
              )}
              <span className={`relative grid size-8 place-items-center rounded-full bg-white/55 ${text}`}>
                <Icon width={16} height={16} />
              </span>
              <span className="relative">
                <span className={`block font-display text-[15px] font-semibold ${text}`}>{t.categories[c]}</span>
                <span className={`mt-0.5 block text-xs font-medium ${text}`}>{count}</span>
              </span>
            </MotionSurface>
          );
        })}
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
