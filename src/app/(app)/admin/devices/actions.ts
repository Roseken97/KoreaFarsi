"use server";

import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type ResetResult = { ok: true } | { ok: false; error: "forbidden" | "generic" };

/**
 * Support reset (lost phone, used-up changes): deletes the account's seats so
 * its next browser registers without a code, and restarts the monthly change count.
 */
export async function resetAccountDevices(userId: string): Promise<ResetResult> {
  const [admin, store] = [await getAdminUser(), supabaseAdmin()];
  if (!admin || !store) return { ok: false, error: "forbidden" };

  const { error } = await store.from("account_devices").delete().eq("user_id", userId);
  const { error: logError } = error ? { error: null } : await store.from("device_events").insert({ user_id: userId, device_id: "admin", kind: "reset" });
  if (error || logError) {
    console.error("[admin] reset devices:", (error ?? logError)?.message);
    return { ok: false, error: "generic" };
  }
  revalidatePath("/admin/devices");
  return { ok: true };
}
