import "server-only";
import { getCopyOverrides } from "@/lib/site-copy/queries";
import { CARD_IMAGE_LOCALE, CARD_VIDEO_PREFIX, pickCardImages, type CardImages, type CardVideos } from "./slots";

/** The uploaded card photos (empty slots keep the plain color card). */
export async function getCardImages(): Promise<CardImages> {
  return pickCardImages(await getCopyOverrides(CARD_IMAGE_LOCALE));
}

/** The uploaded card videos; each plays muted on a loop over its card, with the photo as poster. */
export async function getCardVideos(): Promise<CardVideos> {
  return pickCardImages(await getCopyOverrides(CARD_IMAGE_LOCALE), CARD_VIDEO_PREFIX);
}
