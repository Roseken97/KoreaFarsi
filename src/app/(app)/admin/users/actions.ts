"use server";

import { revalidatePath } from "next/cache";
import { getAdminUser, hasAdminRole, isAdminEmail, type AdminRole } from "@/lib/admin";
import { isCreator } from "@/lib/preview";
import { SITE_URL } from "@/lib/seo";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { openTicketForUser } from "@/lib/tickets/system";
import type { TicketCategory } from "@/lib/tickets/types";

export type SendTicketResult = { ok: true } | { ok: false; error: "forbidden" | "invalid" | "generic" };
export type ControlResult = { ok: true } | { ok: false; error: "forbidden" | "self" | "invalid" | "generic" | "notCreator" | "last" };

const CATEGORIES: TicketCategory[] = ["technical", "billing", "courses", "account", "other"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function guard(roles: AdminRole[] = ["superadmin", "admin"]) {
  const [admin, store] = [await getAdminUser(), supabaseAdmin()];
  return admin && store && hasAdminRole(admin, roles) ? { admin, store } : null;
}

const MANAGED_ROLES: AdminRole[] = ["superadmin", "admin", "editor", "support", "creator"];

/** Only a superadmin can grant or revoke an administrative role. */
export async function setAdminRole(userId: string, role: AdminRole | null, reason = ""): Promise<ControlResult> {
  const ctx = await guard(["superadmin", "admin", "support"]);
  if (!ctx || !hasAdminRole(ctx.admin, ["superadmin"])) return { ok: false, error: "forbidden" };
  if (!UUID.test(userId) || (role !== null && !MANAGED_ROLES.includes(role))) return { ok: false, error: "invalid" };
  if (userId === ctx.admin.id) return { ok: false, error: "self" };

  const { data: target } = await ctx.store.auth.admin.getUserById(userId);
  if (!target.user) return { ok: false, error: "invalid" };
  const { data: old } = await ctx.store.from("admin_roles").select("role").eq("user_id", userId).maybeSingle();
  if (role === null) {
    const { error } = await ctx.store.from("admin_roles").delete().eq("user_id", userId);
    if (error) return { ok: false, error: "generic" };
  } else {
    const { error } = await ctx.store.from("admin_roles").upsert(
      { user_id: userId, role, granted_by: ctx.admin.id, updated_at: new Date().toISOString() },
      { onConflict: "user_id" },
    );
    if (error) return { ok: false, error: "generic" };
  }
  await ctx.store.from("admin_audit_log").insert({
    actor_id: ctx.admin.id,
    target_user_id: userId,
    action: role === null ? "revoke" : old?.role ? "change" : "grant",
    old_role: old?.role ?? null,
    new_role: role,
    reason: reason.trim().slice(0, 500) || null,
  });
  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/admin/users");
  return { ok: true };
}

/** An admin starts a ticket with a user; it shows up in the user's Support list and notifies them. */
export async function sendTicketToUser(userId: string, category: TicketCategory, subject: string, message: string): Promise<SendTicketResult> {
  const ctx = await guard();
  if (!ctx) return { ok: false, error: "forbidden" };

  const cleanSubject = subject.trim().slice(0, 120);
  const body = message.trim().slice(0, 4000);
  if (!UUID.test(userId) || !CATEGORIES.includes(category) || cleanSubject.length < 2 || body.length < 2) return { ok: false, error: "invalid" };

  const { data } = await ctx.store.auth.admin.getUserById(userId);
  if (!data.user) return { ok: false, error: "invalid" };

  const id = await openTicketForUser(ctx.store, { userId, category, subject: cleanSubject, body });
  if (!id) return { ok: false, error: "generic" };
  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/admin/tickets");
  return { ok: true };
}

/** Blocks or re-opens sign-in for an account. Admin accounts and the caller's own account can't be suspended here. */
export async function setUserSuspended(userId: string, suspended: boolean): Promise<ControlResult> {
  const ctx = await guard();
  if (!ctx) return { ok: false, error: "forbidden" };
  if (!UUID.test(userId)) return { ok: false, error: "invalid" };

  const { data } = await ctx.store.auth.admin.getUserById(userId);
  if (!data.user) return { ok: false, error: "invalid" };
  if (suspended && (userId === ctx.admin.id || isAdminEmail(data.user.email))) return { ok: false, error: "self" };

  // A century of ban stands in for "until further notice"; "none" lifts it.
  const { error } = await ctx.store.auth.admin.updateUserById(userId, { ban_duration: suspended ? "876000h" : "none" });
  if (error) {
    console.error("[admin/users] suspend:", error.message);
    return { ok: false, error: "generic" };
  }
  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/admin/users");
  return { ok: true };
}

/** Marks an account's email as confirmed (support case: the confirmation mail never arrived). */
export async function confirmUserEmail(userId: string): Promise<ControlResult> {
  const ctx = await guard();
  if (!ctx) return { ok: false, error: "forbidden" };
  if (!UUID.test(userId)) return { ok: false, error: "invalid" };
  const { error } = await ctx.store.auth.admin.updateUserById(userId, { email_confirm: true });
  if (error) {
    console.error("[admin/users] confirm email:", error.message);
    return { ok: false, error: "generic" };
  }
  revalidatePath(`/admin/users/${userId}`);
  revalidatePath("/admin/users", "layout");
  return { ok: true };
}

/** Sends the account the standard password-reset email. */
export async function sendPasswordReset(userId: string): Promise<ControlResult> {
  const ctx = await guard();
  if (!ctx) return { ok: false, error: "forbidden" };
  if (!UUID.test(userId)) return { ok: false, error: "invalid" };
  const { data } = await ctx.store.auth.admin.getUserById(userId);
  if (!data.user?.email) return { ok: false, error: "invalid" };
  const { error } = await ctx.store.auth.resetPasswordForEmail(data.user.email, { redirectTo: `${SITE_URL}/auth/callback?next=/auth/reset-password` });
  if (error) {
    console.error("[admin/users] password reset:", error.message);
    return { ok: false, error: "generic" };
  }
  return { ok: true };
}

/** Gives a user access to a product by hand (a book or a course) and tells them. */
export async function grantProductAccess(userId: string, productId: string): Promise<ControlResult> {
  const ctx = await guard();
  if (!ctx) return { ok: false, error: "forbidden" };
  if (!UUID.test(userId) || !UUID.test(productId)) return { ok: false, error: "invalid" };

  const { data: product } = await ctx.store.from("products").select("id, title, title_en, category").eq("id", productId).maybeSingle();
  if (!product) return { ok: false, error: "invalid" };

  const { error } = await ctx.store.from("user_library").upsert({ user_id: userId, product_id: productId, source: "manual", granted_by: ctx.admin.id }, { onConflict: "user_id,product_id" });
  if (error) {
    console.error("[admin/users] grant access:", error.message);
    return { ok: false, error: "generic" };
  }
  await ctx.store.from("notifications").insert({
    user_id: userId,
    title: `«${product.title}» برایت باز شد`,
    title_en: `"${product.title_en || product.title}" is now open for you`,
    href: product.category === "course" ? "/courses" : "/library",
  });
  revalidatePath(`/admin/users/${userId}`);
  return { ok: true };
}

export async function revokeProductAccess(userId: string, productId: string): Promise<ControlResult> {
  const ctx = await guard();
  if (!ctx) return { ok: false, error: "forbidden" };
  if (!UUID.test(userId) || !UUID.test(productId)) return { ok: false, error: "invalid" };
  const { error } = await ctx.store.from("user_library").delete().eq("user_id", userId).eq("product_id", productId);
  if (error) {
    console.error("[admin/users] revoke access:", error.message);
    return { ok: false, error: "generic" };
  }
  revalidatePath(`/admin/users/${userId}`);
  return { ok: true };
}

/** Rejects an open purchase request (it stays in the table as "cancelled"). */
export async function rejectPurchaseRequest(requestId: string): Promise<ControlResult> {
  const ctx = await guard();
  if (!ctx) return { ok: false, error: "forbidden" };
  if (!UUID.test(requestId)) return { ok: false, error: "invalid" };
  const { error } = await ctx.store.from("purchase_requests").update({ status: "cancelled" }).eq("id", requestId).in("status", ["new", "contacted"]);
  if (error) {
    console.error("[admin/users] reject request:", error.message);
    return { ok: false, error: "generic" };
  }
  revalidatePath("/admin/users", "layout");
  revalidatePath("/admin/orders");
  return { ok: true };
}

/**
 * Gives or takes away creator access (seeing items marked Preview). Only a creator can change it,
 * and the last creator can't be removed, so the preview never gets locked out.
 */
export async function setCreatorAccess(userId: string, enabled: boolean): Promise<ControlResult> {
  const ctx = await guard(["superadmin", "admin", "creator"]);
  if (!ctx) return { ok: false, error: "forbidden" };
  if (!UUID.test(userId)) return { ok: false, error: "invalid" };
  if (!(await isCreator())) return { ok: false, error: "notCreator" };

  if (enabled) {
    const { data } = await ctx.store.auth.admin.getUserById(userId);
    if (!data.user) return { ok: false, error: "invalid" };
    const { error } = await ctx.store.from("creators").upsert({ user_id: userId, granted_by: ctx.admin.id }, { onConflict: "user_id" });
    if (error) {
      console.error("[admin/users] grant creator:", error.message);
      return { ok: false, error: "generic" };
    }
  } else {
    const { count } = await ctx.store.from("creators").select("user_id", { count: "exact", head: true });
    if ((count ?? 0) <= 1) return { ok: false, error: "last" };
    const { error } = await ctx.store.from("creators").delete().eq("user_id", userId);
    if (error) {
      console.error("[admin/users] revoke creator:", error.message);
      return { ok: false, error: "generic" };
    }
  }
  revalidatePath(`/admin/users/${userId}`);
  return { ok: true };
}
