"use server";

import { getAdminUser } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { alignLines, type TimedWord } from "./align";

export type AutoTimingResult = { ok: true; times: number[] } | { ok: false; error: "forbidden" | "missing-key" | "no-audio" | "recognition" | "no-match" };

/**
 * Times each line of a chapter's text against its narration. Speech recognition runs on the server (ElevenLabs
 * Scribe, Korean, word timestamps) with the key in ELEVENLABS_API_KEY; the key never reaches the browser.
 */
export async function autoTimeStoryText(audioPath: string, lines: string[], duration: number): Promise<AutoTimingResult> {
  if (!(await getAdminUser())) return { ok: false, error: "forbidden" };
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return { ok: false, error: "missing-key" };
  const admin = supabaseAdmin();
  if (!admin || !audioPath.startsWith("story/")) return { ok: false, error: "no-audio" };
  const { data: file, error } = await admin.storage.from("courses").download(audioPath);
  if (error || !file) return { ok: false, error: "no-audio" };

  const form = new FormData();
  form.append("file", file, audioPath.split("/").pop() ?? "narration.mp3");
  form.append("model_id", "scribe_v1");
  form.append("language_code", "kor");
  form.append("timestamps_granularity", "word");
  const res = await fetch("https://api.elevenlabs.io/v1/speech-to-text", { method: "POST", headers: { "xi-api-key": key }, body: form });
  if (!res.ok) {
    console.error("[story] speech-to-text:", res.status, (await res.text()).slice(0, 200));
    return { ok: false, error: "recognition" };
  }
  const json = (await res.json()) as { words?: { text: string; start: number; type?: string }[] };
  const words: TimedWord[] = (json.words ?? []).filter((w) => (w.type ?? "word") === "word").map((w) => ({ text: w.text, start: w.start }));
  if (!words.length) return { ok: false, error: "no-match" };
  return { ok: true, times: alignLines(lines, words, duration) };
}
