import "server-only";
import { cookies, headers } from "next/headers";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { DEVICE_COOKIE } from "./limits";

export type DeviceRow = {
  id: string;
  device_id: string;
  user_agent: string | null;
  platform: "mobile" | "desktop" | null;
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

/** The signed-in user's activated devices: up to the licence's limit (one or two), none before activation. */
export async function getMyDevices(): Promise<DeviceRow[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("account_devices")
    .select("id, device_id, user_agent, platform, last_ip, created_at, last_seen_at")
    .is("removed_at", null)
    .order("created_at", { ascending: true });
  return (data ?? []) as DeviceRow[];
}
