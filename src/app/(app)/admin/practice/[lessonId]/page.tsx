import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { Notice } from "@/components/ui/Notice";
import type { CourseLesson } from "@/lib/courses/types";
import { sanitizeExercises } from "@/lib/practice/exercises";
import { sanitizeSet } from "@/lib/practice/staged";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { appAdminAccess } from "../../guard";
import { PracticeCardAdmin } from "./PracticeCardAdmin";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Practice card", robots: { index: false } };

/** Admin → Practice → one card: smart and hand-written practice, each in its own section with its own switch. */
export default async function PracticeCardPage({ params }: { params: Promise<{ lessonId: string }> }) {
  const { lessonId } = await params;
  const access = await appAdminAccess(`/admin/practice/${lessonId}`);
  if (access !== "ok") return <Notice tone={access === "forbidden" ? "error" : undefined}>دسترسی ندارید.</Notice>;
  const store = supabaseAdmin()!;
  const { data: card } = await store.from("course_lessons").select("*").eq("id", lessonId).maybeSingle();
  if (!card || card.kind !== "practice") notFound();
  const { data: course } = await store.from("courses").select("id, title, slug").eq("id", card.course_id).maybeSingle();
  const set = sanitizeSet(card.practice_set);
  const modes = (card.practice_modes ?? null) as { smart?: boolean; manual?: boolean } | null;
  const exercises = sanitizeExercises(card.exercises);

  return (
    <div dir="rtl" className="max-w-3xl space-y-5 p-4">
      <AdminNav active="practice" />
      <div>
        <Link href="/admin/practice" className="text-[13px] text-ink-soft hover:text-ink">
          ‹ همه‌ی تمرین‌ها
        </Link>
        <h1 className="mt-1 text-2xl font-bold text-ink">{card.title as string}</h1>
        <p className="text-sm text-ink-soft">
          {course?.title as string}
          {course?.slug ? (
            <>
              {" · "}
              <Link href={`/courses/${course.slug}/lessons/${lessonId}/practice`} target="_blank" className="font-semibold text-violet">
                پیش‌نمایش برای زبان‌آموز
              </Link>
            </>
          ) : null}
        </p>
      </div>
      <PracticeCardAdmin
        lesson={card as unknown as CourseLesson}
        courseId={card.course_id as string}
        smartOn={typeof modes?.smart === "boolean" ? modes.smart : !!set}
        manualOn={typeof modes?.manual === "boolean" ? modes.manual : !set}
        hasSet={!!set}
        exerciseCount={exercises.length}
      />
    </div>
  );
}
