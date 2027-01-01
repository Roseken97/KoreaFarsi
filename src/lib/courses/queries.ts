import { courseMinutes } from "./duration";
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cache } from "react";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { catalogueClient, isCreator } from "@/lib/preview";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import type { Course, CourseOutline, CourseUnit, CourseLesson, CourseResource, CourseReview, UnitWithLessons } from "./types";
import { flattenLessons } from "./types";
import { sanitizeExercises } from "@/lib/practice/exercises";
import { sanitizeSet } from "@/lib/practice/staged";

/** Courses with "Available" off are left out; an admin preview (`includeHidden`) also gets the ones marked "Preview". */
export async function getCourses(includeHidden = false): Promise<Course[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await catalogueClient(includeHidden);
  let query = supabase.from("courses").select("*");
  query = includeHidden ? query.or("is_available.eq.true,is_preview.eq.true") : query.eq("is_available", true);
  const { data, error } = await query
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) {
    console.error("[courses] list:", error.message);
    return [];
  }
  return (data ?? []) as Course[];
}

/** Lesson counts per course, for the course list cards (avoids fetching every lesson's full row). */
export async function getCourseLessonCounts(courseIds: string[]): Promise<Record<string, number>> {
  if (!isSupabaseConfigured || courseIds.length === 0) return {};
  const supabase = await createClient();
  const { data } = await supabase.from("course_lessons").select("course_id").in("course_id", courseIds);
  const counts: Record<string, number> = {};
  for (const row of data ?? []) counts[row.course_id] = (counts[row.course_id] ?? 0) + 1;
  return counts;
}

/** Total minutes per course, from every card's length — the Planner setup uses this to estimate a finish date from hours/week. */
export async function getCourseMinutes(courseIds: string[]): Promise<Record<string, number>> {
  if (!isSupabaseConfigured || courseIds.length === 0) return {};
  const supabase = await createClient();
  const withSeconds = await supabase.from("course_lessons").select("course_id, duration_minutes, duration_seconds").in("course_id", courseIds);
  const { data } = withSeconds.error ? await supabase.from("course_lessons").select("course_id, duration_minutes").in("course_id", courseIds) : withSeconds;
  const byCourse: Record<string, { duration_minutes: number; duration_seconds?: number | null }[]> = {};
  for (const row of data ?? []) (byCourse[row.course_id] ??= []).push(row as { duration_minutes: number; duration_seconds?: number | null });
  return Object.fromEntries(Object.entries(byCourse).map(([id, lessons]) => [id, courseMinutes(lessons)]));
}

/** Planner setup data in one round-trip group: courses and lesson durations load in parallel. */
export async function getPlannerSetupData(): Promise<{ courses: Course[]; courseMinutes: Record<string, number> }> {
  if (!isSupabaseConfigured) return { courses: [], courseMinutes: {} };

  const lessonClient = await createClient();
  const [courses, withSeconds] = await Promise.all([
    getCourses(),
    lessonClient.from("course_lessons").select("course_id, duration_minutes, duration_seconds"),
  ]);

  const lessonRows = withSeconds.error
    ? (await lessonClient.from("course_lessons").select("course_id, duration_minutes")).data ?? []
    : withSeconds.data ?? [];
  const allowed = new Set(courses.map((course) => course.id));
  const byCourse: Record<string, { duration_minutes: number; duration_seconds?: number | null }[]> = {};
  for (const row of lessonRows) {
    if (!allowed.has(row.course_id)) continue;
    (byCourse[row.course_id] ??= []).push(row as { duration_minutes: number; duration_seconds?: number | null });
  }

  return {
    courses,
    courseMinutes: Object.fromEntries(Object.entries(byCourse).map(([id, lessons]) => [id, courseMinutes(lessons)])),
  };
}

/** Whether the signed-in user (if any) can watch this course's videos. */
async function checkAccess(courseProductId: string | null, userId: string | null) {
  if (!courseProductId) return Boolean(userId); // open course: any signed-in user
  if (!userId) return false;
  const supabase = await createClient();
  const { data } = await supabase.from("user_library").select("id").eq("user_id", userId).eq("product_id", courseProductId).maybeSingle();
  return Boolean(data);
}

export async function getCourseOutline(slug: string): Promise<CourseOutline | null> {
  if (!isSupabaseConfigured) return null;
  const [preview, user] = await Promise.all([isCreator(), getCurrentUser()]);
  const supabase = await catalogueClient(preview);
  let courseQuery = supabase.from("courses").select("*").eq("slug", slug);
  courseQuery = preview ? courseQuery.or("is_available.eq.true,is_preview.eq.true") : courseQuery.eq("is_available", true);
  const { data: course } = await courseQuery.maybeSingle();
  if (!course) return null;
  // An admin opening a preview course (Available off, Preview on) sees it all, open and ungated, to check layout and details.
  const previewHidden = preview && !(course as Course).is_available;

  const [{ data: units }, { data: lessonRows }, hasAccess] = await Promise.all([
    supabase.from("course_units").select("*").eq("course_id", course.id).order("sort_order", { ascending: true }),
    selectLessonStructure(supabase, course.id),
    previewHidden ? Promise.resolve(true) : checkAccess((course as Course).product_id, user?.id ?? null),
  ]);
  const lessons = ((lessonRows ?? []) as unknown as LessonStructure[]).map(withoutContent);

  const grouped: UnitWithLessons[] = ((units ?? []) as CourseUnit[]).map((u) => ({
    ...u,
    lessons: lessons.filter((l) => l.unit_id === u.id),
  }));

  let progress: Record<string, boolean> = {};
  if (user) {
    const lessonIds = (lessons ?? []).map((l) => l.id);
    if (lessonIds.length > 0) {
      const { data: rows } = await supabase.from("lesson_progress").select("lesson_id, is_done").eq("user_id", user.id).in("lesson_id", lessonIds);
      progress = Object.fromEntries((rows ?? []).map((r) => [r.lesson_id, r.is_done]));
    }
  }

  return { course: course as Course, units: grouped, hasAccess, progress, preview: previewHidden };
}

export type ContinueCard = { course: Course; nextLessonId: string | null; done: number; total: number };

/**
 * Home's "Continue Your Journey" card. Phase 2 scope: points at the first
 * available course rather than tracking true cross-course "last accessed" —
 * fine while the catalog is small, worth revisiting once there are many courses.
 */
export async function getContinueCard(): Promise<ContinueCard | null> {
  const courses = await getPurchasedCourses();
  const course = courses[0];
  if (!course) return null;
  const outline = await getCourseOutline(course.slug);
  if (!outline) return { course, nextLessonId: null, done: 0, total: 0 };
  const flat = flattenLessons(outline.units);
  const done = flat.filter((l) => outline.progress[l.id]).length;
  const next = flat.find((l) => !outline.progress[l.id]) ?? flat[0] ?? null;
  return { course, nextLessonId: next?.id ?? null, done, total: flat.length };
}

/** Resources tab: metadata only — the file itself needs a signed URL from getCourseResourceUrl (actions.ts). */
export async function getCourseResources(courseId: string): Promise<CourseResource[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await catalogueClient(await isCreator());
  const { data, error } = await supabase.from("course_resources").select("*").eq("course_id", courseId).order("sort_order", { ascending: true });
  if (error) {
    console.error("[courses] resources:", error.message);
    return [];
  }
  return (data ?? []) as CourseResource[];
}

export async function getCourseReviews(courseId: string): Promise<CourseReview[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.from("course_reviews").select("*").eq("course_id", courseId).order("created_at", { ascending: false });
  if (error) {
    console.error("[courses] reviews:", error.message);
    return [];
  }
  return (data ?? []) as CourseReview[];
}

/** Lesson fields the public API may return (see migration 0030): enough to list and open a lesson, none of its content. */
const LESSON_STRUCTURE_COLUMNS = "id, unit_id, course_id, title, title_en, title_ko, sort_order, duration_minutes, content_type, objectives, objectives_en";
type LessonStructure = Pick<CourseLesson, "id" | "unit_id" | "course_id" | "title" | "title_en" | "title_ko" | "sort_order" | "duration_minutes" | "content_type" | "objectives" | "objectives_en"> & Pick<Partial<CourseLesson>, "kind" | "duration_seconds">;

/**
 * The outline's lesson rows, with `kind` (migration 0035) and `duration_seconds` (migration 0038) when those have run.
 * A column that is missing or not granted makes the whole select fail, so each one is dropped in turn until it works.
 */
async function selectLessonStructure(supabase: SupabaseClient, courseId: string) {
  const query = (columns: string) => supabase.from("course_lessons").select(columns).eq("course_id", courseId).order("sort_order", { ascending: true });
  const withBoth = await query(`${LESSON_STRUCTURE_COLUMNS}, kind, duration_seconds`);
  if (!withBoth.error) return withBoth;
  const withKind = await query(`${LESSON_STRUCTURE_COLUMNS}, kind`);
  return withKind.error ? query(LESSON_STRUCTURE_COLUMNS) : withKind;
}

/** A lesson as listed in an outline: the content fields exist but are empty until getLessonWithCourse loads them for an entitled user. */
function withoutContent(l: LessonStructure): CourseLesson {
  return { ...l, video_path: null, slides: [], script: null, script_en: null, vocabulary: [], notes: null, materials: [], parts: [], exercises: [] };
}

type LessonContent = Pick<CourseLesson, "video_path" | "slides" | "script" | "script_en" | "vocabulary" | "notes" | "materials" | "parts" | "exercises" | "practiceSet" | "practiceSmart" | "practiceManual">;

/**
 * The teaching material of one lesson. Read with the service role because the public API no longer
 * exposes these columns — so the caller must already have checked the user may open the course.
 */
const getLessonContent = cache(async (lessonId: string): Promise<LessonContent | null> => {
  const store = supabaseAdmin();
  if (!store) {
    console.error("[courses] lesson content needs SUPABASE_SERVICE_ROLE_KEY");
    return null;
  }
  const { data, error } = await store
    .from("course_lessons")
    .select("video_path, slides, script, script_en, vocabulary, notes, materials, parts")
    .eq("id", lessonId)
    .maybeSingle();
  if (error) {
    console.error("[courses] lesson content:", error.message);
    return null;
  }
  if (!data) return null;
  // Read on its own so lessons keep working before migration 0040 adds the column.
  const { data: ex } = await store.from("course_lessons").select("exercises").eq("id", lessonId).maybeSingle();
  // And the generated-practice set on its own too (migration 0066).
  const { data: ps } = await store.from("course_lessons").select("practice_set").eq("id", lessonId).maybeSingle();
  const { data: pm } = await store.from("course_lessons").select("practice_modes").eq("id", lessonId).maybeSingle();
  const exercises = sanitizeExercises((ex as { exercises?: unknown } | null)?.exercises);
  const practiceSet = sanitizeSet((ps as { practice_set?: unknown } | null)?.practice_set);
  const modes = ((pm as { practice_modes?: unknown } | null)?.practice_modes ?? null) as { smart?: unknown; manual?: unknown } | null;
  // Without a choice saved yet: smart practice when it's set up, otherwise the hand-written exercises (as before).
  const smartOn = typeof modes?.smart === "boolean" ? modes.smart : !!practiceSet;
  const manualOn = typeof modes?.manual === "boolean" ? modes.manual : !practiceSet;
  return {
    ...(data as Omit<LessonContent, "exercises" | "practiceSet" | "practiceSmart" | "practiceManual">),
    exercises,
    practiceSet,
    practiceSmart: smartOn && !!practiceSet,
    practiceManual: manualOn && exercises.length > 0,
  };
});

export async function getLessonWithCourse(courseSlug: string, lessonId: string) {
  const outline = await getCourseOutline(courseSlug);
  if (!outline) return null;
  const listed = outline.units.flatMap((u) => u.lessons).find((l) => l.id === lessonId);
  if (!listed) return null;
  // Content only for someone who may open the course; everyone else gets the empty shell and the locked screen.
  const content = outline.hasAccess ? await getLessonContent(lessonId) : null;
  const lesson: CourseLesson = content
    ? { ...listed, ...content, slides: content.slides ?? [], vocabulary: content.vocabulary ?? [], materials: content.materials ?? [], parts: content.parts ?? [], exercises: content.exercises ?? [], practiceSet: content.practiceSet ?? null, practiceSmart: !!content.practiceSmart, practiceManual: !!content.practiceManual }
    : listed;
  return { outline, lesson };
}

/** Whether the signed-in user bookmarked this lesson (Lesson Overview header). */
export async function isLessonBookmarked(lessonId: string): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  const supabase = await createClient();
  const user = await getCurrentUser();
  if (!user) return false;
  const { data } = await supabase.from("lesson_bookmarks").select("id").eq("user_id", user.id).eq("lesson_id", lessonId).maybeSingle();
  return Boolean(data);
}

/** Get purchased courses for the signed-in user */
export async function getPurchasedCourses(): Promise<Course[]> {
  if (!isSupabaseConfigured) return [];
  const user = await getCurrentUser();
  if (!user) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("user_library")
    .select("product_id")
    .eq("user_id", user.id);

  if (error || !data || data.length === 0) return [];

  const productIds = data.map((row) => row.product_id);

  // Get courses linked to these products
  const { data: courses, error: courseError } = await supabase
    .from("courses")
    .select("*")
    .in("product_id", productIds)
    .eq("is_available", true)
    .order("sort_order", { ascending: true });

  if (courseError) {
    console.error("[purchased-courses]:", courseError.message);
    return [];
  }

  return (courses ?? []) as Course[];
}
