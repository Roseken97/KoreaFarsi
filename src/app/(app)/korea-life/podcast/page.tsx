import type { Metadata } from "next";
import { AnnouncementCarousel } from "@/components/shell/AnnouncementCarousel";
import { getActiveAnnouncements } from "@/lib/announcements/queries";
import { PodcastHome } from "@/components/podcast/PodcastHome";
import { getMessages } from "@/lib/i18n/server";
import { getProfile } from "@/lib/profile";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.podcast.metaTitle, robots: { index: false } };
}

export default async function PodcastPage({ searchParams }: PageProps<"/korea-life/podcast">) {
  const [{ locale }, profile, params, announcements] = await Promise.all([getMessages(), getProfile(), searchParams,getActiveAnnouncements("podcast")]);
  return (
    <PodcastHome
      name={profile?.name?.split(/\s+/)[0] ?? null}
      avatar={{ name: profile?.name ?? null, email: profile?.user.email ?? null, avatarKey: profile?.avatarKey ?? null, customAvatarUrl: profile?.customAvatarUrl ?? null }}
      openEpisode={typeof params.ep === "string" ? params.ep : null}
      banner={announcements.length>0?<AnnouncementCarousel items={announcements} locale={locale} height="h-[139px]"/>:undefined}
    />
  );
}
