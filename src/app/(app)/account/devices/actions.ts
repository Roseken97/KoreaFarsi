"use server";

import { revalidatePath } from "next/cache";
import { deviceRequestInfo } from "@/lib/devices/server";
import { createClient } from "@/lib/supabase/server";

export type RemoveResult = "ok" | "current" | "limit_reached" | "error";

/** Frees a device seat. The database refuses this browser's own seat and enforces the monthly change limit. */
export async function removeDevice(id: string): Promise<RemoveResult> {
  const supabase = await createClient();
  const { deviceId } = await deviceRequestInfo();
  const { data, error } = await supabase.rpc("remove_device", { p_id: id, p_current_device_id: deviceId });
  if (error) {
    console.error("[devices] remove:", error.message);
    return "error";
  }
  if (data === "ok") revalidatePath("/account/devices");
  return data === "ok" || data === "current" || data === "limit_reached" ? data : "error";
}
