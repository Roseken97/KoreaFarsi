import type { Exercise } from "@/lib/practice/exercises";
import type { PracticeSet } from "@/lib/practice/staged";

export type VocabularyEntry = { ko: string; fa: string; en?: string };
export type SlideContent = { title: string; title_en?: string; body: string; body_en?: string; ko?: string; chart?: "consonants" | "vowels" };
export type LessonMaterial = { title: string; title_en?: string; file_path: string };

/** One part of a lesson, defined by the teacher: a title and one uploaded file. */
/** title_en is optional and falls back to title, so parts saved before it existed still show. */
/** duration_seconds: the file's length, measured in the browser at upload (null when not measured, or not a video/audio file). */
export type LessonPart = { id: string; title: string; title_en?: string | null; description?: string | null; file_path: string | null; duration_seconds?: number | null };
export type PartKind = "video" | "audio" | "image" | "pdf" | "file";

const EXT: Record<Exclude<PartKind, "file">, string[]> = {
  video: [".mp4", ".mov", ".webm", ".m4v"],
  audio: [".mp3", ".wav", ".m4a", ".aac", ".ogg"],
  image: [".png", ".jpg", ".jpeg", ".webp", ".gif"],
  pdf: [".pdf"],
};

/** What a part's file is, from its extension (drives how the lesson page shows it). */
export function partKind(filePath: string | null | undefined): PartKind {
  const p = (filePath ?? "").toLowerCase();
  for (const [kind, exts] of Object.entries(EXT) as [Exclude<PartKind, "file">, string[]][]) if (exts.some((e) => p.endsWith(e))) return kind;
  return "file";
}

/** Preset icon choices for a course's "What You Will Learn" row (mapped to real icons in skillIcons.tsx). */
export type SkillIconKey = "listening" | "reading" | "writing" | "speaking" | "vocabulary" | "grammar" | "pronunciation" | "culture";
export type CourseSkill = { icon: SkillIconKey; title: string; title_en?: string };

/** Preset icon choices for a course unit's badge on the Lessons timeline (mapped to real icons in unitIcons.tsx). */
export type UnitIconKey = "book" | "sparkle" | "chat" | "people" | "food" | "palette" | "globe" | "mic" | "headphones" | "pencil" | "tag" | "flame" | "number";

/** What a lesson is (supabase/migrations/0035_lesson_kind.sql); sets its card icon and color via lessonKinds.tsx. */
export type LessonKind = "lesson" | "video" | "vocabulary" | "grammar" | "listening" | "reading" | "writing" | "speaking" | "pronunciation" | "practice" | "quiz" | "review";

/** Mirrors public.courses (supabase/migrations/0009_courses.sql, skills added in 0015). */
export type Course = {
  id: string;
  slug: string;
  product_id: string | null;
  title: string;
  title_en: string | null;
  description: string | null;
  description_en: string | null;
  level: string | null;
  cover_image_url: string | null;
  /** Optional cover video (public URL), played muted on a loop with the image as its poster. Undefined until migration 0036 has run. */
  cover_video_url?: string | null;
  is_available: boolean;
  /** Shown to admins only (while Available is off). */
  is_preview: boolean;
  sort_order: number;
  skills: CourseSkill[];
  category?: "four-skills" | "specialized";
};

export type CourseUnit = {
  id: string;
  course_id: string;
  title: string;
  title_en: string | null;
  sort_order: number;
  icon: UnitIconKey;
};

export type CourseLesson = {
  id: string;
  unit_id: string;
  course_id: string;
  title: string;
  title_en: string | null;
  title_ko: string | null;
  sort_order: number;
  duration_minutes: number;
  /** The card's length in seconds, saved with the lesson (migration 0038). Undefined until that migration has run. */
  duration_seconds?: number | null;
  content_type: "video" | "slides";
  /** Undefined until migration 0035 has run; null when the admin left it unset. */
  kind?: LessonKind | null;
  video_path: string | null;
  /** Length of the single older video, measured at upload (migration 0037). */
  video_duration_seconds?: number | null;
  slides: SlideContent[];
  script: string | null;
  script_en: string | null;
  vocabulary: VocabularyEntry[];
  notes: string | null;
  objectives: string | null;
  objectives_en: string | null;
  materials: LessonMaterial[];
  parts: LessonPart[];
  /** Interactive exercises run by the practice player (empty until migration 0040 or when the card has none). */
  exercises: Exercise[];
  /** Generated three-stage practice (null: the card uses its hand-written exercises, or none). */
  practiceSet?: PracticeSet | null;
  /** Which practice the card offers to learners (switched on Admin → Practice); each also needs its content. */
  practiceSmart?: boolean;
  practiceManual?: boolean;
};

export type UnitWithLessons = CourseUnit & { lessons: CourseLesson[] };

/** Mirrors public.course_resources (supabase/migrations/0014_course_resources_reviews.sql). */
export type CourseResource = {
  id: string;
  course_id: string;
  title: string;
  title_en: string | null;
  file_path: string;
  sort_order: number;
};

/** Mirrors public.course_reviews. reviewer_name/avatar_key are denormalized at submit time. */
export type CourseReview = {
  id: string;
  course_id: string;
  user_id: string;
  reviewer_name: string | null;
  reviewer_avatar_key: string | null;
  rating: number;
  comment: string | null;
  created_at: string;
};

export type CourseOutline = {
  course: Course;
  units: UnitWithLessons[];
  hasAccess: boolean;
  progress: Record<string, boolean>; // lesson_id -> is_done
  /** An admin looking at a hidden course: content is open and lessons are not gated. */
  preview?: boolean;
};

export type LevelBucket = "beginner" | "intermediate" | "advanced";

/** Maps a course's free-text level (typed in /admin/courses) onto the 3 filter buckets from the sketch. */
export function levelBucket(level: string | null): LevelBucket | null {
  if (!level) return null;
  const v = level.trim().toLowerCase();
  if (["beginner", "starter", "مبتدی", "1-1", "1"].includes(v)) return "beginner";
  if (["intermediate", "متوسط", "1-2", "2"].includes(v)) return "intermediate";
  if (["advanced", "پیشرفته", "3"].includes(v)) return "advanced";
  return null;
}

export function lessonCount(units: UnitWithLessons[]) {
  return units.reduce((n, u) => n + u.lessons.length, 0);
}

export function completedCount(units: UnitWithLessons[], progress: Record<string, boolean>) {
  return units.reduce((n, u) => n + u.lessons.filter((l) => progress[l.id]).length, 0);
}

/**
 * Card numbers in the course list: the first card is the introduction (no number), practice and video cards are not
 * numbered, and the rest count 1, 2, 3… in order. Cards without a number are absent from the map.
 */
export function lessonNumbers(flat: { id: string; kind?: LessonKind | null }[]): Map<string, number> {
  const numbers = new Map<string, number>();
  let n = 0;
  flat.forEach((l, i) => {
    if (i === 0 || l.kind === "practice" || l.kind === "video") return;
    n += 1;
    numbers.set(l.id, n);
  });
  return numbers;
}

/** Flat, ordered lesson list — used to find a lesson's course-wide neighbors and its "first not done". */
export function flattenLessons(units: UnitWithLessons[]) {
  return units.flatMap((u) => u.lessons.map((l) => ({ ...l, unitTitle: u.title, unitTitleEn: u.title_en, unitIcon: u.icon })));
}

/**
 * Sequential unlock: a lesson opens once every lesson before it (course-wide,
 * in unit/lesson sort order) is done. The first lesson is always unlocked.
 */
export function isLessonUnlocked(units: UnitWithLessons[], progress: Record<string, boolean>, lessonId: string) {
  const flat = flattenLessons(units);
  const idx = flat.findIndex((l) => l.id === lessonId);
  if (idx <= 0) return true;
  return flat.slice(0, idx).every((l) => progress[l.id]);
}

/** A practice card with nothing but its exercises: learners go straight into the practice instead of the lesson page. */
export function isPracticeOnly(l: CourseLesson): boolean {
  return l.kind === "practice" && !l.video_path && l.slides.length === 0 && !l.script && l.vocabulary.length === 0 && !l.notes && (l.parts?.length ?? 0) === 0;
}
