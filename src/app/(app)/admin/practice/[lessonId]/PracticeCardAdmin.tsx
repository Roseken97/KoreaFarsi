"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { savePracticeModes } from "@/lib/courses/admin-actions";
import type { CourseLesson } from "@/lib/courses/types";
import { ExercisesEditor } from "../../courses/[id]/ExercisesEditor";
import { PracticeSetEditor } from "../../courses/[id]/PracticeSetEditor";

/** The two kinds of practice of one card, each with an on/off switch for learners and its own editor. */
export function PracticeCardAdmin({ lesson, courseId, smartOn, manualOn, hasSet, exerciseCount }: { lesson: CourseLesson; courseId: string; smartOn: boolean; manualOn: boolean; hasSet: boolean; exerciseCount: number }) {
  const router = useRouter();
  const [modes, setModes] = useState({ smart: smartOn, manual: manualOn });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function flip(key: "smart" | "manual") {
    const next = { ...modes, [key]: !modes[key] };
    setBusy(true);
    setError(null);
    const r = await savePracticeModes(lesson.id, next);
    setBusy(false);
    if (!r.ok) return setError(r.error ?? "error");
    setModes(next);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      {error && <p className="rounded-field bg-danger-soft px-4 py-2 text-sm text-danger">{error}</p>}
      {!modes.smart && !modes.manual && <p className="rounded-field bg-orange-50 px-4 py-2 text-sm text-orange-800">هر دو خاموش‌اند: زبان‌آموزان این کارت را بدون تمرین می‌بینند.</p>}
      <Section
        title="تمرین هوشمند"
        subtitle="سه مرحله‌ی تصادفی (آماده‌سازی، ترکیبی، چالش) که از روی حروف درس ساخته می‌شود."
        on={modes.smart}
        busy={busy}
        onFlip={() => flip("smart")}
        warn={modes.smart && !hasSet ? "روشن است ولی هنوز حروفی ذخیره نشده؛ تا وقتی ذخیره نکنید به زبان‌آموز نشان داده نمی‌شود." : null}
      >
        <PracticeSetEditor lessonId={lesson.id} courseId={courseId} initial={(lesson as unknown as { practice_set?: unknown }).practice_set} />
      </Section>
      <Section
        title="تمرین‌های دستی"
        subtitle="تمرین‌هایی که خودتان یکی‌یکی و به ترتیب ثابت می‌نویسید."
        on={modes.manual}
        busy={busy}
        onFlip={() => flip("manual")}
        warn={modes.manual && exerciseCount === 0 ? "روشن است ولی هنوز تمرینی ذخیره نشده." : null}
      >
        <div dir="ltr">
          <ExercisesEditor lesson={lesson} courseId={courseId} onClose={() => router.push("/admin/practice")} />
        </div>
      </Section>
    </div>
  );
}

function Section({ title, subtitle, on, busy, onFlip, warn, children }: { title: string; subtitle: string; on: boolean; busy: boolean; onFlip: () => void; warn: string | null; children: ReactNode }) {
  return (
    <section className={`rounded-card border p-4 shadow-soft ${on ? "border-[#2f6bff]/30 bg-[#f5f8ff]" : "border-line bg-surface"}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>
          <p className="mt-0.5 text-[13px] text-ink-soft">{subtitle}</p>
        </div>
        <button type="button" role="switch" aria-checked={on} aria-label={title} disabled={busy} onClick={onFlip} className={`relative h-7 w-12 shrink-0 rounded-full transition disabled:opacity-50 ${on ? "bg-[#2f6bff]" : "bg-line"}`}>
          <span className={`absolute top-1 size-5 rounded-full bg-white shadow transition-all ${on ? "start-6" : "start-1"}`} />
        </button>
      </div>
      <p className={`mt-1 text-[12px] font-semibold ${on ? "text-[#2f6bff]" : "text-ink-faint"}`}>{on ? "برای زبان‌آموزان روشن" : "برای زبان‌آموزان خاموش"}</p>
      {warn && <p className="mt-2 rounded-field bg-orange-50 px-3 py-2 text-[12px] text-orange-800">{warn}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}
