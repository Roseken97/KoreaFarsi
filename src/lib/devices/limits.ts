/**
 * Account licence limits. Mirrors device_slots() in supabase/migrations/0026_licences.sql,
 * which is what enforces it. Moving a licence to another device is a support reset only.
 */
export const DEVICE_SLOTS = 1;

/** Random per-browser id: the "device" a licence is activated on. httpOnly, read on the server only. */
export const DEVICE_COOKIE = "kf_device";

/** Where a licensed account's unregistered browser enters the licence code. */
export const VERIFY_DEVICE_PATH = "/auth/verify-device";
