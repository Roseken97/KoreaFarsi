"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { useMusic } from "@/components/music/MusicProvider";
import { setPodcastLike } from "@/lib/podcast/actions";
import type { PodcastEpisode, PodcastPlaylist } from "@/lib/podcast/types";

type PodcastState = {
  episodes: PodcastEpisode[];
  byId: Map<string, PodcastEpisode>;
  playlists: PodcastPlaylist[];
  liked: string[];
  /** Saves live in the shared player (its heart = save). */
  saved: string[];
  likesOf: (id: string) => number;
  savesOf: (id: string) => number;
  toggleLike: (id: string) => void;
  toggleSave: (id: string) => void;
  /** Plays an episode with `queue` (locked ones are skipped; tapping a locked one opens its card instead). */
  playEpisode: (id: string, queue?: string[]) => void;
  openCard: (id: string | null) => void;
  cardId: string | null;
};

const PodcastContext = createContext<PodcastState | null>(null);

export function usePodcast(): PodcastState {
  const ctx = useContext(PodcastContext);
  if (!ctx) throw new Error("usePodcast outside PodcastProvider");
  return ctx;
}

/** Episode data, likes and the open profile card for the podcast section (inside the shared MusicProvider). */
export function PodcastProvider({ episodes, playlists, liked: initialLiked, initialSaved, children }: { episodes: PodcastEpisode[]; playlists: PodcastPlaylist[]; liked: string[]; initialSaved: string[]; children: ReactNode }) {
  const music = useMusic();
  const byId = useMemo(() => new Map(episodes.map((e) => [e.id, e])), [episodes]);
  const [liked, setLiked] = useState(initialLiked);
  const [cardId, setCardId] = useState<string | null>(null);

  // Counts from the server already include this learner; adjust for what they changed since.
  const likesOf = useCallback((id: string) => (byId.get(id)?.likes ?? 0) + (liked.includes(id) ? 1 : 0) - (initialLiked.includes(id) ? 1 : 0), [byId, initialLiked, liked]);
  const savesOf = useCallback(
    (id: string) => (byId.get(id)?.saves ?? 0) + (music.favorites.includes(id) ? 1 : 0) - (initialSaved.includes(id) ? 1 : 0),
    [byId, initialSaved, music.favorites],
  );

  const toggleLike = useCallback(
    (id: string) => {
      if (!music.signedIn) return;
      const on = !liked.includes(id);
      setLiked((l) => (on ? [...l, id] : l.filter((x) => x !== id)));
      void setPodcastLike(id, on).then((ok) => {
        if (ok === null) setLiked((l) => (on ? l.filter((x) => x !== id) : [...l, id]));
      });
    },
    [liked, music.signedIn],
  );

  const playEpisode = useCallback(
    (id: string, queue?: string[]) => {
      const ep = byId.get(id);
      if (!ep) return;
      if (ep.locked) return setCardId(id);
      const playable = (queue ?? [id]).filter((x) => byId.get(x) && !byId.get(x)!.locked);
      music.play(id, playable.length ? playable : [id], false);
    },
    [byId, music],
  );

  const value: PodcastState = {
    episodes,
    byId,
    playlists,
    liked,
    saved: music.favorites,
    likesOf,
    savesOf,
    toggleLike,
    toggleSave: music.toggleFavorite,
    playEpisode,
    openCard: setCardId,
    cardId,
  };
  return <PodcastContext.Provider value={value}>{children}</PodcastContext.Provider>;
}
