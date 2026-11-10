import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.life.metaTitle, robots: { index: false } };
}

import { LifeHome } from "@/components/life/LifeViews";
import { AnnouncementCarousel } from "@/components/shell/AnnouncementCarousel";
import { getActiveAnnouncements } from "@/lib/announcements/queries";
import { getCardImages, getCardVideos } from "@/lib/card-images/queries";
import { getProfile } from "@/lib/profile";

export default async function LifePage() {
  const [{ locale }, profile, announcements, images, videos] = await Promise.all([getMessages(), getProfile(), getActiveAnnouncements("life"), getCardImages(), getCardVideos()]);
  return (
    <LifeHome
      // Banners from Admin → Announcements ("HaruKorea Life only" or "All pages") take the top slot; otherwise the Discover banner shows.
      announcements={announcements.length ? <AnnouncementCarousel items={announcements} locale={locale} height="h-48" /> : null}
      name={profile?.name?.split(/\s+/)[0] ?? null}
      avatar={{ name: profile?.name ?? null, email: profile?.user.email ?? null, avatarKey: profile?.avatarKey ?? null, customAvatarUrl: profile?.customAvatarUrl ?? null }}
      images={images}
      videos={videos}
    />
  );
}
