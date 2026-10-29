"use server";

import { revalidatePath, updateTag } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { SITE_COPY_TAG } from "@/lib/site-copy/queries";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { CARD_IMAGE_LOCALE, CARD_IMAGE_PREFIX, CARD_VIDEO_PREFIX, isCardImageSlot, pickCardImages, slotTakesVideo, type CardImages, type CardVideos } from "./slots";

export type CardImageResult = { ok: true } | { ok: false; error: "forbidden" | "slot" | "generic" };

async function guard() {
  const admin = await getAdminUser();
  const store = supabaseAdmin();
  return admin && store ? { admin, store } : null;
}

/** Fresh (uncached) photos and videos for the editor. */
export async function listCardImagesAdmin(): Promise<{ images: CardImages; videos: CardVideos }> {
  const g = await guard();
  if (!g) return { images: {}, videos: {} };
  const { data, error } = await g.store.from("site_copy").select("key, value").eq("locale", CARD_IMAGE_LOCALE).or(`key.like.${CARD_IMAGE_PREFIX}*,key.like.${CARD_VIDEO_PREFIX}*`);
  if (error) {
    console.error("[admin/card-images] list:", error.message);
    return { images: {}, videos: {} };
  }
  const rows = Object.fromEntries((data ?? []).map((r) => [r.key, r.value]));
  return { images: pickCardImages(rows), videos: pickCardImages(rows, CARD_VIDEO_PREFIX) };
}

/** Sets a card's photo or video, or clears it (null); with neither, the plain color card shows again. */
export async function saveCardImage(slot: string, url: string | null, kind: "image" | "video" = "image"): Promise<CardImageResult> {
  const g = await guard();
  if (!g) return { ok: false, error: "forbidden" };
  if (!isCardImageSlot(slot) || (kind === "video" && !slotTakesVideo(slot))) return { ok: false, error: "slot" };

  const key = (kind === "video" ? CARD_VIDEO_PREFIX : CARD_IMAGE_PREFIX) + slot;
  const { error } = url
    ? await g.store.from("site_copy").upsert({ key, locale: CARD_IMAGE_LOCALE, value: url, updated_at: new Date().toISOString(), updated_by: g.admin.id })
    : await g.store.from("site_copy").delete().eq("key", key).eq("locale", CARD_IMAGE_LOCALE);
  if (error) {
    console.error("[admin/card-images] save:", error.message);
    return { ok: false, error: "generic" };
  }
  updateTag(SITE_COPY_TAG);
  revalidatePath("/", "layout");
  return { ok: true };
}
