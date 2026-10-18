"use server";

import { deviceRequestInfo } from "@/lib/devices/server";
import { createClient } from "@/lib/supabase/server";

export type RegisterResult = "ok" | "need_code" | "slots_full" | "limit_reached" | "error";

/** Gives this browser a device seat. Only works within 15 minutes of entering an emailed code (checked in register_device()). */
export async function registerThisDevice(replaceId?: string): Promise<RegisterResult> {
  const supabase = await createClient();
  const { deviceId, ip, userAgent } = await deviceRequestInfo();
  if (!deviceId) return "error";
  const { data, error } = await supabase.rpc("register_device", {
    p_device_id: deviceId,
    p_ip: ip,
    p_user_agent: userAgent,
    p_replace: replaceId ?? null,
  });
  if (error) {
    console.error("[devices] register:", error.message);
    return "error";
  }
  return data === "ok" || data === "need_code" || data === "slots_full" || data === "limit_reached" ? data : "error";
}
