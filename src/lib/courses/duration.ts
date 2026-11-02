import { partKind, type LessonPart } from "./types";

/** True for a part path or file name that is a video or audio file, i.e. something with a length. */
export function isTimedPath(path: string | null | undefined): boolean {
  const kind = partKind(path);
  return kind === "video" || kind === "audio";
}

/**
 * A lesson's minutes from its measured media lengths (the videos and audio files of its parts, or its single older video).
 * Returns null when there is no timed media, or when a timed file has no measured length yet: the caller then keeps the
 * stored minutes, so an older lesson is not reset to zero before its files are uploaded again.
 */
export function lessonMinutesFromMedia(input: { parts: LessonPart[]; videoPath: string | null; videoSeconds: number | null | undefined }): number | null {
  const lengths: (number | null | undefined)[] =
    input.parts.length > 0
      ? input.parts.filter((p) => isTimedPath(p.file_path)).map((p) => p.duration_seconds)
      : isTimedPath(input.videoPath)
        ? [input.videoSeconds]
        : [];
  const measured = lengths.filter((s): s is number => typeof s === "number" && Number.isFinite(s) && s > 0);
  if (measured.length === 0 || measured.length !== lengths.length) return null;
  const total = measured.reduce((sum, s) => sum + s, 0);
  return Math.max(1, Math.round(total / 60));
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
