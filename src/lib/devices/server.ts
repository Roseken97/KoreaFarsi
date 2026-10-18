import "server-only";
import { cookies, headers } from "next/headers";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { DEVICE_COOKIE } from "./limits";

export type DeviceRow = {
  id: string;
  device_id: string;
  user_agent: string | null;
  last_ip: string | null;
  created_at: string;
  last_seen_at: string;
};

/** This browser's device id plus the IP and user agent the database functions record. */
export async function deviceRequestInfo() {
  const [cookieStore, h] = await Promise.all([cookies(), headers()]);
  return {
    deviceId: cookieStore.get(DEVICE_COOKIE)?.value ?? "",
    ip: (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip"),
    userAgent: h.get("user-agent"),
  };
}

/** The signed-in user's registered devices and how many seats they freed in the last 30 days. */
export async function getMyDevices(): Promise<{ devices: DeviceRow[]; replacementsUsed: number }> {
  if (!isSupabaseConfigured) return { devices: [], replacementsUsed: 0 };
  const supabase = await createClient();
  const [{ data: devices }, { data: used }] = await Promise.all([
    supabase
      .from("account_devices")
      .select("id, device_id, user_agent, last_ip, created_at, last_seen_at")
      .is("removed_at", null)
      .order("created_at", { ascending: true }),
    supabase.rpc("my_device_replacements_used"),
  ]);
  return { devices: (devices ?? []) as DeviceRow[], replacementsUsed: typeof used === "number" ? used : 0 };
}
