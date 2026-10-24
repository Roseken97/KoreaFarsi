"use client";

import { useState } from "react";
import { ExpandableCourseCard } from "@/components/courses/ExpandableCourseCard";
import { levelBucket, type LevelBucket, type Course, type UnitWithLessons } from "@/lib/courses/types";
import { useI18n } from "@/lib/i18n/client";

const LEVELS: LevelBucket[] = ["beginner", "intermediate", "advanced"];

/** Course list with expandable cards showing lessons within each course. */
export function CoursesBrowser({
  courses,
  lessonCounts,
  courseUnits,
}: {
  courses: Course[];
  lessonCounts: Record<string, number>;
  courseUnits: Record<string, UnitWithLessons[]>;
}) {
  const { m } = useI18n();
  const t = m.courses;
  const [active, setActive] = useState<LevelBucket | null>(null);

  const filtered = active ? courses.filter((c) => levelBucket(c.level) === active) : courses;

  return (
    <div>
      {/* Filter tabs — two layers per the sketch: an outer track, and the active pill riding on top of it */}
      <div className="mb-5 flex gap-1 overflow-x-auto rounded-full bg-cream-deep p-1">
        <Tab label={t.allLevels} selected={active === null} onClick={() => setActive(null)} />
        {LEVELS.map((level) => (
          <Tab key={level} label={t.levels[level]} selected={active === level} onClick={() => setActive(level)} />
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="mt-8 rounded-card border border-dashed border-line p-6 text-center text-sm text-ink-soft">{t.empty}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {filtered.map((c) => (
            <li key={c.id}>
              <ExpandableCourseCard
                course={c}
                lessonCount={lessonCounts[c.id] ?? 0}
                units={courseUnits[c.id] ?? []}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Tab({ label, selected, onClick }: { label: string; selected: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${selected ? "bg-surface text-ink shadow-soft" : "text-ink-soft hover:text-ink"}`}
    >
      {label}
    </button>
  );
}
