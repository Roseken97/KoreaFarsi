"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { setFoodReaction, setFoodSave, setFoodSubscription } from "@/lib/food/actions";
import type { FoodChannel, FoodData, FoodTopic, FoodVideo } from "@/lib/food/types";

type FoodState = FoodData & {
  byId: Map<string, FoodVideo>;
  channelById: Map<string, FoodChannel>;
  topicById: Map<string, FoodTopic>;
  likesOf: (id: string) => number;
  savesOf: (id: string) => number;
  subscribersOf: (channelId: string) => number;
  react: (id: string, value: 1 | -1) => void;
  toggleSave: (id: string) => void;
  toggleSubscribe: (channelId: string) => void;
};

const Ctx = createContext<FoodState | null>(null);

export function useFood(): FoodState {
  const c = useContext(Ctx);
  if (!c) throw new Error("useFood outside FoodProvider");
  return c;
}

/** Food videos, channels and this learner's likes, saves and subscriptions (optimistic, rolled back on failure). */
export function FoodProvider({ data, children }: { data: FoodData; children: ReactNode }) {
  const byId = useMemo(() => new Map(data.videos.map((v) => [v.id, v])), [data.videos]);
  const channelById = useMemo(() => new Map(data.channels.map((c) => [c.id, c])), [data.channels]);
  const topicById = useMemo(() => new Map(data.topics.map((t) => [t.id, t])), [data.topics]);
  const [reactions, setReactions] = useState(data.reactions);
  const [saved, setSaved] = useState(data.saved);
  const [subscribed, setSubscribed] = useState(data.subscribed);

  // Server counts include this learner; adjust for what they changed since.
  const likesOf = useCallback((id: string) => (byId.get(id)?.likes ?? 0) + (reactions[id] === 1 ? 1 : 0) - (data.reactions[id] === 1 ? 1 : 0), [byId, data.reactions, reactions]);
  const savesOf = useCallback((id: string) => (byId.get(id)?.saves ?? 0) + (saved.includes(id) ? 1 : 0) - (data.saved.includes(id) ? 1 : 0), [byId, data.saved, saved]);
  const subscribersOf = useCallback(
    (cid: string) => (channelById.get(cid)?.subscribers ?? 0) + (subscribed.includes(cid) ? 1 : 0) - (data.subscribed.includes(cid) ? 1 : 0),
    [channelById, data.subscribed, subscribed],
  );

  const react = useCallback(
    (id: string, value: 1 | -1) => {
      if (!data.signedIn) return;
      const before = reactions[id];
      const next = before === value ? 0 : value;
      setReactions((r) => {
        const copy = { ...r };
        if (next === 0) delete copy[id];
        else copy[id] = next;
        return copy;
      });
      void setFoodReaction(id, next).then((ok) => {
        if (!ok)
          setReactions((r) => {
            const copy = { ...r };
            if (before) copy[id] = before;
            else delete copy[id];
            return copy;
          });
      });
    },
    [data.signedIn, reactions],
  );

  const toggleSave = useCallback(
    (id: string) => {
      if (!data.signedIn) return;
      const on = !saved.includes(id);
      setSaved((s) => (on ? [id, ...s] : s.filter((x) => x !== id)));
      void setFoodSave(id, on).then((ok) => !ok && setSaved((s) => (on ? s.filter((x) => x !== id) : [id, ...s])));
    },
    [data.signedIn, saved],
  );

  const toggleSubscribe = useCallback(
    (cid: string) => {
      if (!data.signedIn) return;
      const on = !subscribed.includes(cid);
      setSubscribed((s) => (on ? [...s, cid] : s.filter((x) => x !== cid)));
      void setFoodSubscription(cid, on).then((ok) => !ok && setSubscribed((s) => (on ? s.filter((x) => x !== cid) : [...s, cid])));
    },
    [data.signedIn, subscribed],
  );

  const value: FoodState = { ...data, reactions, saved, subscribed, byId, channelById, topicById, likesOf, savesOf, subscribersOf, react, toggleSave, toggleSubscribe };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
