import type { LyricLine } from "@/lib/music/types";
import type { Chapter } from "@/lib/podcast/types";

export const TRAVEL_CATEGORIES = ["vlogs", "guides", "tips"] as const;
export type TravelCategory = (typeof TRAVEL_CATEGORIES)[number];
export const TRAVEL_REGIONS = ["asia", "europe", "america", "africa", "oceania", "middle_east", "other"] as const;
export type TravelRegion = (typeof TRAVEL_REGIONS)[number];
export const GUIDE_KINDS = ["tips", "itineraries", "budget", "packing", "visa"] as const;
export type GuideKind = (typeof GUIDE_KINDS)[number];

export type TravelChannel = { id: string; name: string; name_en: string | null; avatar_url: string | null; is_verified: boolean; subscribers: number };
export type TravelDestination = { id: string; name: string; name_en: string | null; country_code: string | null; region: TravelRegion; image_url: string | null; description: string | null; description_en: string | null; is_popular: boolean };

/** A video as the learner's browser gets it (no storage path). */
export type TravelVideo = {
  id: string;
  channel_id: string | null;
  destination_id: string | null;
  category: TravelCategory;
  title: string;
  title_en: string | null;
  description: string | null;
  description_en: string | null;
  tags: string[];
  thumbnail_url: string | null;
  duration_seconds: number | null;
  transcript: LyricLine[];
  chapters: Chapter[];
  place_name: string | null;
  lat: number | null;
  lng: number | null;
  views: number;
  likes: number;
  saves: number;
  comments: number;
  is_new: boolean;
  is_featured: boolean;
};

export type TravelGuide = { id: string; kind: GuideKind; destination_id: string | null; title: string; title_en: string | null; body: string | null; body_en: string | null; cover_url: string | null };
export type TravelTrip = { id: string; destination_id: string | null; title: string; title_en: string | null; subtitle: string | null; subtitle_en: string | null; cover_url: string | null; days: number | null; body: string | null; body_en: string | null; video_ids: string[] };

export type PlanItem = { id: string; day: number | null; text: string; done: boolean };
export type TravelPlan = { id: string; title: string; destination_id: string | null; start_date: string | null; end_date: string | null; items: PlanItem[]; video_ids: string[]; notes: string | null };

export type TravelComment = { id: string; body: string; created_at: string; author: string; mine: boolean };

export type TravelData = {
  channels: TravelChannel[];
  destinations: TravelDestination[];
  videos: TravelVideo[];
  guides: TravelGuide[];
  trips: TravelTrip[];
  plans: TravelPlan[];
  liked: string[];
  saved: string[];
  subscribed: string[];
  favorites: string[];
  signedIn: boolean;
  isAdmin: boolean;
};

/** Admin rows. */
export type TravelVideoRow = Omit<TravelVideo, "likes" | "saves" | "comments"> & { video_path: string | null; is_available: boolean; is_preview: boolean; sort_order: number };
export type TravelChannelRow = Omit<TravelChannel, "subscribers"> & { sort_order: number };
export type TravelDestinationRow = TravelDestination & { sort_order: number };
export type TravelGuideRow = TravelGuide & { is_available: boolean; sort_order: number };
export type TravelTripRow = TravelTrip & { is_available: boolean; sort_order: number };

/** 🇯🇵 from "JP". */
export function flagOf(code: string | null): string {
  if (!code || !/^[A-Z]{2}$/.test(code)) return "";
  return String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}
