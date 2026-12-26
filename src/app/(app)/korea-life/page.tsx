import type { Metadata } from "next";
import { HaruMainHeader, HaruMainHero } from "@/components/haru-approved/ApprovedHaru";
import { AnnouncementCarousel } from "@/components/shell/AnnouncementCarousel";
import { getActiveAnnouncements } from "@/lib/announcements/queries";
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
  const [{ locale }, posts, images, videos, tracks] = await Promise.all([getMessages(), getKoreaLifePosts(preview), getCardImages(), getCardVideos(), getMusicTracks(preview)]);
  const [podcasts, food, travel, culture, life, story] = await Promise.all([getPodcastData(), getFoodData(), getTravelData(), getCultureData(), getLifeData(), getStoryData()]);
  const announcements=await getActiveAnnouncements("all");
  return (<div><HaruMainHeader/><div className="haru-page">
      {announcements.length>0?<AnnouncementCarousel items={announcements} locale={locale} height="h-[120px]"/>:<HaruMainHero/>}
      <KoreaLifeBrowser posts={posts} images={images} videos={videos} musicCount={tracks.length} podcastCount={podcasts.shows.length || podcasts.episodes.length} foodCount={food.videos.length} travelCount={travel.videos.length} cultureCount={culture.videos.length} lifeCount={life.videos.length + life.articles.length} storyCount={story.books.length} />
    </div></div>
  );
}
