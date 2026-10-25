"use server";

import { deviceRequestInfo } from "@/lib/devices/server";
import { createClient } from "@/lib/supabase/server";

export type ActivateResult = "ok" | "no_licence" | "revoked" | "invalid_code" | "device_taken" | "wrong_platform" | "platform_taken" | "error";

/** Activates the account's licence on this browser with its code (checked in activate_licence()). */
export async function activateLicence(code: string): Promise<ActivateResult> {
  const supabase = await createClient();
  const { deviceId, ip, userAgent } = await deviceRequestInfo();
  if (!deviceId) return "error";
  const { data, error } = await supabase.rpc("activate_licence", {
    p_code: code.slice(0, 64),
    p_device_id: deviceId,
    p_ip: ip,
    p_user_agent: userAgent,
  });
  if (error) {
    console.error("[licences] activate:", error.message);
    return "error";
  }
  return data === "ok" ||
    data === "no_licence" ||
    data === "revoked" ||
    data === "invalid_code" ||
    data === "device_taken" ||
    data === "wrong_platform" ||
    data === "platform_taken"
    ? data
    : "error";
}
