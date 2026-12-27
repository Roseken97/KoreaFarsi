"use client";

import { LanternIcon, ChevronIcon } from "@/components/icons";
import { MotionCard } from "@/components/motion/MotionCard";
import { CoverMedia } from "@/components/media/CoverMedia";
import { HaruMainGrid } from "@/components/haru-approved/ApprovedHaru";
import type { CardImages, CardVideos } from "@/lib/card-images/slots";
import type { KoreaLifeCategory, KoreaLifePost } from "@/lib/korealife/types";
import { useI18n } from "@/lib/i18n/client";
const CATEGORY_STYLE: Record<KoreaLifeCategory,{labelText:string}> = {
  culture:{labelText:"text-indigo-deep"},travel:{labelText:"text-violet-deep"},food:{labelText:"text-clay-deep"},
  life:{labelText:"text-gold-deep"},music:{labelText:"text-teal-deep"},podcast:{labelText:"text-clay-deep"},story:{labelText:"text-indigo-deep"}
};
export function KoreaLifeBrowser({ posts, images, videos }: { posts: KoreaLifePost[]; images: CardImages; videos: CardVideos; musicCount: number; podcastCount: number; foodCount: number; travelCount: number; cultureCount: number; lifeCount: number; storyCount: number }) {
  const {m,locale}=useI18n();const t=m.koreaLife;const filtered=posts;
  return (<>
    <HaruMainGrid images={images} videos={videos}/>
      {filtered.length === 0 ? (
        <p className="haru-empty">{t.empty}</p>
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
    </>
  );
}
