import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { isAvatarKey, type AvatarKey } from "@/lib/avatars";
import { serverLogger } from "@/lib/logger/server";

export type Profile = { user: User; name: string | null; avatarKey: AvatarKey | null; customAvatarUrl?: string | null; phone?: string | null; birthDate?: string | null };

/**
 * Signed-in user + display name. `profiles.name` is the source of truth;
 * auth metadata (set at signup / by Google) is the fallback until the
 * profiles row exists.
 */
export async function getProfile(): Promise<Profile | null> {
  if (!isSupabaseConfigured) {
    serverLogger.profileDebug("getProfile called but Supabase not configured");
    return null;
  }

  try {
    const supabase = await createClient();
    const { data: auth } = await supabase.auth.getUser();

    if (!auth.user) {
      serverLogger.profileDebug("getProfile: No authenticated user");
      return null;
    }

    serverLogger.profileDebug("getProfile: User authenticated", { userId: auth.user.id });

    // custom_avatar_url (migration 0022) may not exist yet: if the full select fails, read the chosen avatar and name
    // without it, so a missing column never hides the avatar.
    // phone / birth_date: migration 0061. Each fallback drops the newest optional columns.
    let { data: row, error: dbError } = await supabase.from("profiles").select("name, avatar_key, custom_avatar_url, phone, birth_date").eq("id", auth.user.id).maybeSingle();
    if (dbError) {
      serverLogger.profileWarn("getProfile: Database query error", { error: dbError.message, userId: auth.user.id });
      ({ data: row, error: dbError } = await supabase.from("profiles").select("name, avatar_key, phone, birth_date").eq("id", auth.user.id).maybeSingle());
    }
    if (dbError) ({ data: row, error: dbError } = await supabase.from("profiles").select("name, avatar_key").eq("id", auth.user.id).maybeSingle());

    const meta = auth.user.user_metadata ?? {};
    const name = (row?.name as string | null) || (meta.name as string | undefined) || (meta.full_name as string | undefined) || null;
    const avatarKey = isAvatarKey(row?.avatar_key) ? row.avatar_key : null;
    const customAvatarUrl = (row?.custom_avatar_url as string | null) || null;

    serverLogger.profileDebug("getProfile completed", { userId: auth.user.id, hasProfileRow: !!row, hasName: !!name });
    const r = row as { phone?: string | null; birth_date?: string | null } | null;
    return { user: auth.user, name, avatarKey, customAvatarUrl, phone: r?.phone ?? null, birthDate: r?.birth_date ?? null };
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    serverLogger.profileError("getProfile: Unexpected error", { error: errorMsg }, err as Error);
    return null;
  }
}
