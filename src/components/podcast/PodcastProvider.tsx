"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { useMusic } from "@/components/music/MusicProvider";
import { createUserPlaylist, deleteUserPlaylist, setPodcastLike, setShowFollow, updateUserPlaylist } from "@/lib/podcast/actions";
import type { PodcastData } from "@/lib/podcast/queries";
import type { PodcastEpisode, PodcastPlaylist, PodcastShow, UserPodcastPlaylist } from "@/lib/podcast/types";

type PodcastState = {
  shows: PodcastShow[];
  showById: Map<string, PodcastShow>;
  episodes: PodcastEpisode[];
  byId: Map<string, PodcastEpisode>;
  episodesOf: (showId: string) => PodcastEpisode[];
  playlists: PodcastPlaylist[];
  userPlaylists: UserPodcastPlaylist[];
  liked: string[];
  saved: string[];
  followed: string[];
  isAdmin: boolean;
  signedIn: boolean;
  likesOf: (id: string) => number;
  savesOf: (id: string) => number;
  toggleLike: (id: string) => void;
  toggleSave: (id: string) => void;
  toggleFollow: (showId: string) => void;
  /** Plays an audio episode in the shared player with `queue` (locked and video episodes are left out). */
  playEpisode: (id: string, queue?: string[]) => void;
  createPlaylist: (title: string, firstEpisode?: string) => Promise<boolean>;
  togglePlaylistEpisode: (playlistId: string, episodeId: string) => void;
  removePlaylist: (playlistId: string) => Promise<boolean>;
  renamePlaylist: (playlistId: string, title: string) => void;
  /** Episode whose "add to playlist" sheet is open. */
  sheetFor: string | null;
  openSheet: (episodeId: string | null) => void;
};

const PodcastContext = createContext<PodcastState | null>(null);

export function usePodcast(): PodcastState {
  const ctx = useContext(PodcastContext);
  if (!ctx) throw new Error("usePodcast outside PodcastProvider");
  return ctx;
}

/** Shows, episodes and the learner's likes, follows and playlists for the podcast section (inside MusicProvider). */
export function PodcastProvider({ data, children }: { data: PodcastData; children: ReactNode }) {
  const music = useMusic();
  const showById = useMemo(() => new Map(data.shows.map((s) => [s.id, s])), [data.shows]);
  const byId = useMemo(() => new Map(data.episodes.map((e) => [e.id, e])), [data.episodes]);
  const [liked, setLiked] = useState(data.liked);
  const [followed, setFollowed] = useState(data.followed);
  const [userPlaylists, setUserPlaylists] = useState(data.userPlaylists);
  const [sheetFor, setSheetFor] = useState<string | null>(null);

  const episodesOf = useCallback(
    (showId: string) =>
      data.episodes
        .filter((e) => e.show_id === showId)
        .sort((a, b) => (a.number ?? 1e9) - (b.number ?? 1e9)),
    [data.episodes],
  );

  // Server counts already include this learner; adjust for what they changed since.
  const likesOf = useCallback((id: string) => (byId.get(id)?.likes ?? 0) + (liked.includes(id) ? 1 : 0) - (data.liked.includes(id) ? 1 : 0), [byId, data.liked, liked]);
  const savesOf = useCallback((id: string) => (byId.get(id)?.saves ?? 0) + (music.favorites.includes(id) ? 1 : 0) - (data.saved.includes(id) ? 1 : 0), [byId, data.saved, music.favorites]);

  const toggleLike = useCallback(
    (id: string) => {
      if (!music.signedIn) return;
      const on = !liked.includes(id);
      setLiked((l) => (on ? [id, ...l] : l.filter((x) => x !== id)));
      void setPodcastLike(id, on).then((ok) => ok === null && setLiked((l) => (on ? l.filter((x) => x !== id) : [id, ...l])));
    },
    [liked, music.signedIn],
  );

  const toggleFollow = useCallback(
    (showId: string) => {
      if (!music.signedIn) return;
      const on = !followed.includes(showId);
      setFollowed((f) => (on ? [...f, showId] : f.filter((x) => x !== showId)));
      void setShowFollow(showId, on).then((ok) => ok === null && setFollowed((f) => (on ? f.filter((x) => x !== showId) : [...f, showId])));
    },
    [followed, music.signedIn],
  );

  const playEpisode = useCallback(
    (id: string, queue?: string[]) => {
      const ok = (x: string) => {
        const e = byId.get(x);
        return !!e && !e.locked && e.media_type === "audio";
      };
      if (!ok(id)) return;
      const list = (queue ?? [id]).filter(ok);
      music.play(id, list.length ? list : [id], false);
    },
    [byId, music],
  );

  const createPlaylist = useCallback(async (title: string, firstEpisode?: string) => {
    const ids = firstEpisode ? [firstEpisode] : [];
    const res = await createUserPlaylist(title, ids);
    if (!res) return false;
    setUserPlaylists((l) => [...l, { id: res.id, title: title.trim(), episode_ids: ids }]);
    return true;
  }, []);

  const togglePlaylistEpisode = useCallback(
    (playlistId: string, episodeId: string) => {
      const list = userPlaylists.find((p) => p.id === playlistId);
      if (!list) return;
      const ids = list.episode_ids.includes(episodeId) ? list.episode_ids.filter((x) => x !== episodeId) : [...list.episode_ids, episodeId];
      setUserPlaylists((all) => all.map((p) => (p.id === playlistId ? { ...p, episode_ids: ids } : p)));
      void updateUserPlaylist(playlistId, { episode_ids: ids }).then((ok) => !ok && setUserPlaylists((all) => all.map((p) => (p.id === playlistId ? list : p))));
    },
    [userPlaylists],
  );

  const removePlaylist = useCallback(async (playlistId: string) => {
    const ok = await deleteUserPlaylist(playlistId);
    if (ok) setUserPlaylists((all) => all.filter((p) => p.id !== playlistId));
    return ok;
  }, []);

  const renamePlaylist = useCallback((playlistId: string, title: string) => {
    const name = title.trim().slice(0, 80);
    if (!name) return;
    setUserPlaylists((all) => all.map((p) => (p.id === playlistId ? { ...p, title: name } : p)));
    void updateUserPlaylist(playlistId, { title: name });
  }, []);

  const value: PodcastState = {
    shows: data.shows,
    showById,
    episodes: data.episodes,
    byId,
    episodesOf,
    playlists: data.playlists,
    userPlaylists,
    liked,
    saved: music.favorites,
    followed,
    isAdmin: data.isAdmin,
    signedIn: music.signedIn,
    likesOf,
    savesOf,
    toggleLike,
    toggleSave: music.toggleFavorite,
    toggleFollow,
    playEpisode,
    createPlaylist,
    togglePlaylistEpisode,
    removePlaylist,
    renamePlaylist,
    sheetFor,
    openSheet: setSheetFor,
  };
  return <PodcastContext.Provider value={value}>{children}</PodcastContext.Provider>;
}
