/** Built-in avatars drawn as SVG (components/avatars/AvatarArt). */
export type PresetKey = "star" | "blossom" | "moon" | "sun" | "forest" | "river";
export const PRESET_KEYS: PresetKey[] = ["star", "blossom", "moon", "sun", "forest", "river"];

/** Portrait avatars: PNG files in public/avatars/portrait-01.png … portrait-20.png. */
export const PORTRAIT_COUNT = 20;
export const PORTRAIT_KEYS = Array.from({ length: PORTRAIT_COUNT }, (_, i) => `portrait-${String(i + 1).padStart(2, "0")}`) as `portrait-${string}`[];
export type PortraitKey = (typeof PORTRAIT_KEYS)[number];

/** Everything a profile can choose (Account → Edit Profile). Stored as profiles.avatar_key. */
export type AvatarKey = PresetKey | PortraitKey;
export const AVATAR_KEYS: AvatarKey[] = [...PRESET_KEYS, ...PORTRAIT_KEYS];

export function isAvatarKey(value: string | null | undefined): value is AvatarKey {
  return Boolean(value) && (AVATAR_KEYS as string[]).includes(value as string);
}

export function isPortraitKey(value: AvatarKey): value is PortraitKey {
  return value.startsWith("portrait-");
}

export const portraitSrc = (key: PortraitKey) => `/avatars/${key}.png`;
