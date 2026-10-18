/**
 * Account licence limits. Mirrors device_slots() / device_replacements() in
 * supabase/migrations/0025_account_devices.sql, which is what enforces them.
 */
export const DEVICE_SLOTS = 2;
/** Seats that can be freed (device replaced or removed) per 30 days. */
export const DEVICE_REPLACEMENTS = 2;

/** Random per-browser id: the "device" a seat belongs to. httpOnly, read on the server only. */
export const DEVICE_COOKIE = "kf_device";

/** Where an unregistered browser proves email access before it gets a seat. */
export const VERIFY_DEVICE_PATH = "/auth/verify-device";
