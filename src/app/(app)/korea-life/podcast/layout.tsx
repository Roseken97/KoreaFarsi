import { SectionGate } from "@/components/locks/SectionGate";
import { MusicProvider } from "@/components/music/MusicProvider";
import { MiniPlayer } from "@/components/music/Player";
import { AddToPlaylistSheet, PodMiniBar } from "@/components/podcast/parts";
import { PodcastProvider } from "@/components/podcast/PodcastProvider";
import { getMessages } from "@/lib/i18n/server";
import { getPodcastAudioUrl, setPodcastSave } from "@/lib/podcast/actions";
import { getPodcastData } from "@/lib/podcast/queries";
import { episodeTrack } from "@/lib/podcast/track";
import { getProfile } from "@/lib/profile";

/** The podcast section shares one audio player (episode pages, the purple mini player, playlists). */
async function PodcastLayout({ children }: LayoutProps<"/korea-life/podcast">) {
  const [{ m }, data, profile] = await Promise.all([getMessages(), getPodcastData(), getProfile()]);
  return (
    <MusicProvider
      tracks={data.episodes.filter((e) => e.media_type === "audio").map(episodeTrack)}
      playlists={[]}
      favorites={data.saved}
      signedIn={!!profile}
      messages={{ noAudio: m.podcast.noAudio, signIn: m.podcast.signIn }}
      mode="podcast"
      labels={{ player: m.podcast.nowPlaying, noLyrics: m.podcast.noTranscript }}
      getAudioUrl={getPodcastAudioUrl}
      saveFavorite={setPodcastSave}
      paletteOnNavigate
    >
      <PodcastProvider data={data}>
        {children}
        <PodMiniBar />
        <MiniPlayer showBar={false} />
        <AddToPlaylistSheet />
      </PodcastProvider>
    </MusicProvider>
  );
}

/** Lockable from Admin → Section locks (on its own, or with the whole of HaruKorea). */
export default function GatedLayout(props: LayoutProps<"/korea-life/podcast">) {
  return (
    <SectionGate section="hk-podcast">
      <PodcastLayout {...props} />
    </SectionGate>
  );
}
