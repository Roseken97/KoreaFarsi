import { partKind, type LessonPart } from "./types";

/** True for a part path or file name that is a video or audio file, i.e. something with a length. */
export function isTimedPath(path: string | null | undefined): boolean {
  const kind = partKind(path);
  return kind === "video" || kind === "audio";
}

/**
 * A lesson's length in seconds from its measured media (the videos and audio files of its parts, or its single older video).
 * Null when there is no timed media, or when a timed file has no measured length yet: the caller then keeps the stored length,
 * so an older lesson is not reset to zero before its files are uploaded again.
 */
export function measuredSeconds(input: { parts: LessonPart[]; videoPath: string | null; videoSeconds: number | null | undefined }): number | null {
  const lengths: (number | null | undefined)[] =
    input.parts.length > 0
      ? input.parts.filter((p) => isTimedPath(p.file_path)).map((p) => p.duration_seconds)
      : isTimedPath(input.videoPath)
        ? [input.videoSeconds]
        : [];
  const measured = lengths.filter((s): s is number => typeof s === "number" && Number.isFinite(s) && s > 0);
  if (measured.length === 0 || measured.length !== lengths.length) return null;
  return measured.reduce((sum, s) => sum + s, 0);
}

/** A lesson's minutes from its measured media, at least one minute; null as in measuredSeconds. */
export function lessonMinutesFromMedia(input: { parts: LessonPart[]; videoPath: string | null; videoSeconds: number | null | undefined }): number | null {
  const seconds = measuredSeconds(input);
  return seconds === null ? null : Math.max(1, Math.round(seconds / 60));
}

/** A lesson's length in seconds as the course shows it: its stored seconds, or its stored minutes before seconds were saved. */
export function lessonSeconds(lesson: { duration_seconds?: number | null; duration_minutes: number }): number {
  if (typeof lesson.duration_seconds === "number" && Number.isFinite(lesson.duration_seconds)) return lesson.duration_seconds;
  return Math.max(0, lesson.duration_minutes || 0) * 60;
}

/** A course's total minutes: the sum of every card's length, rounded once (not card by card). */
export function courseMinutes(lessons: { duration_seconds?: number | null; duration_minutes: number }[]): number {
  return Math.round(lessons.reduce((sum, l) => sum + lessonSeconds(l), 0) / 60);
}

/** "m:ss" for a length in seconds, or "h:mm:ss" from an hour. */
export function formatLength(seconds: number): string {
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

/** Human-readable total course time in the active language. */
export function formatCourseDuration(minutes: number, locale: "fa" | "en"): string {
  const total = Math.max(0, Math.round(minutes));
  const hours = Math.floor(total / 60);
  const remaining = total % 60;
  const number = (value: number) => new Intl.NumberFormat(locale === "fa" ? "fa-IR" : "en-US").format(value);
  if (locale === "fa") {
    if (!hours) return `${number(remaining)} دقیقه`;
    return remaining ? `${number(hours)} ساعت و ${number(remaining)} دقیقه` : `${number(hours)} ساعت`;
  }
  if (!hours) return `${number(remaining)} min`;
  return remaining ? `${number(hours)} hr ${number(remaining)} min` : `${number(hours)} hr`;
}
