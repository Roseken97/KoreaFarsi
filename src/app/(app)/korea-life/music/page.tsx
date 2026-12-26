import type { Metadata } from "next";
import { Hero } from "@/components/shell/Hero";
import { MusicHome, MusicBannerFallback } from "@/components/music/MusicHome";
import { getMessages } from "@/lib/i18n/server";
import { getProfile } from "@/lib/profile";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.music.metaTitle, robots: { index: false } };
}

/** HaruKorea Music home (reference: greeting, banner carousel, categories, trending, playlists). */
export default async function MusicPage({ searchParams }: PageProps<"/korea-life/music">) {
  const [{ locale }, profile, params] = await Promise.all([getMessages(), getProfile(), searchParams]);
  const play = typeof params.play === "string" ? params.play : null;
  return (
    <MusicHome
      name={profile?.name?.split(/\s+/)[0] ?? null}
      avatar={{ name: profile?.name ?? null, email: profile?.user.email ?? null, avatarKey: profile?.avatarKey ?? null, customAvatarUrl: profile?.customAvatarUrl ?? null }}
      autoPlay={play}
      banner={
        <Hero placement="music" locale={locale} size="md">
          <MusicBannerFallback />
        </Hero>
      }
    />
  );
}
