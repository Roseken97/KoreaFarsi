import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.travel.metaTitle, robots: { index: false } };
}

import { AnnouncementCarousel } from "@/components/shell/AnnouncementCarousel";
import { TravelHome } from "@/components/travel/TravelViews";
import { getActiveAnnouncements } from "@/lib/announcements/queries";
import { getProfile } from "@/lib/profile";

export default async function TravelPage() {
  const [{ locale }, profile, announcements] = await Promise.all([getMessages(), getProfile(), getActiveAnnouncements("travel")]);
  return (
    <TravelHome
      // Banners from Admin → Announcements ("HaruKorea Travel only" or "All pages") take the top slot; otherwise the Explore banner shows.
      announcements={announcements.length ? <AnnouncementCarousel items={announcements} locale={locale} height="h-40" /> : null}
      name={profile?.name?.split(/\s+/)[0] ?? null}
      avatar={{ name: profile?.name ?? null, email: profile?.user.email ?? null, avatarKey: profile?.avatarKey ?? null, customAvatarUrl: profile?.customAvatarUrl ?? null }}
    />
  );
}
