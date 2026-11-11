"use client";

import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { addStoryMark, deleteStoryMark, saveStoryEpisodeProgress, saveStoryProgress, setStoryFavorite } from "@/lib/story/actions";
import type { StoryBook, StoryChapter, StoryData, StoryEpisode, StoryMark, StoryProgress } from "@/lib/story/types";

/* ---------- reading settings (per device) ---------- */

export type ReadTheme = "light" | "sepia" | "dark";
export type ReadSettings = { showKo: boolean; showFa: boolean; size: 0 | 1 | 2; theme: ReadTheme };
const DEFAULTS: ReadSettings = { showKo: true, showFa: true, size: 1, theme: "light" };
const KEY = "kf-story-settings";
let cached: ReadSettings | null = null;
const listeners = new Set<() => void>();

function readSettings(): ReadSettings {
  if (cached) return cached;
  try {
    const raw = localStorage.getItem(KEY);
    cached = raw ? { ...DEFAULTS, ...(JSON.parse(raw) as Partial<ReadSettings>) } : DEFAULTS;
  } catch {
    cached = DEFAULTS;
  }
  return cached;
}
function writeSettings(next: ReadSettings) {
  cached = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* private mode: keep it for this visit */
  }
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

/* ---------- state ---------- */

type StoryState = StoryData & {
  bookById: Map<string, StoryBook>;
  chapterById: Map<string, StoryChapter>;
  chaptersOf: (bookId: string) => StoryChapter[];
  episodesOf: (chapterId: string) => StoryEpisode[];
  episodeById: Map<string, StoryEpisode>;
  saveEpisodeProgress: (bookId: string, chapterId: string, episodeId: string, pageIndex: number) => void;
  progressOf: (bookId: string) => StoryProgress | undefined;
  toggleFavorite: (bookId: string) => void;
  saveProgress: (bookId: string, chapterId: string, position: number) => void;
  addMark: (chapterId: string, page: number, note: string | null) => Promise<boolean>;
  removeMark: (id: string) => Promise<boolean>;
  settings: ReadSettings;
  setSettings: (patch: Partial<ReadSettings>) => void;
};

const Ctx = createContext<StoryState | null>(null);

export function useStory(): StoryState {
  const c = useContext(Ctx);
  if (!c) throw new Error("useStory outside StoryProvider");
  return c;
}

/** Korea Story books and chapters, plus this learner's favourites, place in each book, bookmarks/notes and reading settings. */
export function StoryProvider({ data, children }: { data: StoryData; children: ReactNode }) {
  const bookById = useMemo(() => new Map(data.books.map((b) => [b.id, b])), [data.books]);
  const chapterById = useMemo(() => new Map(data.chapters.map((c) => [c.id, c])), [data.chapters]);
  const byBook = useMemo(() => {
    const m = new Map<string, StoryChapter[]>();
    for (const c of data.chapters) m.set(c.book_id, [...(m.get(c.book_id) ?? []), c]);
    return m;
  }, [data.chapters]);
  const episodeById = useMemo(() => new Map(data.episodes.map((e) => [e.id, e])), [data.episodes]);
  const byChapter = useMemo(() => {
    const m = new Map<string, StoryEpisode[]>();
    for (const e of data.episodes) m.set(e.chapter_id, [...(m.get(e.chapter_id) ?? []), e]);
    return m;
  }, [data.episodes]);
  const [favorites, setFavorites] = useState(data.favorites);
  const [progress, setProgress] = useState(data.progress);
  const [marks, setMarks] = useState<StoryMark[]>(data.marks);
  const settings = useSyncExternalStore(subscribe, readSettings, () => DEFAULTS);

  const toggleFavorite = useCallback(
    (bookId: string) => {
      if (!data.signedIn) return;
      const on = !favorites.includes(bookId);
      setFavorites((f) => (on ? [bookId, ...f] : f.filter((x) => x !== bookId)));
      void setStoryFavorite(bookId, on).then((ok) => !ok && setFavorites((f) => (on ? f.filter((x) => x !== bookId) : [bookId, ...f])));
    },
    [data.signedIn, favorites],
  );

  const saveProgress = useCallback(
    (bookId: string, chapterId: string, position: number) => {
      if (!data.signedIn) return;
      const row = { book_id: bookId, chapter_id: chapterId, position, updated_at: new Date().toISOString() };
      setProgress((p) => [row, ...p.filter((x) => x.book_id !== bookId)]);
      void saveStoryProgress(bookId, chapterId, position);
    },
    [data.signedIn],
  );

  const saveEpisodeProgress = useCallback(
    (bookId: string, chapterId: string, episodeId: string, pageIndex: number) => {
      if (!data.signedIn) return;
      const row = { book_id: bookId, chapter_id: chapterId, position: 0, updated_at: new Date().toISOString(), episode_id: episodeId, page_index: pageIndex };
      setProgress((p) => [row, ...p.filter((x) => x.book_id !== bookId)]);
      void saveStoryEpisodeProgress(bookId, chapterId, episodeId, pageIndex);
    },
    [data.signedIn],
  );

  const addMark = useCallback(async (chapterId: string, page: number, note: string | null) => {
    const res = await addStoryMark(chapterId, page, note);
    if (res) setMarks((m) => [{ id: res.id, chapter_id: chapterId, page, note: note?.trim() || null, created_at: res.created_at }, ...m]);
    return !!res;
  }, []);
  const removeMark = useCallback(async (id: string) => {
    const ok = await deleteStoryMark(id);
    if (ok) setMarks((m) => m.filter((x) => x.id !== id));
    return ok;
  }, []);

  const value: StoryState = {
    ...data,
    favorites,
    progress,
    marks,
    bookById,
    chapterById,
    chaptersOf: (id) => byBook.get(id) ?? [],
    episodesOf: (id) => byChapter.get(id) ?? [],
    episodeById,
    saveEpisodeProgress,
    progressOf: (id) => progress.find((p) => p.book_id === id),
    toggleFavorite,
    saveProgress,
    addMark,
    removeMark,
    settings,
    setSettings: (patch) => writeSettings({ ...readSettings(), ...patch }),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
