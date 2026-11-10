import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.story.metaTitle, robots: { index: false } };
}

import { AnnouncementCarousel } from "@/components/shell/AnnouncementCarousel";
import { StoryHome } from "@/components/story/StoryViews";
import { getActiveAnnouncements } from "@/lib/announcements/queries";
import { getProfile } from "@/lib/profile";

export default async function StoryPage() {
  const [{ locale }, profile, announcements] = await Promise.all([getMessages(), getProfile(), getActiveAnnouncements("story")]);
  return (
    <StoryHome
      // Banners from Admin → Announcements ("Korea Story only" or "All pages") take the hero slot.
      announcements={announcements.length ? <AnnouncementCarousel items={announcements} locale={locale} height="h-[200px]" /> : null}
      name={profile?.name?.split(/\s+/)[0] ?? null}
      avatar={{ name: profile?.name ?? null, email: profile?.user.email ?? null, avatarKey: profile?.avatarKey ?? null, customAvatarUrl: profile?.customAvatarUrl ?? null }}
    />
  );
}
