/** Built-in avatars drawn as SVG (components/avatars/AvatarArt). */
export type PresetKey = "star" | "blossom" | "moon" | "sun" | "forest" | "river";
export const PRESET_KEYS: PresetKey[] = ["star", "blossom", "moon", "sun", "forest", "river"];

/** Portrait avatars: PNG files in public/avatars/portrait-01.png … portrait-20.png. */
export const PORTRAIT_COUNT = 20;
export const PORTRAIT_KEYS = Array.from({ length: PORTRAIT_COUNT }, (_, i) => `portrait-${String(i + 1).padStart(2, "0")}`) as `portrait-${string}`[];
export type PortraitKey = (typeof PORTRAIT_KEYS)[number];

/** Any avatar key a profile may already store. */
export type AvatarKey = PresetKey | PortraitKey;

/** What the profile picker offers (Account → Edit Profile). Built-in presets are no longer offered, but still display where they were chosen before. */
export const AVATAR_KEYS: AvatarKey[] = [...PORTRAIT_KEYS];

export function isAvatarKey(value: string | null | undefined): value is AvatarKey {
  return Boolean(value) && ([...PRESET_KEYS, ...PORTRAIT_KEYS] as string[]).includes(value as string);
}

export function isPortraitKey(value: AvatarKey): value is PortraitKey {
  return value.startsWith("portrait-");
}

export const portraitSrc = (key: PortraitKey) => `/avatars/${key}.png`;
