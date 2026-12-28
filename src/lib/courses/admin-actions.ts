"use server";

import { measuredSeconds } from "./duration";
import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { hasServiceRole, supabaseAdmin } from "@/lib/supabase/admin";
import { isMissingColumn, writeWithOptionalColumn } from "@/lib/supabase/missing-column";
import { isLessonKind } from "./lessonKinds";
import { sanitizeExercises } from "@/lib/practice/exercises";
import { sanitizeSet } from "@/lib/practice/staged";
import type { LessonKind } from "./types";
import type { Course, CourseLesson, CourseResource, CourseSkill, CourseUnit, LessonMaterial, LessonPart, SlideContent, UnitIconKey, VocabularyEntry } from "./types";
import { courseFiles } from "@/lib/media/store";

export type AdminResult = { ok: true } | { ok: false; error: "forbidden" | "slug" | "title" | "video" | "category" | "price" | "generic" };
export type UploadTicketResult = { ok: true; path: string; token: string; bucket: "courses"; contentType?: string } | { ok: false; error: "forbidden" | "generic" };

async function guard() {
  const [admin, store] = [await getAdminUser(), supabaseAdmin()];
  return admin && store ? store : null;
}

export async function listCoursesAdmin(): Promise<Course[]> {
  const store = await guard();
  if (!store) return [];
  const { data, error } = await store.from("courses").select("*").order("sort_order", { ascending: true }).order("created_at", { ascending: false });
  if (error) {
    console.error("[admin/courses] list:", error.message);
    return [];
  }
  return (data ?? []) as Course[];
}

/** For the "link to a purchasable product" dropdown — only 'course' category products make sense here. */
export type CourseSaleProduct = { id: string; slug: string; title: string; price: number; compare_at_prices: { base?: number } | null; is_available: boolean; is_preview: boolean; is_coming_soon: boolean; is_featured: boolean };
export async function listCourseProductsAdmin(): Promise<CourseSaleProduct[]> {
  const store = await guard();
  if (!store) return [];
  const { data } = await store.from("products").select("id, slug, title, price, compare_at_prices, is_available, is_preview, is_coming_soon, is_featured").eq("category", "course").order("title", { ascending: true });
  return (data ?? []) as CourseSaleProduct[];
}

export async function getCourseForAdmin(id: string) {
  const store = await guard();
  if (!store) return null;
  const [{ data: course }, { data: units }, { data: lessons }, { data: resources }] = await Promise.all([
    store.from("courses").select("*").eq("id", id).maybeSingle(),
    store.from("course_units").select("*").eq("course_id", id).order("sort_order", { ascending: true }),
    store.from("course_lessons").select("*").eq("course_id", id).order("sort_order", { ascending: true }),
    store.from("course_resources").select("*").eq("course_id", id).order("sort_order", { ascending: true }),
  ]);
  if (!course) return null;
  return {
    course: course as Course,
    units: (units ?? []) as CourseUnit[],
    lessons: (lessons ?? []) as CourseLesson[],
    resources: (resources ?? []) as CourseResource[],
  };
}

export async function createVideoUploadTicket(courseSlug: string, fileName: string, contentType?: string): Promise<UploadTicketResult> {
  if (!(await getAdminUser())) return { ok: false, error: "forbidden" };
  if (!hasServiceRole()) return { ok: false, error: "generic" };
  const admin = supabaseAdmin()!;
  const safeName = fileName.replace(/[^\w.\-]+/g, "_").slice(-120);
  const path = `${courseSlug}/${Date.now()}-${safeName}`;
  const { data, error } = await courseFiles(admin).createSignedUploadUrl(path, contentType);
  if (error || !data) {
    console.error("[admin/courses] upload ticket:", error?.message);
    return { ok: false, error: "generic" };
  }
  return { ok: true, path: data.path, token: data.token, bucket: "courses", contentType };
}

export type CourseInput = {
  id: string | null;
  slug: string;
  product_id: string | null;
  title: string;
  title_en: string;
  description: string;
  description_en: string;
  level: string;
  cover_image_url: string | null;
  cover_video_url: string | null;
  is_available: boolean;
  is_preview: boolean;
  sort_order: number;
  skills: CourseSkill[];
  /** Which shop and My Courses lane it sits in. */
  category: "four-skills" | "specialized";
};

export async function saveCourse(input: CourseInput): Promise<AdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const slug = input.slug.trim().toLowerCase().replace(/\s+/g, "-");
  const title = input.title.trim();
  if (!slug) return { ok: false, error: "slug" };
  if (!title) return { ok: false, error: "title" };

  const { data: previous } = input.id
    ? await store.from("courses").select("is_available,is_preview,product_id").eq("id", input.id).maybeSingle()
    : { data: null };
  if (input.product_id) {
    const { data: linked } = await store.from("products").select("category,price,is_coming_soon").eq("id", input.product_id).maybeSingle();
    if (!linked || linked.category !== "course") return { ok: false, error: "generic" };
    if (input.is_available && (!previous || !previous.is_available || previous.product_id !== input.product_id) && !linked.is_coming_soon && Number(linked.price) < 1) return { ok: false, error: "price" };
  }
  const row = {
    slug,
    product_id: input.product_id,
    title,
    title_en: input.title_en.trim() || null,
    description: input.description.trim() || null,
    description_en: input.description_en.trim() || null,
    level: input.level.trim() || null,
    cover_image_url: input.cover_image_url,
    cover_video_url: input.cover_video_url,
    is_available: input.is_available,
    is_preview: input.is_available ? false : input.is_preview,
    sort_order: input.sort_order,
    skills: input.skills,
    category: input.category === "specialized" ? "specialized" : "four-skills",
  };

  // Before migration 0041 there is no category column: a four-skills course (the default) still saves without it,
  // a specialized one can't, and says so.
  let categoryMissing = false;
  const write = async (r: Partial<typeof row>) => {
    const save = (x: Partial<typeof row>) => (input.id ? store.from("courses").update(x).eq("id", input.id) : store.from("courses").insert(x));
    const first = await save(r);
    if (!isMissingColumn(first.error, "category")) return first;
    if (r.category === "specialized") {
      categoryMissing = true;
      return first;
    }
    const rest = { ...r };
    delete rest.category;
    return save(rest);
  };
  const { error, needsMigration } = await writeWithOptionalColumn(row, "cover_video_url", write);
  if (categoryMissing) return { ok: false, error: "category" };
  if (needsMigration) return { ok: false, error: "video" };
  if (error) return { ok: false, error: error.code === "23505" ? "slug" : "generic" };
  if (input.product_id) {
    const { error: productSyncError } = await store.from("products").update({
      title, title_en: row.title_en, description: row.description, description_en: row.description_en,
      level: row.level, cover_image_url: row.cover_image_url,
    }).eq("id", input.product_id).eq("category", "course");
    if (productSyncError) { console.error("[admin/courses] product details:", productSyncError.message); return { ok: false, error: "generic" }; }
  }
  const stateChanged = !previous || previous.is_available !== input.is_available ||
    previous.is_preview !== (input.is_available ? false : input.is_preview) ||
    previous.product_id !== input.product_id;
  if (stateChanged && input.product_id) {
    const { data: linkedProduct } = await store.from("products").select("is_coming_soon,is_featured,category").eq("id", input.product_id).maybeSingle();
    if (!linkedProduct || linkedProduct.category !== "course") return { ok: false, error: "generic" };
    const { data: savedCourse } = await store.from("courses").select("id").eq("slug", slug).maybeSingle();
    if (!savedCourse) return { ok: false, error: "generic" };
    const status = input.is_available ? (linkedProduct.is_coming_soon ? "coming_soon" : "available") : input.is_preview ? "preview" : "hidden";
    const { error: statusError } = await store.rpc("set_course_catalog_status", {
      p_course_id: savedCourse.id, p_status: status, p_featured: linkedProduct.is_featured,
    });
    if (statusError) { console.error("[admin/courses] status:", statusError.message); return { ok: false, error: "generic" }; }
  }
  if (previous?.product_id && previous.product_id !== input.product_id) {
    await store.from("products").update({ is_available: false, is_preview: false, is_coming_soon: false, is_featured: false }).eq("id", previous.product_id);
  }
  revalidatePath("/admin/courses");
  revalidatePath("/admin/products");
  revalidatePath("/courses", "layout");
  revalidatePath("/shop/bookstore");
  revalidatePath("/shop/courses");
  revalidatePath(`/courses/${slug}`);
  revalidatePath("/bookstore");
  return { ok: true };
}


/** Keep the course and its product in one public state. */
export async function saveCourseSale(courseId: string, input: { price: number; originalPrice: number | null; status: "available" | "preview" | "coming_soon" | "hidden"; featured: boolean }): Promise<AdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  if (!Number.isSafeInteger(input.price) || input.price < 0 || (input.status === "available" && input.price < 1) ||
      (input.originalPrice !== null && (!Number.isSafeInteger(input.originalPrice) || input.originalPrice <= input.price))) return { ok: false, error: "price" };
  const { data: course, error: courseError } = await store.from("courses").select("id,slug,title,title_en,description,description_en,level,cover_image_url,product_id").eq("id", courseId).maybeSingle();
  if (courseError || !course) return { ok: false, error: "generic" };
  let productId = course.product_id as string | null;
  if (!productId && input.status === "hidden") {
    const { error } = await store.from("courses").update({ is_available: false, is_preview: false }).eq("id", courseId);
    if (error) return { ok: false, error: "generic" };
    revalidatePath("/courses", "layout");
    revalidatePath("/admin/courses");
    return { ok: true };
  }
  if (!productId) {
    const { data: product, error } = await store.from("products").insert({
      slug: `${course.slug}-course`, title: course.title, title_en: course.title_en,
      description: course.description, description_en: course.description_en,
      category: "course", level: course.level, cover_image_url: course.cover_image_url,
      price: input.price, currency: "IRT", format: [], prices: {},
      compare_at_prices: input.originalPrice ? { base: input.originalPrice } : {},
      is_available: false, is_preview: false, is_coming_soon: false, is_featured: input.featured,
    }).select("id").single();
    if (error || !product) return { ok: false, error: error?.code === "23505" ? "slug" : "generic" };
    productId = product.id;
    const { error: linkError } = await store.from("courses").update({ product_id: productId }).eq("id", courseId);
    if (linkError) return { ok: false, error: "generic" };
  }
  const { data: current } = await store.from("products").select("category,slug").eq("id", productId).maybeSingle();
  if (current?.category !== "course") return { ok: false, error: "generic" };
  const { error: productError } = await store.from("products").update({
    title: course.title, title_en: course.title_en, description: course.description, description_en: course.description_en,
    level: course.level, cover_image_url: course.cover_image_url,
    price: input.price, compare_at_prices: input.originalPrice ? { base: input.originalPrice } : {},
  }).eq("id", productId);
  if (productError) { console.error("[admin/courses] sale product:", productError.message); return { ok: false, error: "generic" }; }
  const { error } = await store.rpc("set_course_catalog_status", {
    p_course_id: courseId, p_status: input.status, p_featured: input.featured,
  });
  if (error) { console.error("[admin/courses] sale status:", error.message); return { ok: false, error: "generic" }; }
  revalidatePath("/admin/courses");
  revalidatePath("/admin/products");
  revalidatePath("/shop", "layout");
  revalidatePath("/shop/courses");
  revalidatePath(`/shop/${current.slug}`);
  revalidatePath(`/shop/checkout/${current.slug}`);
  revalidatePath(`/courses/${course.slug}`);
  revalidatePath("/bookstore");
  revalidatePath("/courses", "layout");
  return { ok: true };
}

export async function deleteCourse(id: string): Promise<AdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const { error } = await store.from("courses").delete().eq("id", id);
  if (error) return { ok: false, error: "generic" };
  revalidatePath("/admin/courses");
  revalidatePath("/courses");
  return { ok: true };
}

export async function saveUnit(input: { id: string | null; course_id: string; title: string; title_en: string; sort_order: number; icon: UnitIconKey }): Promise<AdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const title = input.title.trim();
  if (!title) return { ok: false, error: "title" };
  const row = { course_id: input.course_id, title, title_en: input.title_en.trim() || null, sort_order: input.sort_order, icon: input.icon };
  const { error } = input.id ? await store.from("course_units").update(row).eq("id", input.id) : await store.from("course_units").insert(row);
  if (error) return { ok: false, error: "generic" };
  revalidatePath(`/admin/courses/${input.course_id}`);
  return { ok: true };
}

/** Puts the course's units in the given order: unitIds from top to bottom. */
export async function reorderUnits(courseId: string, unitIds: string[]): Promise<AdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const results = await Promise.all(unitIds.map((id, i) => store.from("course_units").update({ sort_order: i }).eq("id", id).eq("course_id", courseId)));
  if (results.some((r) => r.error)) return { ok: false, error: "generic" };
  revalidatePath(`/admin/courses/${courseId}`);
  return { ok: true };
}

export async function deleteUnit(id: string, courseId: string): Promise<AdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const { error } = await store.from("course_units").delete().eq("id", id);
  if (error) return { ok: false, error: "generic" };
  revalidatePath(`/admin/courses/${courseId}`);
  return { ok: true };
}

const MAX_PARTS = 30;

/** A measured length in seconds, or null when it is missing or not a usable number. */
const validSeconds = (n: number | null | undefined) => (typeof n === "number" && Number.isFinite(n) && n > 0 ? Math.round(n * 10) / 10 : null);

export type LessonInput = {
  id: string | null;
  unit_id: string;
  course_id: string;
  title: string;
  title_en: string;
  title_ko: string;
  sort_order: number;
  duration_minutes: number;
  /** Measured in the browser at upload; null when not measured. The stored minutes are calculated from it on save. */
  video_duration_seconds?: number | null;
  content_type: "video" | "slides";
  /** Left out of the save while undefined, so lessons still save before migration 0035 has run. */
  kind?: LessonKind | null;
  video_path: string | null;
  slides: SlideContent[];
  script: string;
  script_en: string;
  vocabulary: VocabularyEntry[];
  notes: string;
  objectives: string;
  objectives_en: string;
  materials: LessonMaterial[];
  parts: LessonPart[];
};

export async function saveLesson(input: LessonInput): Promise<AdminResult> {
  const store = await guard();
  if (!store) {
    console.error("[admin/lessons] guard failed - no auth");
    return { ok: false, error: "forbidden" };
  }
  const title = input.title.trim();
  if (!title) {
    console.error("[admin/lessons] no title provided");
    return { ok: false, error: "title" };
  }
  const row = {
    unit_id: input.unit_id,
    course_id: input.course_id,
    title,
    title_en: input.title_en.trim() || null,
    title_ko: input.title_ko.trim() || null,
    sort_order: input.sort_order,
    duration_minutes: input.duration_minutes,
    content_type: input.content_type,
    ...(input.kind !== undefined && { kind: isLessonKind(input.kind) ? input.kind : null }),
    video_path: input.video_path,
    slides: input.slides,
    script: input.script.trim() || null,
    script_en: input.script_en.trim() || null,
    vocabulary: input.vocabulary,
    notes: input.notes.trim() || null,
    objectives: input.objectives.trim() || null,
    objectives_en: input.objectives_en.trim() || null,
    materials: input.materials,
    parts: (input.parts ?? [])
      .filter((p) => p.title.trim() || p.file_path)
      .slice(0, MAX_PARTS)
      .map((p) => ({
        id: p.id || crypto.randomUUID(),
        title: p.title.trim().slice(0, 120),
        title_en: (p.title_en ?? "").trim().slice(0, 120) || null,
        description: (p.description ?? "").trim().slice(0, 2000) || null,
        file_path: p.file_path,
        duration_seconds: validSeconds(p.duration_seconds),
      })),
    video_duration_seconds: validSeconds(input.video_duration_seconds),
    duration_seconds: 0,
  };
  // The lesson's minutes come from its measured media; without a complete measurement the stored value stays.
  const seconds = measuredSeconds({ parts: row.parts, videoPath: row.video_path, videoSeconds: row.video_duration_seconds }) ?? Math.max(0, input.duration_minutes || 0) * 60;
  row.duration_seconds = seconds;
  row.duration_minutes = seconds > 0 ? Math.max(1, Math.round(seconds / 60)) : 0;
  const { error } = input.id
    ? await store.from("course_lessons").update(row).eq("id", input.id)
    : await store.from("course_lessons").insert(row);
  if (error) {
    console.error("[admin/lessons] save failed:", error.message, error.details);
    return { ok: false, error: "generic" };
  }
  console.log("[admin/lessons] saved successfully", input.id ? "update" : "create");
  revalidatePath(`/admin/courses/${input.course_id}`);
  revalidatePath(`/courses`);
  return { ok: true };
}

export async function deleteLesson(id: string, courseId: string): Promise<AdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const { error } = await store.from("course_lessons").delete().eq("id", id);
  if (error) return { ok: false, error: "generic" };
  revalidatePath(`/admin/courses/${courseId}`);
  return { ok: true };
}

/** Puts the lesson cards within one unit in the given top-to-bottom order. */
export async function reorderLessons(courseId: string, unitId: string, lessonIds: string[]): Promise<AdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const results = await Promise.all(
    lessonIds.map((id, i) => store.from("course_lessons").update({ sort_order: i }).eq("id", id).eq("course_id", courseId).eq("unit_id", unitId)),
  );
  if (results.some((r) => r.error)) return { ok: false, error: "generic" };
  revalidatePath(`/admin/courses/${courseId}`);
  revalidatePath("/courses", "layout");
  return { ok: true };
}

export type ResourceInput = { id: string | null; course_id: string; title: string; title_en: string; file_path: string | null; sort_order: number };

export async function saveResource(input: ResourceInput): Promise<AdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const title = input.title.trim();
  if (!title) return { ok: false, error: "title" };
  if (!input.file_path) return { ok: false, error: "generic" };
  const row = { course_id: input.course_id, title, title_en: input.title_en.trim() || null, file_path: input.file_path, sort_order: input.sort_order };
  const { error } = input.id ? await store.from("course_resources").update(row).eq("id", input.id) : await store.from("course_resources").insert(row);
  if (error) return { ok: false, error: "generic" };
  revalidatePath(`/admin/courses/${input.course_id}`);
  revalidatePath("/courses");
  return { ok: true };
}

export async function deleteResource(id: string, courseId: string): Promise<AdminResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const { error } = await store.from("course_resources").delete().eq("id", id);
  if (error) return { ok: false, error: "generic" };
  revalidatePath(`/admin/courses/${courseId}`);
  return { ok: true };
}

export type ExercisesResult = { ok: true; count: number } | { ok: false; error: "forbidden" | "migration" | "not-practice" | "generic" };

/**
 * Saves a practice card's interactive exercises, in order (any other card type gets "not-practice"). They are cleaned first (unknown types and incomplete
 * exercises are dropped; see sanitizeExercises), and `count` reports how many were kept. "migration" means the
 * exercises column doesn't exist yet (migration 0040).
 */
export async function saveLessonExercises(lessonId: string, courseId: string, exercises: unknown): Promise<ExercisesResult> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  // Exercises belong to practice cards only.
  const { data: card } = await store.from("course_lessons").select("kind").eq("id", lessonId).eq("course_id", courseId).maybeSingle();
  if (!card || (card as { kind?: string | null }).kind !== "practice") return { ok: false, error: "not-practice" };
  const clean = sanitizeExercises(exercises);
  const { error } = await store.from("course_lessons").update({ exercises: clean }).eq("id", lessonId).eq("course_id", courseId);
  if (error) {
    console.error("[admin/lessons] exercises:", error.message);
    return { ok: false, error: /exercises/.test(error.message) ? "migration" : "generic" };
  }
  revalidatePath(`/admin/courses/${courseId}`);
  revalidatePath("/courses", "layout");
  return { ok: true, count: clean.length };
}

/**
 * Saves (or clears, with null) a practice card's generated-practice set: the letters of the lesson, letters to
 * review, exercises per stage and the pass mark. The app builds random three-stage exercises from it on every run.
 */
export async function saveLessonPracticeSet(lessonId: string, courseId: string, set: unknown): Promise<{ ok: true } | { ok: false; error: "forbidden" | "not-practice" | "empty" | "migration" | "generic" }> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const { data: card } = await store.from("course_lessons").select("kind").eq("id", lessonId).eq("course_id", courseId).maybeSingle();
  if (!card || (card as { kind?: string | null }).kind !== "practice") return { ok: false, error: "not-practice" };
  const clean = set === null ? null : sanitizeSet(set);
  if (set !== null && !clean) return { ok: false, error: "empty" };
  const { error } = await store.from("course_lessons").update({ practice_set: clean }).eq("id", lessonId).eq("course_id", courseId);
  if (error) {
    console.error("[admin/lessons] practice set:", error.message);
    return { ok: false, error: /practice_set/.test(error.message) ? "migration" : "generic" };
  }
  revalidatePath(`/admin/courses/${courseId}`);
  revalidatePath("/courses", "layout");
  return { ok: true };
}

/** Switches a practice card's smart and hand-written practice on or off for learners (Admin → Practice). */
export async function savePracticeModes(lessonId: string, modes: { smart: boolean; manual: boolean }): Promise<{ ok: boolean; error?: string }> {
  const store = await guard();
  if (!store) return { ok: false, error: "forbidden" };
  const { data: card } = await store.from("course_lessons").select("kind, course_id").eq("id", lessonId).maybeSingle();
  if (!card || (card as { kind?: string | null }).kind !== "practice") return { ok: false, error: "not-practice" };
  const { error } = await store.from("course_lessons").update({ practice_modes: { smart: !!modes.smart, manual: !!modes.manual } }).eq("id", lessonId);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/practice", "layout");
  revalidatePath(`/admin/courses/${(card as { course_id: string }).course_id}`);
  revalidatePath("/courses", "layout");
  return { ok: true };
}
