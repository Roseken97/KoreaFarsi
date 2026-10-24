import "server-only";
import { cache } from "react";
import { getAdminUser } from "@/lib/admin";

/**
 * True when the signed-in user is an admin. Admins see hidden items (products, courses, articles
 * with "Available" off and "Preview" on) on the app pages so they can check layout and details;
 * everyone else never does. Memoized per request.
 */
export const isPreviewAdmin = cache(async (): Promise<boolean> => {
  try {
    return Boolean(await getAdminUser());
  } catch {
    return false;
  }
});
