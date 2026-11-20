"use server";

import { isAdminEmail } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createClient, getCurrentUser } from "@/lib/supabase/server";

export type DeleteResult = { ok: true } | { ok: false; error: "auth" | "confirm" | "admin" | "unavailable" | "failed" };

/**
 * Deletes the signed-in learner's account for good. The learner confirms by typing their email. Removing the user
 * from Supabase Auth removes, through the database's cascades, everything tied to the account (profile, progress,
 * bookmarks, notes, likes, comments, tickets, licences, AI history…); records that must stay for the shop's books
 * (purchase requests) keep no link to the person. Admin accounts can't be deleted here, so the panel can't be locked
 * out by mistake.
 */
export async function deleteMyAccount(confirmEmail: string): Promise<DeleteResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "auth" };
  const typed = String(confirmEmail ?? "").trim().toLowerCase();
  if (!user.email || typed !== user.email.toLowerCase()) return { ok: false, error: "confirm" };
  if (isAdminEmail(user.email)) return { ok: false, error: "admin" };
  const store = supabaseAdmin();
  if (!store) return { ok: false, error: "unavailable" };

  const { error } = await store.auth.admin.deleteUser(user.id);
  if (error) {
    console.error("[account] delete failed:", error.message);
    return { ok: false, error: "failed" };
  }
  console.info("[account] an account was deleted by its owner");
  // The session's tokens no longer belong to anyone; clear the cookies too.
  try {
    await (await createClient()).auth.signOut();
  } catch {}
  return { ok: true };
}
