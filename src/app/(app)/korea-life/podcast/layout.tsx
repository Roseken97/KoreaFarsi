import { MusicProvider } from "@/components/music/MusicProvider";
import { MiniPlayer, Player } from "@/components/music/Player";
import { EpisodeCard, PodcastBar } from "@/components/podcast/parts";
import { PodcastProvider } from "@/components/podcast/PodcastProvider";
import { getMessages } from "@/lib/i18n/server";
import { getPodcastAudioUrl, setPodcastSave } from "@/lib/podcast/actions";
import { getPodcastData } from "@/lib/podcast/queries";
import { episodeTrack } from "@/lib/podcast/track";
import { getProfile } from "@/lib/profile";

/** The podcast section shares one player (the music player in podcast mode: ±15 s, speed, transcript). */
export default async function PodcastLayout({ children }: LayoutProps<"/korea-life/podcast">) {
  const [{ m }, data, profile] = await Promise.all([getMessages(), getPodcastData(), getProfile()]);
  return (
    <MusicProvider
      tracks={data.episodes.map(episodeTrack)}
      playlists={[]}
      favorites={data.saved}
      signedIn={!!profile}
      messages={{ noAudio: m.podcast.noAudio, signIn: m.podcast.signIn }}
      mode="podcast"
      labels={{ player: m.podcast.player, noLyrics: m.podcast.noTranscript }}
      getAudioUrl={getPodcastAudioUrl}
      saveFavorite={setPodcastSave}
    >
      <PodcastProvider episodes={data.episodes} playlists={data.playlists} liked={data.liked} initialSaved={data.saved}>
        {children}
        <PodcastBar />
        <MiniPlayer showBar={false} />
        <EpisodeCard />
        <Player />
      </PodcastProvider>
    </MusicProvider>
  );
}
