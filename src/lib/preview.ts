import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cache } from "react";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAdminUser } from "@/lib/admin";
import { createClient, getCurrentUser } from "@/lib/supabase/server";

/**
 * True when the signed-in user is a creator (a row in public.creators). Creators see items
 * marked "Preview" (Available off) on the app pages; signed-in admins with MFA do too, and the database
 * itself no longer returns those rows to anyone but the server.
 * Memoized per request.
 */
export const isCreator = cache(async (): Promise<boolean> => {
  const store = supabaseAdmin();
  if (!store) return false;
  const user = await getCurrentUser();
  if (!user) return false;
  const { data } = await store.from("creators").select("user_id").eq("user_id", user.id).maybeSingle();
  return Boolean(data) || Boolean(await getAdminUser());
});

/**
 * The client for reading catalogue rows. With `includePreview` (a creator) it is the service role,
 * because row-level security only lets the normal client read items that are Available.
 */
export async function catalogueClient(includePreview: boolean): Promise<SupabaseClient> {
  return (includePreview ? supabaseAdmin() : null) ?? (await createClient());
}
