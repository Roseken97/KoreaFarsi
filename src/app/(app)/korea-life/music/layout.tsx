import { SectionGate } from "@/components/locks/SectionGate";
import { MusicProvider } from "@/components/music/MusicProvider";
import { MiniPlayer, Player } from "@/components/music/Player";
import { getMessages } from "@/lib/i18n/server";
import { getMusicFavorites, getMusicPlaylists, getMusicTracks } from "@/lib/music/queries";
import { isCreator } from "@/lib/preview";
import { getProfile } from "@/lib/profile";

/** The whole music section shares one player, so a song keeps playing while the learner browses. */
async function MusicLayout({ children }: LayoutProps<"/korea-life/music">) {
  const preview = await isCreator();
  const [{ m }, tracks, playlists, favorites, profile] = await Promise.all([getMessages(), getMusicTracks(preview), getMusicPlaylists(), getMusicFavorites(), getProfile()]);
  return (
    <MusicProvider tracks={tracks} playlists={playlists} favorites={favorites} signedIn={!!profile} messages={{ noAudio: m.music.noAudio, signIn: m.music.signIn }}>
      {children}
      <MiniPlayer />
      <Player />
    </MusicProvider>
  );
}

/** Lockable from Admin → Section locks (on its own, or with the whole of HaruKorea). */
export default function GatedLayout(props: LayoutProps<"/korea-life/music">) {
  return (
    <SectionGate section="hk-music">
      <MusicLayout {...props} />
    </SectionGate>
  );
}
