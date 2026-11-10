import type { Metadata } from "next";
import { SakuraBranch } from "@/components/brand/SakuraBranch";
import { SeoulSkyline } from "@/components/brand/SeoulSkyline";
import { Hero } from "@/components/shell/Hero";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { getCardImages, getCardVideos } from "@/lib/card-images/queries";
import { getKoreaLifePosts } from "@/lib/korealife/queries";
import { getMusicTracks } from "@/lib/music/queries";
import { getPodcastData } from "@/lib/podcast/queries";
import { getFoodData } from "@/lib/food/queries";
import { getTravelData } from "@/lib/travel/queries";
import { getCultureData } from "@/lib/culture/queries";
import { getLifeData } from "@/lib/life/queries";
import { getStoryData } from "@/lib/story/queries";
import { getMessages } from "@/lib/i18n/server";
import { isCreator } from "@/lib/preview";
import { pageMetadata } from "@/lib/seo";
import { KoreaLifeBrowser } from "./KoreaLifeBrowser";

export async function generateMetadata(): Promise<Metadata> {
  const { m, locale } = await getMessages();
  // Same posts as the website magazine, inside the app shell — consolidate on /magazine.
  return pageMetadata({ locale, path: "/magazine", title: m.koreaLife.metaTitle, description: m.koreaLife.subtitle });
}

/** Culture/travel/food articles, following the same list pattern as Courses. */
export default async function KoreaLifePage() {
  const preview = await isCreator();
  const [{ m, locale }, posts, images, videos, tracks] = await Promise.all([getMessages(), getKoreaLifePosts(preview), getCardImages(), getCardVideos(), getMusicTracks(preview)]);
  const [podcasts, food, travel, culture, life, story] = await Promise.all([getPodcastData(), getFoodData(), getTravelData(), getCultureData(), getLifeData(), getStoryData()]);
  const t = m.koreaLife;

  return (
    <div className="animate-fade-up">
      <SubPageHeader title={t.title} backHref="/home" backLabel={m.common.backHome} />
      <p className="mb-5 text-sm text-ink-soft">{t.subtitle}</p>

      <div className="mb-6">
        <Hero placement="all" locale={locale} size="sm">
          <SakuraBranch className="absolute -top-3 -end-3 w-32 rtl:-scale-x-100" />
          <SeoulSkyline className="absolute! inset-x-0 bottom-0 h-16" />
        </Hero>
      </div>

      <KoreaLifeBrowser posts={posts} images={images} videos={videos} musicCount={tracks.length} podcastCount={podcasts.shows.length || podcasts.episodes.length} foodCount={food.videos.length} travelCount={travel.videos.length} cultureCount={culture.videos.length} lifeCount={life.videos.length + life.articles.length} storyCount={story.books.length} />
    </div>
  );
}
