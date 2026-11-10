import type { Metadata } from "next";
import { Hero } from "@/components/shell/Hero";
import { PodcastBannerFallback, PodcastHome } from "@/components/podcast/PodcastHome";
import { getMessages } from "@/lib/i18n/server";
import { getProfile } from "@/lib/profile";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.podcast.metaTitle, robots: { index: false } };
}

export default async function PodcastPage({ searchParams }: PageProps<"/korea-life/podcast">) {
  const [{ locale }, profile, params] = await Promise.all([getMessages(), getProfile(), searchParams]);
  return (
    <PodcastHome
      name={profile?.name?.split(/\s+/)[0] ?? null}
      avatar={{ name: profile?.name ?? null, email: profile?.user.email ?? null, avatarKey: profile?.avatarKey ?? null, customAvatarUrl: profile?.customAvatarUrl ?? null }}
      openEpisode={typeof params.ep === "string" ? params.ep : null}
      banner={
        <Hero placement="podcast" locale={locale} size="lg">
          <PodcastBannerFallback />
        </Hero>
      }
    />
  );
}
