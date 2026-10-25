/**
 * How many devices a licence may be active on at the same time. The value lives on each licence
 * (licences.max_devices, supabase/migrations/0031_licence_devices_and_replacement.sql), which is
 * what activate_licence() enforces; admins switch it from the user panel. New licences get two.
 */
export type MaxDevices = 1 | 2;
export const DEFAULT_MAX_DEVICES: MaxDevices = 2;

export const asMaxDevices = (n: unknown): MaxDevices => (n === 1 ? 1 : 2);

/** Random per-browser id: the "device" a licence is activated on. httpOnly, read on the server only. */
export const DEVICE_COOKIE = "kf_device";

/** Where a licensed account's unregistered browser enters the licence code. */
export const VERIFY_DEVICE_PATH = "/auth/verify-device";
