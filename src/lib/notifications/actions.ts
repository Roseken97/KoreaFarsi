"use server";

import { revalidatePath } from "next/cache";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** Add the one-time welcome notification for a newly onboarded learner. */
export async function ensureWelcomeNotification(userId: string): Promise<void> {
  const admin = supabaseAdmin();
  if (!admin || !userId) return;
  const href = "/account/help/guide#welcome";
  const { data: existing } = await admin.from("notifications").select("id").eq("user_id", userId).eq("href", href).limit(1);
  if (existing?.length) return;
  const { error } = await admin.from("notifications").insert({
    user_id: userId,
    title: "به پلتفرم اختصاصی کوریافارسی خوش اومدی! 🎉",
    title_en: "Welcome to KoreaFarsi’s dedicated platform! 🎉",
    body: "برای آشنایی با اپلیکیشن و امکاناتش، سری به راهنمای اپلیکیشن بزن. دوره‌ها هم به‌زودی شروع می‌شن؛ خوشحالیم که اینجایی!",
    body_en: "Check out the app guide to get familiar with everything. Courses are starting soon — we’re happy you’re here!",
    href,
  });
  if (error) console.error("[notifications] welcome:", error.message);
}

export async function markNotificationRead(id: string): Promise<{ ok: boolean }> {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) return { ok: false };
  const { error } = await supabase.from("notifications").update({ is_read: true }).eq("id", id).eq("user_id", user.id);
  if (error) return { ok: false };
  revalidatePath("/notifications");
  return { ok: true };
}

export async function markAllNotificationsRead(): Promise<{ ok: boolean }> {
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) return { ok: false };
  const { error } = await supabase.from("notifications").update({ is_read: true }).eq("user_id", user.id).eq("is_read", false);
  if (error) return { ok: false };
  revalidatePath("/notifications");
  return { ok: true };
}
