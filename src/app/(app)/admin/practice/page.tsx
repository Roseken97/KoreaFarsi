import type { Metadata } from "next";
import Link from "next/link";
import { AdminNav } from "@/components/admin/AdminNav";
import { Notice } from "@/components/ui/Notice";
import { sanitizeExercises } from "@/lib/practice/exercises";
import { sanitizeSet } from "@/lib/practice/staged";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { appAdminAccess } from "../guard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Practice", robots: { index: false } };

type Row = { id: string; title: string; course_id: string; unit_id: string; sort_order: number; exercises?: unknown; practice_set?: unknown; practice_modes?: { smart?: boolean; manual?: boolean } | null };

/** Admin → Practice: every practice card of every course, with what each offers learners; open one to set it up. */
export default async function PracticeAdminPage() {
  const access = await appAdminAccess("/admin/practice");
  if (access !== "ok") return <Notice tone={access === "forbidden" ? "error" : undefined}>دسترسی ندارید.</Notice>;
  const store = supabaseAdmin()!;
  const [{ data: courses }, { data: units }, { data: cards }] = await Promise.all([
    store.from("courses").select("id, title").order("created_at", { ascending: true }),
    store.from("course_units").select("id, course_id, sort_order"),
    store.from("course_lessons").select("id, title, course_id, unit_id, sort_order, exercises, practice_set, practice_modes").eq("kind", "practice"),
  ]);
  const unitOrder = new Map((units ?? []).map((u) => [u.id as string, u.sort_order as number]));
  const rows = ((cards ?? []) as Row[]).sort((a, b) => (unitOrder.get(a.unit_id) ?? 0) - (unitOrder.get(b.unit_id) ?? 0) || a.sort_order - b.sort_order);

  return (
    <div dir="rtl" className="max-w-3xl space-y-5 p-4">
      <AdminNav active="practice" />
      <div>
        <h1 className="text-2xl font-bold text-ink">تمرین‌ها</h1>
        <p className="mt-1 text-sm leading-6 text-ink-soft">
          همه‌ی کارت‌های «تمرین» دوره‌ها. برای هر کارت، تمرین هوشمند (ساخت خودکار و تصادفی) و تمرین‌های دستی جدا هستند و هر کدام جداگانه روشن یا خاموش می‌شوند. اگر هر دو روشن باشند، زبان‌آموز هر دو را در دو بخش جدا می‌بیند.
        </p>
      </div>
      {(courses ?? []).map((c) => {
        const list = rows.filter((r) => r.course_id === c.id);
        if (!list.length) return null;
        return (
          <section key={c.id as string} className="rounded-card bg-surface p-4 shadow-soft">
            <h2 className="font-semibold text-ink">{c.title as string}</h2>
            <ul className="mt-2 divide-y divide-line/70">
              {list.map((r) => {
                const set = sanitizeSet(r.practice_set);
                const exercises = sanitizeExercises(r.exercises).length;
                const smartOn = typeof r.practice_modes?.smart === "boolean" ? r.practice_modes.smart : !!set;
                const manualOn = typeof r.practice_modes?.manual === "boolean" ? r.practice_modes.manual : !set;
                const chip = (on: boolean, ready: boolean, label: string, detail: string) => (
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${on && ready ? "bg-success-soft text-success" : on ? "bg-orange-100 text-orange-700" : "bg-cream-deep text-ink-faint"}`}>
                    {label}: {on ? (ready ? "روشن" : "روشن ولی خالی") : "خاموش"}
                    {ready ? ` · ${detail}` : ""}
                  </span>
                );
                return (
                  <li key={r.id}>
                    <Link href={`/admin/practice/${r.id}`} className="flex flex-wrap items-center gap-2 py-2.5 hover:opacity-80">
                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{r.title}</span>
                      {chip(smartOn, !!set, "هوشمند", set ? set.letters.join(" ") : "")}
                      {chip(manualOn, exercises > 0, "دستی", `${exercises} تمرین`)}
                      <span className="text-ink-faint" aria-hidden="true">
                        ‹
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {!rows.length && <p className="text-sm text-ink-soft">هنوز هیچ کارتی از نوع «تمرین» ساخته نشده. در دوره‌ها نوع کارت را «Practice» بگذارید.</p>}
    </div>
  );
}
