/**
 * How many devices a licence may be active on at the same time. The value lives on each licence
 * (licences.max_devices, supabase/migrations/0031_licence_devices_and_replacement.sql), which is
 * what activate_licence() enforces; admins switch it from the user panel. New licences get two.
 */
export type MaxDevices = 1 | 2;
export const DEFAULT_MAX_DEVICES: MaxDevices = 2;

export const asMaxDevices = (n: unknown): MaxDevices => (n === 1 ? 1 : 2);

/** Where a licence may be installed (licences.platform_mode, migration 0032). 'split' = one mobile and one desktop. */
export type PlatformMode = "any" | "mobile" | "desktop" | "split";
export const PLATFORM_MODES: PlatformMode[] = ["any", "mobile", "desktop", "split"];
export type DevicePlatform = "mobile" | "desktop";

export const asPlatformMode = (v: unknown): PlatformMode => (PLATFORM_MODES as unknown[]).includes(v) ? (v as PlatformMode) : "any";
/** Mirrors device_platform() in migration 0032: phones and tablets are "mobile", everything else "desktop". */
export const devicePlatform = (userAgent: string | null | undefined): DevicePlatform => (/(android|iphone|ipad|ipod|mobile)/i.test(userAgent ?? "") ? "mobile" : "desktop");
export const asDevicePlatform = (v: unknown): DevicePlatform | null => (v === "mobile" || v === "desktop" ? v : null);

type LimitMessages = { devices: { limit: { one: string; two: string }; platformMode: Record<PlatformMode, string> } };

/** "Two devices at once (Mobile only)": the licence's limit in words, for the activation page and the licence page. */
export function licenceLimitText(m: LimitMessages, max: MaxDevices, mode: PlatformMode) {
  const count = max === 1 ? m.devices.limit.one : m.devices.limit.two;
  return mode === "any" ? count : `${count} (${m.devices.platformMode[mode]})`;
}

/** Random per-browser id: the "device" a licence is activated on. httpOnly, read on the server only. */
export const DEVICE_COOKIE = "kf_device";

/** Where a licensed account's unregistered browser enters the licence code. */
export const VERIFY_DEVICE_PATH = "/auth/verify-device";
