"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { createTravelPlan, deleteTravelPlan, setTravelFavorite, setTravelLike, setTravelSave, setTravelSubscription, updateTravelPlan, type PlanInput } from "@/lib/travel/actions";
import type { TravelChannel, TravelData, TravelDestination, TravelPlan, TravelVideo } from "@/lib/travel/types";

type TravelState = TravelData & {
  byId: Map<string, TravelVideo>;
  channelById: Map<string, TravelChannel>;
  destById: Map<string, TravelDestination>;
  likesOf: (id: string) => number;
  subscribersOf: (cid: string) => number;
  toggleLike: (id: string) => void;
  toggleSave: (id: string) => void;
  toggleSubscribe: (cid: string) => void;
  toggleFavorite: (did: string) => void;
  createPlan: (p: PlanInput) => Promise<string | null>;
  savePlan: (id: string, p: PlanInput) => Promise<boolean>;
  removePlan: (id: string) => Promise<boolean>;
};

const Ctx = createContext<TravelState | null>(null);

export function useTravel(): TravelState {
  const c = useContext(Ctx);
  if (!c) throw new Error("useTravel outside TravelProvider");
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

/** Travel videos, destinations, guides and trips, plus this learner's likes, saves, follows, favourites and trip plans. */
export function TravelProvider({ data, children }: { data: TravelData; children: ReactNode }) {
  const byId = useMemo(() => new Map(data.videos.map((v) => [v.id, v])), [data.videos]);
  const channelById = useMemo(() => new Map(data.channels.map((c) => [c.id, c])), [data.channels]);
  const destById = useMemo(() => new Map(data.destinations.map((d) => [d.id, d])), [data.destinations]);
  const [liked, toggleLike] = useToggleList(data.liked, data.signedIn, setTravelLike);
  const [saved, toggleSave] = useToggleList(data.saved, data.signedIn, setTravelSave);
  const [subscribed, toggleSubscribe] = useToggleList(data.subscribed, data.signedIn, setTravelSubscription);
  const [favorites, toggleFavorite] = useToggleList(data.favorites, data.signedIn, setTravelFavorite);
  const [plans, setPlans] = useState<TravelPlan[]>(data.plans);

  const likesOf = useCallback((id: string) => (byId.get(id)?.likes ?? 0) + (liked.includes(id) ? 1 : 0) - (data.liked.includes(id) ? 1 : 0), [byId, data.liked, liked]);
  const subscribersOf = useCallback(
    (cid: string) => (channelById.get(cid)?.subscribers ?? 0) + (subscribed.includes(cid) ? 1 : 0) - (data.subscribed.includes(cid) ? 1 : 0),
    [channelById, data.subscribed, subscribed],
  );

  const createPlan = useCallback(async (p: PlanInput) => {
    const res = await createTravelPlan(p);
    if (!res) return null;
    setPlans((all) => [{ id: res.id, ...p }, ...all]);
    return res.id;
  }, []);
  const savePlan = useCallback(async (id: string, p: PlanInput) => {
    const ok = await updateTravelPlan(id, p);
    if (ok) setPlans((all) => all.map((x) => (x.id === id ? { id, ...p } : x)));
    return ok;
  }, []);
  const removePlan = useCallback(async (id: string) => {
    const ok = await deleteTravelPlan(id);
    if (ok) setPlans((all) => all.filter((x) => x.id !== id));
    return ok;
  }, []);

  const value: TravelState = { ...data, liked, saved, subscribed, favorites, plans, byId, channelById, destById, likesOf, subscribersOf, toggleLike, toggleSave, toggleSubscribe, toggleFavorite, createPlan, savePlan, removePlan };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
