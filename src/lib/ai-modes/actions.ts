"use server";

import { isCreator } from "@/lib/preview";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { courseFiles } from "@/lib/media/store";

type Kind = "listen" | "speak" | "grammar";

/** Marks an item done for the signed-in learner (listen / grammar also keep the number of correct answers). */
export async function saveModeProgress(kind: Kind, itemId: string, done: boolean, score: number | null): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return false;
  const { error } = await supabase.from("ai_practice_progress").upsert({ user_id: data.user.id, kind, item_id: itemId, done, score, updated_at: new Date().toISOString() });
  return !error;
}

/** Signed video URL of a listening lesson (signed-in learners; admins also see unpublished ones). */
export async function getListenVideoUrl(lessonId: string): Promise<string | null> {
  const admin = supabaseAdmin();
  if (!isSupabaseConfigured || !admin) return null;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const preview = await isCreator();
  const { data: l } = await admin.from("listen_lessons").select("video_path, is_available").eq("id", lessonId).maybeSingle();
  if (!l?.video_path || !(l.is_available || preview)) return null;
  const { data } = await courseFiles(admin).createSignedUrl(l.video_path as string, 60 * 60 * 6);
  return data?.signedUrl ?? null;
}
