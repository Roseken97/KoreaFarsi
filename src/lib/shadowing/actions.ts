"use server";

import { isCreator } from "@/lib/preview";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { ShadowStep } from "./types";
import { courseFiles } from "@/lib/media/store";

/** Saves one sentence's three steps for the signed-in learner. */
export async function saveShadowProgress(sentenceId: string, step: ShadowStep): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return false;
  const { error } = await supabase.from("shadow_progress").upsert({ user_id: data.user.id, sentence_id: sentenceId, ...step, updated_at: new Date().toISOString() });
  return !error;
}

/** Signed URL of a lesson's video (signed-in learners; admins also see unpublished lessons). */
export async function getShadowVideoUrl(lessonId: string): Promise<string | null> {
  const admin = supabaseAdmin();
  if (!isSupabaseConfigured || !admin) return null;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const preview = await isCreator();
  const { data: l } = await admin.from("shadow_lessons").select("video_path, is_available").eq("id", lessonId).maybeSingle();
  if (!l?.video_path || !(l.is_available || preview)) return null;
  const { data } = await courseFiles(admin).createSignedUrl(l.video_path as string, 60 * 60 * 6);
  return data?.signedUrl ?? null;
}
