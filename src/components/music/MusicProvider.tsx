"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { getTrackAudioUrl, setMusicFavorite } from "@/lib/music/actions";
import { getEnvelope } from "@/lib/music/envelope";
import { nextPalette, paletteVars } from "@/lib/music/palettes";
import { useRoutePalette } from "@/components/theme/SectionTheme";
import type { MusicPlaylist, MusicTrack } from "@/lib/music/types";
import { retryThroughSite } from "@/components/media/mediaFallback";

export type RepeatMode = "off" | "all" | "one";

/** "music" for songs, "podcast" for episodes (skip ±15 s and speed instead of shuffle/repeat in the player). */
export type PlayerMode = "music" | "podcast" | "story";
export const PLAYBACK_RATES = [1, 1.25, 1.5, 0.75] as const;

type MusicState = {
  tracks: MusicTrack[];
  byId: Map<string, MusicTrack>;
  playlists: MusicPlaylist[];
  favorites: string[];
  signedIn: boolean;
  mode: PlayerMode;
  labels: { player: string; noLyrics: string };
  rate: number;
  cycleRate: () => void;
  /** Sets an exact playback speed (0.5–2). */
  setPlaybackRate: (rate: number) => void;
  skip: (seconds: number) => void;
  /** Sleep timer: minutes left until it pauses, "end" for the end of this episode, or null when off. */
  sleep: number | "end" | null;
  setSleep: (option: number | "end" | null) => void;
  queue: string[];
  index: number;
  current: MusicTrack | null;
  playing: boolean;
  loading: boolean;
  time: number;
  duration: number;
  shuffle: boolean;
  repeat: RepeatMode;
  showFa: boolean;
  playerOpen: boolean;
  notice: string | null;
  /** Beat/loudness curve of the current song (null until analysed, or when it can't be). */
  envelope: Float32Array | null;
  /** The shared <audio>, for animations that read currentTime every frame. */
  getAudio: () => HTMLAudioElement | null;
  /** `shuffleMode` also switches shuffle on/off for this queue (Play all / Shuffle / Radio). */
  play: (trackId: string, queue?: string[], shuffleMode?: boolean) => void;
  toggle: () => void;
  next: () => void;
  previous: () => void;
  seek: (seconds: number) => void;
  setShuffle: (on: boolean) => void;
  cycleRepeat: () => void;
  setShowFa: (on: boolean) => void;
  openPlayer: (open: boolean) => void;
  toggleFavorite: (trackId: string) => void;
  dismissNotice: () => void;
};

const MusicContext = createContext<MusicState | null>(null);

export function useMusic(): MusicState {
  const ctx = useContext(MusicContext);
  if (!ctx) throw new Error("useMusic outside MusicProvider");
  return ctx;
}

function shuffled<T>(list: T[], first?: T): T[] {
  const rest = list.filter((x) => x !== first);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return first === undefined ? rest : [first, ...rest];
}

/**
 * One <audio> for the whole music section (lives in the music layout, so playback carries on while the learner
 * moves between the music home, lists and playlists). Audio URLs are signed on demand and cached for the session.
 */
export function MusicProvider({
  tracks,
  playlists,
  favorites: initialFavorites,
  signedIn,
  messages,
  mode = "music",
  labels,
  getAudioUrl = getTrackAudioUrl,
  saveFavorite = setMusicFavorite,
  paletteOnNavigate = false,
  children,
}: {
  tracks: MusicTrack[];
  playlists: MusicPlaylist[];
  favorites: string[];
  signedIn: boolean;
  messages: { noAudio: string; signIn: string };
  mode?: PlayerMode;
  /** Re-roll the pastel palette on every page change as well as on every new track (podcast section). */
  paletteOnNavigate?: boolean;
  /** Player title and the empty-lyrics line (defaults come from the music copy). */
  labels?: { player: string; noLyrics: string };
  /** Signs an audio URL (server action); podcasts pass their own, which checks premium access. */
  getAudioUrl?: (id: string) => Promise<string | null>;
  saveFavorite?: (id: string, on: boolean) => Promise<boolean | null>;
  children: ReactNode;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urls = useRef(new Map<string, string>());
  const byId = useMemo(() => new Map(tracks.map((t) => [t.id, t])), [tracks]);
  const [favorites, setFavorites] = useState(initialFavorites);
  const [queue, setQueue] = useState<string[]>([]);
  const [baseQueue, setBaseQueue] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [shuffle, setShuffleState] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>("off");
  const [showFa, setShowFa] = useState(true);
  const [playerOpen, setPlayerOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [envelope, setEnvelope] = useState<Float32Array | null>(null);
  // Each new song gets a random pastel palette; with `paletteOnNavigate` every page change re-rolls it too.
  const [palette, setPalette] = useRoutePalette(paletteOnNavigate);
  const [rate, setRate] = useState(1);
  const [sleepAt, setSleepAt] = useState<number | "end" | null>(null);
  const [now, setNow] = useState(0);
  const loadToken = useRef(0);

  const getAudio = useCallback(() => audioRef.current, []);
  const current = queue.length ? (byId.get(queue[index]) ?? null) : null;

  const load = useCallback(
    async (trackId: string, autoplay: boolean) => {
      const audio = audioRef.current;
      if (!audio) return;
      const token = ++loadToken.current;
      if (!signedIn) {
        setNotice(messages.signIn);
        return;
      }
      setLoading(true);
      let url = urls.current.get(trackId) ?? null;
      if (!url) {
        url = await getAudioUrl(trackId).catch(() => null);
        if (url) urls.current.set(trackId, url);
      }
      if (token !== loadToken.current) return;
      setLoading(false);
      if (!url) {
        setPlaying(false);
        setNotice(messages.noAudio);
        return;
      }
      audio.src = url;
      setEnvelope(null);
      setPalette((p) => nextPalette(p));
      // Analyse the beat a moment after playback starts, off the critical path.
      const signed = url;
      setTimeout(() => {
        void getEnvelope(trackId, signed).then((env) => {
          if (token === loadToken.current) setEnvelope(env);
        });
      }, 900);
      setTime(0);
      setDuration(byId.get(trackId)?.duration_seconds ?? 0);
      if (autoplay) audio.play().catch(() => setPlaying(false));
    },
    [byId, getAudioUrl, messages.noAudio, messages.signIn, setPalette, signedIn],
  );

  const play = useCallback(
    (trackId: string, list?: string[], shuffleMode?: boolean) => {
      const base = list && list.length ? list : queue.length ? baseQueue : [trackId];
      const mix = shuffleMode ?? shuffle;
      if (shuffleMode !== undefined) setShuffleState(shuffleMode);
      const order = mix ? shuffled(base, trackId) : base;
      const at = Math.max(0, order.indexOf(trackId));
      setBaseQueue(base);
      setQueue(order);
      setIndex(at);
      if (queue[index] === trackId && audioRef.current?.src) {
        audioRef.current.play().catch(() => undefined);
        return;
      }
      void load(trackId, true);
    },
    [baseQueue, index, load, queue, shuffle],
  );

  const goTo = useCallback(
    (i: number) => {
      if (!queue.length) return;
      const wrapped = (i + queue.length) % queue.length;
      setIndex(wrapped);
      void load(queue[wrapped], true);
    },
    [load, queue],
  );

  const next = useCallback(() => goTo(index + 1), [goTo, index]);
  const previous = useCallback(() => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 4) {
      audio.currentTime = 0;
      return;
    }
    goTo(index - 1);
  }, [goTo, index]);

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !current) return;
    if (!audio.src) return void load(current.id, true);
    if (audio.paused) audio.play().catch(() => undefined);
    else audio.pause();
  }, [current, load]);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(seconds)) return;
    audio.currentTime = Math.max(0, seconds);
    setTime(audio.currentTime);
  }, []);

  const setShuffle = useCallback(
    (on: boolean) => {
      setShuffleState(on);
      if (!queue.length) return;
      const id = queue[index];
      const order = on ? shuffled(baseQueue, id) : baseQueue;
      setQueue(order);
      setIndex(Math.max(0, order.indexOf(id)));
    },
    [baseQueue, index, queue],
  );

  const cycleRepeat = useCallback(() => setRepeat((r) => (r === "off" ? "all" : r === "all" ? "one" : "off")), []);

  const cycleRate = useCallback(() => {
    setRate((r) => {
      const next = PLAYBACK_RATES[(PLAYBACK_RATES.indexOf(r as (typeof PLAYBACK_RATES)[number]) + 1) % PLAYBACK_RATES.length];
      if (audioRef.current) audioRef.current.playbackRate = next;
      return next;
    });
  }, []);

  const setPlaybackRate = useCallback((r: number) => {
    const next = Math.min(2, Math.max(0.5, r));
    if (audioRef.current) audioRef.current.playbackRate = next;
    setRate(next);
  }, []);

  const skip = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = Math.max(0, Math.min((audio.duration || Infinity) - 0.5, audio.currentTime + seconds));
    setTime(audio.currentTime);
  }, []);

  const toggleFavorite = useCallback(
    (trackId: string) => {
      if (!signedIn) return setNotice(messages.signIn);
      const on = !favorites.includes(trackId);
      setFavorites((f) => (on ? [trackId, ...f] : f.filter((x) => x !== trackId)));
      void saveFavorite(trackId, on).then((saved) => {
        if (saved === null) setFavorites((f) => (on ? f.filter((x) => x !== trackId) : [trackId, ...f]));
      });
    },
    [favorites, messages.signIn, saveFavorite, signedIn],
  );

  // Ending: repeat one, move on, or stop after the last song.
  const onEnded = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (sleepAt === "end") {
      setSleepAt(null);
      setPlaying(false);
      return;
    }
    if (repeat === "one") {
      audio.currentTime = 0;
      audio.play().catch(() => undefined);
    } else if (index < queue.length - 1 || repeat === "all") goTo(index + 1);
    else setPlaying(false);
  }, [goTo, index, queue.length, repeat, sleepAt]);

  // Sleep timer: pause when the time is up (checked every few seconds; also drives the minutes shown).
  useEffect(() => {
    if (typeof sleepAt !== "number") return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= sleepAt) {
        audioRef.current?.pause();
        setSleepAt(null);
      }
    }, 5000);
    return () => clearInterval(id);
  }, [sleepAt]);
  const setSleep = useCallback((option: number | "end" | null) => {
    setNow(Date.now());
    setSleepAt(option === null || option === "end" ? option : Date.now() + option * 60_000);
  }, []);
  const sleep = sleepAt === null || sleepAt === "end" ? sleepAt : Math.max(1, Math.ceil((sleepAt - (now || sleepAt)) / 60_000));

  // Lock-screen / headset controls.
  useEffect(() => {
    if (!current || typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: current.title,
      artist: current.artist,
      album: "HaruKorea",
      artwork: current.cover_url ? [{ src: current.cover_url, sizes: "512x512" }] : [],
    });
    navigator.mediaSession.setActionHandler("play", toggle);
    navigator.mediaSession.setActionHandler("pause", toggle);
    navigator.mediaSession.setActionHandler("nexttrack", next);
    navigator.mediaSession.setActionHandler("previoustrack", previous);
  }, [current, next, previous, toggle]);

  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), 3200);
    return () => clearTimeout(id);
  }, [notice]);

  const value: MusicState = {
    tracks,
    byId,
    playlists,
    favorites,
    signedIn,
    mode,
    labels: labels ?? { player: "", noLyrics: "" },
    rate,
    cycleRate,
    setPlaybackRate,
    skip,
    sleep,
    setSleep,
    queue,
    index,
    current,
    playing,
    loading,
    time,
    duration,
    shuffle,
    repeat,
    showFa,
    playerOpen,
    notice,
    envelope,
    getAudio,
    play,
    toggle,
    next,
    previous,
    seek,
    setShuffle,
    cycleRepeat,
    setShowFa,
    openPlayer: setPlayerOpen,
    toggleFavorite,
    dismissNotice: () => setNotice(null),
  };

  return (
    <MusicContext.Provider value={value}>
      <div className="music-theme" style={paletteVars(palette) as CSSProperties}>
        {children}
      </div>
      <audio
        ref={audioRef}
        preload="auto"
        onPlay={() => setPlaying(true)}
        onLoadedData={(e) => {
          e.currentTarget.playbackRate = rate;
        }}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => Number.isFinite(e.currentTarget.duration) && setDuration(e.currentTarget.duration)}
        onWaiting={() => setLoading(true)}
        onPlaying={() => setLoading(false)}
        onEnded={onEnded}
        onError={() => {
          if (!audioRef.current?.src) return;
          if (retryThroughSite(audioRef.current)) return;
          if (current) urls.current.delete(current.id);
          setLoading(false);
          setPlaying(false);
          setNotice(messages.noAudio);
        }}
        className="hidden"
      />
    </MusicContext.Provider>
  );
}
