import "server-only";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type AdminRole = "superadmin" | "admin" | "editor" | "support" | "creator";
export type AdminPrincipal = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>> & { adminRole: AdminRole };

/** Emails allowed into /admin (ADMIN_EMAILS, comma-separated). */
function adminEmails() {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string | null | undefined) {
  return Boolean(email) && adminEmails().includes(email!.toLowerCase());
}

/**
 * Admins must pass a second factor (an authenticator-app code) before /admin opens.
 * ADMIN_MFA=off switches this off, as a break-glass if the authenticator is lost.
 */
export function adminMfaRequired() {
  // A break-glass bypass is allowed only during local development. Production
  // admin access must always reach aal2.
  return process.env.NODE_ENV === "production" ? true : process.env.ADMIN_MFA !== "off";
}

/** The environment allowlist is a bootstrap path for the first superadmin only. */
export async function getAdminCandidate() {
  const user = await getCurrentUser();
  if (!user) return null;
  if (isAdminEmail(user.email)) return { ...user, adminRole: "superadmin" as const };

  const store = supabaseAdmin();
  if (!store) return null;
  const { data, error } = await store.from("admin_roles").select("role").eq("user_id", user.id).maybeSingle();
  if (error || !data || !["superadmin", "admin", "editor", "support", "creator"].includes(data.role)) return null;
  return { ...user, adminRole: data.role as AdminRole };
}

/** True once this session has passed the second factor (Supabase "aal2"). */
export async function hasSecondFactor() {
  const supabase = await createClient();
  const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  return data?.currentLevel === "aal2";
}

/** The signed-in admin user, or null. Every admin page and server action must call this. */
export async function getAdminUser() {
  const user = await getAdminCandidate();
  if (!user) return null;
  if (adminMfaRequired() && !(await hasSecondFactor())) return null;
  return user;
}

export function hasAdminRole(user: AdminPrincipal | null, roles: AdminRole[]) {
  return Boolean(user && roles.includes(user.adminRole));
}
