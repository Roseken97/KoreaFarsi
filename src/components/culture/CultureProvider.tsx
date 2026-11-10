"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { createCultureList, deleteCultureList, setCultureLike, setCultureSave, setCultureSubscription, updateCultureList } from "@/lib/culture/actions";
import type { CultureChannel, CultureData, CultureUserList, CultureVideo } from "@/lib/culture/types";

type CultureState = CultureData & {
  byId: Map<string, CultureVideo>;
  channelById: Map<string, CultureChannel>;
  likesOf: (id: string) => number;
  subscribersOf: (cid: string) => number;
  toggleLike: (id: string) => void;
  toggleSave: (id: string) => void;
  toggleSubscribe: (cid: string) => void;
  createList: (title: string, videoIds: string[]) => Promise<string | null>;
  saveList: (id: string, title: string, videoIds: string[]) => Promise<boolean>;
  removeList: (id: string) => Promise<boolean>;
};

const Ctx = createContext<CultureState | null>(null);

export function useCulture(): CultureState {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCulture outside CultureProvider");
  return c;
}

function useToggleList(initial: string[], signedIn: boolean, save: (id: string, on: boolean) => Promise<boolean>) {
  const [list, setList] = useState(initial);
  const toggle = useCallback(
    (id: string) => {
      if (!signedIn) return;
      const on = !list.includes(id);
      setList((l) => (on ? [id, ...l] : l.filter((x) => x !== id)));
      void save(id, on).then((ok) => !ok && setList((l) => (on ? l.filter((x) => x !== id) : [id, ...l])));
    },
    [list, save, signedIn],
  );
  return [list, toggle] as const;
}

/** Culture videos, channels and playlists, plus this learner's likes, saves, follows and own playlists (optimistic). */
export function CultureProvider({ data, children }: { data: CultureData; children: ReactNode }) {
  const byId = useMemo(() => new Map(data.videos.map((v) => [v.id, v])), [data.videos]);
  const channelById = useMemo(() => new Map(data.channels.map((c) => [c.id, c])), [data.channels]);
  const [liked, toggleLike] = useToggleList(data.liked, data.signedIn, setCultureLike);
  const [saved, toggleSave] = useToggleList(data.saved, data.signedIn, setCultureSave);
  const [subscribed, toggleSubscribe] = useToggleList(data.subscribed, data.signedIn, setCultureSubscription);
  const [lists, setLists] = useState<CultureUserList[]>(data.lists);

  // Server counts include this learner; adjust for what they changed since.
  const likesOf = useCallback((id: string) => (byId.get(id)?.likes ?? 0) + (liked.includes(id) ? 1 : 0) - (data.liked.includes(id) ? 1 : 0), [byId, data.liked, liked]);
  const subscribersOf = useCallback(
    (cid: string) => (channelById.get(cid)?.subscribers ?? 0) + (subscribed.includes(cid) ? 1 : 0) - (data.subscribed.includes(cid) ? 1 : 0),
    [channelById, data.subscribed, subscribed],
  );

  const createList = useCallback(async (title: string, videoIds: string[]) => {
    const id = await createCultureList(title, videoIds);
    if (id) setLists((l) => [{ id, title: title.trim() || "—", video_ids: videoIds }, ...l]);
    return id;
  }, []);
  const saveList = useCallback(async (id: string, title: string, videoIds: string[]) => {
    const ok = await updateCultureList(id, title, videoIds);
    if (ok) setLists((l) => l.map((x) => (x.id === id ? { ...x, title, video_ids: videoIds } : x)));
    return ok;
  }, []);
  const removeList = useCallback(async (id: string) => {
    const ok = await deleteCultureList(id);
    if (ok) setLists((l) => l.filter((x) => x.id !== id));
    return ok;
  }, []);

  const value: CultureState = { ...data, liked, saved, subscribed, lists, byId, channelById, likesOf, subscribersOf, toggleLike, toggleSave, toggleSubscribe, createList, saveList, removeList };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
