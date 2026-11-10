import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.food.metaTitle, robots: { index: false } };
}

import { FoodHome } from "@/components/food/FoodViews";
import { getProfile } from "@/lib/profile";

export default async function FoodPage() {
  const profile = await getProfile();
  return (
    <FoodHome
      name={profile?.name?.split(/\s+/)[0] ?? null}
      avatar={{ name: profile?.name ?? null, email: profile?.user.email ?? null, avatarKey: profile?.avatarKey ?? null, customAvatarUrl: profile?.customAvatarUrl ?? null }}
    />
  );
}
