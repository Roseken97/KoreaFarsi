import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.food.metaTitle, robots: { index: false } };
}

import { FoodHome } from "@/components/food/FoodViews";
import { AnnouncementCarousel } from "@/components/shell/AnnouncementCarousel";
import { getActiveAnnouncements } from "@/lib/announcements/queries";
import { getProfile } from "@/lib/profile";

export default async function FoodPage() {
  const [{ locale }, profile, announcements] = await Promise.all([getMessages(), getProfile(), getActiveAnnouncements("food")]);
  return (
    <FoodHome
      // Banners from Admin → Announcements ("HaruKorea Food only" or "All pages"); nothing shows when there are none.
      announcements={announcements.length ? <AnnouncementCarousel items={announcements} locale={locale} height="h-40" /> : null}
      name={profile?.name?.split(/\s+/)[0] ?? null}
      avatar={{ name: profile?.name ?? null, email: profile?.user.email ?? null, avatarKey: profile?.avatarKey ?? null, customAvatarUrl: profile?.customAvatarUrl ?? null }}
    />
  );
}
