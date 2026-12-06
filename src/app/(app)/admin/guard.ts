import "server-only";
import { redirect } from "next/navigation";
import { getAdminUser, hasAdminRole, type AdminRole } from "@/lib/admin";
import { hasServiceRole } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getCurrentUser } from "@/lib/supabase/server";

/** Shared access check for App Admin pages: "ok", or which notice to show instead. */
export async function appAdminAccess(next: string): Promise<"ok" | "notConfigured" | "forbidden"> {
  if (!isSupabaseConfigured || !hasServiceRole()) return "notConfigured";
  if (!(await getCurrentUser())) redirect(`/auth/login?next=${next}`);
  const admin = await getAdminUser();
  if (!admin) return "forbidden";
  const allowed = rolesForPath(next);
  return hasAdminRole(admin, allowed) ? "ok" : "forbidden";
}

/** Central page-level policy. Mutating server actions still perform their own checks. */
function rolesForPath(path: string): AdminRole[] {
  if (path === "/admin" || path.startsWith("/admin/app")) return ["superadmin", "admin", "editor"];
  if (path.startsWith("/admin/users") || path.startsWith("/admin/tickets") || path.startsWith("/admin/orders") || path.startsWith("/admin/devices")) {
    return ["superadmin", "admin", "support"];
  }
  if (path.startsWith("/admin/courses") || path.startsWith("/admin/practice") || path.startsWith("/admin/vocabulary") || path.startsWith("/admin/story") || path.startsWith("/admin/podcasts") || path.startsWith("/admin/music") || path.startsWith("/admin/food") || path.startsWith("/admin/culture") || path.startsWith("/admin/life") || path.startsWith("/admin/korea-life") || path.startsWith("/admin/travel") || path.startsWith("/admin/onboarding") || path.startsWith("/admin/card-images")) {
    return ["superadmin", "admin", "editor"];
  }
  return ["superadmin", "admin"];
}
