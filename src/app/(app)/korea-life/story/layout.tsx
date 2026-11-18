import { SectionGate } from "@/components/locks/SectionGate";
import { MusicProvider } from "@/components/music/MusicProvider";
import { MiniPlayer } from "@/components/music/Player";
import { StoryProvider } from "@/components/story/StoryProvider";
import { StoryMiniBar } from "@/components/story/StoryViews";
import { getMessages } from "@/lib/i18n/server";
import type { MusicTrack } from "@/lib/music/types";
import { getStoryAudioUrl, setStoryChapterFavorite } from "@/lib/story/actions";
import { getStoryData } from "@/lib/story/queries";

/** Korea Story shares one narration player (reader, mini bar, audio-only player) across its pages. */
async function StoryLayout({ children }: LayoutProps<"/korea-life/story">) {
  const [{ m }, data] = await Promise.all([getMessages(), getStoryData()]);
  const books = new Map(data.books.map((b) => [b.id, b]));
  const tracks: MusicTrack[] = data.chapters.map((c) => {
    const b = books.get(c.book_id)!;
    return {
      id: c.id,
      title: b.title,
      title_fa: b.title_fa,
      artist: [c.title_fa || m.story.chapter.replace("{n}", String(c.number)), b.narrator].filter(Boolean).join(" · "),
      genre: b.category,
      mood: null,
      cover_url: b.cover_url,
      audio_path: null,
      duration_seconds: c.duration_seconds,
      lyrics: c.transcript,
      is_trending: b.is_featured,
      is_available: true,
      is_preview: false,
      sort_order: c.number,
    };
  });
  const favChapters = data.chapters.filter((c) => data.favorites.includes(c.book_id)).map((c) => c.id);
  return (
    <MusicProvider
      tracks={tracks}
      playlists={[]}
      favorites={favChapters}
      signedIn={data.signedIn}
      messages={{ noAudio: m.story.noAudio, signIn: m.story.signIn }}
      mode="story"
      labels={{ player: m.story.nowPlaying, noLyrics: m.story.noTranscript }}
      getAudioUrl={getStoryAudioUrl}
      saveFavorite={setStoryChapterFavorite}
      paletteOnNavigate
    >
      <StoryProvider data={data}>
        {children}
        <StoryMiniBar />
        <MiniPlayer showBar={false} />
      </StoryProvider>
    </MusicProvider>
  );
}

/** Lockable from Admin → Section locks (on its own, or with the whole of HaruKorea). */
export default function GatedLayout(props: LayoutProps<"/korea-life/story">) {
  return (
    <SectionGate section="hk-story">
      <StoryLayout {...props} />
    </SectionGate>
  );
}
