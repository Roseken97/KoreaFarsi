import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.culture.metaTitle, robots: { index: false } };
}

import { CultureHome } from "@/components/culture/CultureViews";
import { AnnouncementCarousel } from "@/components/shell/AnnouncementCarousel";
import { getActiveAnnouncements } from "@/lib/announcements/queries";
import { getCardImages, getCardVideos } from "@/lib/card-images/queries";
import { getProfile } from "@/lib/profile";

export default async function CulturePage() {
  const [{ locale }, profile, announcements, images, videos] = await Promise.all([getMessages(), getProfile(), getActiveAnnouncements("culture"), getCardImages(), getCardVideos()]);
  return (
    <CultureHome
      // Banners from Admin → Announcements ("HaruKorea Culture only" or "All pages") take the top slot; otherwise the Discover banner shows.
      announcements={announcements.length ? <AnnouncementCarousel items={announcements} locale={locale} height="h-56" /> : null}
      name={profile?.name?.split(/\s+/)[0] ?? null}
      avatar={{ name: profile?.name ?? null, email: profile?.user.email ?? null, avatarKey: profile?.avatarKey ?? null, customAvatarUrl: profile?.customAvatarUrl ?? null }}
      images={images}
      videos={videos}
    />
  );
}
