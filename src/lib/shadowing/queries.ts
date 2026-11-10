import "server-only";
import { isCreator } from "@/lib/preview";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { ShadowData, ShadowLesson, ShadowSentence, ShadowStep } from "./types";

/** The first available shadowing lesson with its sentences, and this learner's progress. Empty until migration 0053. */
export async function getShadowingData(): Promise<ShadowData> {
  const empty: ShadowData = { ready: false, lesson: null, progress: {}, signedIn: false };
  const admin = supabaseAdmin();
  if (!isSupabaseConfigured || !admin) return empty;
  const supabase = await createClient();
  const [preview, auth] = await Promise.all([isCreator(), supabase.auth.getUser()]);
  const userId = auth.data.user?.id ?? null;

  const lq = admin.from("shadow_lessons").select("id, lesson_no, title, title_fa, subtitle_fa, poster_url, banner_url, duration_seconds");
  const { data: lessons, error } = await (preview ? lq.or("is_available.eq.true,is_preview.eq.true") : lq.eq("is_available", true)).order("sort_order", { ascending: true }).limit(1);
  if (error) return { ...empty, signedIn: !!userId };
  const row = lessons?.[0];
  if (!row) return { ready: true, lesson: null, progress: {}, signedIn: !!userId };

  const { data: rows } = await admin.from("shadow_sentences").select("id, position, ko, romanization, fa, start_s, end_s").eq("lesson_id", row.id).order("position", { ascending: true });
  const sentences: ShadowSentence[] = (rows ?? []).map((r) => ({ id: r.id as string, position: Number(r.position), ko: r.ko as string, romanization: r.romanization as string | null, fa: r.fa as string | null, start: Number(r.start_s), end: Number(r.end_s) }));
  const lesson: ShadowLesson = {
    id: row.id as string,
    lesson_no: Number(row.lesson_no),
    title: row.title as string,
    title_fa: row.title_fa as string | null,
    subtitle_fa: row.subtitle_fa as string | null,
    poster_url: row.poster_url as string | null,
    banner_url: row.banner_url as string | null,
    duration_seconds: row.duration_seconds === null ? null : Number(row.duration_seconds),
    sentences,
  };
  const progress: Record<string, ShadowStep> = {};
  if (userId && sentences.length) {
    const { data: p } = await supabase.from("shadow_progress").select("sentence_id, listened, repeated, written").eq("user_id", userId).in("sentence_id", sentences.map((s) => s.id));
    for (const r of p ?? []) progress[r.sentence_id as string] = { listened: !!r.listened, repeated: !!r.repeated, written: !!r.written };
  }
  return { ready: true, lesson, progress, signedIn: !!userId };
}
