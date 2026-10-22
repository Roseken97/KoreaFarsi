import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BlobTile, SegmentBar, lessonTone, litSegmentsFor } from "@/components/courses/LessonCard";
import { ChevronIcon, LayersIcon, LevelIcon, PlayIcon, TargetIcon, WatchIcon } from "@/components/icons";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { getLessonWithCourse, isLessonBookmarked } from "@/lib/courses/queries";
import { flattenLessons, isLessonUnlocked, levelBucket, type CourseLesson } from "@/lib/courses/types";
import { UNIT_ICONS } from "@/lib/courses/unitIcons";
import { fmt, formatNumber, type Locale } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/supabase/server";
import { BookmarkButton } from "./BookmarkButton";
import { LessonMaterials } from "./LessonMaterials";
import { NOINDEX } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ slug: string; lessonId: string }> }): Promise<Metadata> {
  const { slug, lessonId } = await params;
  const result = await getLessonWithCourse(slug, lessonId);
  return { title: result?.lesson.title ?? "Lesson", robots: NOINDEX };
}

/** How many steps the Start page's learning path will have — main content + whichever of script/vocabulary/notes exist. */
function countLearningSteps(lesson: CourseLesson, locale: Locale): number {
  let n = 1;
  if (lesson.vocabulary.length > 0) n += 1;
  if (locale === "en" ? lesson.script_en || lesson.script : lesson.script) n += 1;
  if (lesson.notes) n += 1;
  return n;
}

/** Lesson Overview (sketch 09) — shown before "Start Lesson" opens the actual content (tabs page, now at .../start). */
export default async function LessonOverviewPage({ params }: { params: Promise<{ slug: string; lessonId: string }> }) {
  const { slug, lessonId } = await params;
  const [{ m, locale }, result] = await Promise.all([getMessages(), getLessonWithCourse(slug, lessonId)]);
  if (!result) notFound();
  const { outline, lesson } = result;
  const t = m.courses;
  const to = t.lesson.overview;

  if (!outline.hasAccess) {
    const user = await getCurrentUser();
    return (
      <div className="animate-fade-up max-w-2xl">
        <OverviewBackHeader backHref={`/courses/${slug}`} />
        <Notice tone="error">{user ? t.lesson.errors.forbidden : t.lesson.errors.unauthenticated}</Notice>
        <ButtonLink href={user ? "/bookstore" : "/auth/login"} className="mt-4 w-auto! px-8">
          {user ? t.getAccessCta : m.auth.login.submit}
        </ButtonLink>
      </div>
    );
  }

  if (!isLessonUnlocked(outline.units, outline.progress, lessonId)) {
    return (
      <div className="animate-fade-up max-w-2xl">
        <OverviewBackHeader backHref={`/courses/${slug}`} />
        <Notice>{t.lesson.locked}</Notice>
        <ButtonLink href={`/courses/${slug}`} className="mt-4 w-auto! px-8">
          {t.title}
        </ButtonLink>
      </div>
    );
  }

  const unit = outline.units.find((u) => u.lessons.some((l) => l.id === lessonId))!;
  const lessonIndexInUnit = unit.lessons.findIndex((l) => l.id === lessonId);
  const bookmarked = await isLessonBookmarked(lessonId);

  const title = locale === "en" ? lesson.title_en || lesson.title : lesson.title;
  const unitTitle = locale === "en" ? unit.title_en || unit.title : unit.title;
  const levelLabel = outline.course.level ? t.levels[levelBucket(outline.course.level) ?? "beginner"] || outline.course.level : null;
  const objectivesText = locale === "en" ? lesson.objectives_en || lesson.objectives : lesson.objectives;
  const objectives = (objectivesText ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const activitiesCount = countLearningSteps(lesson, locale);
  const flat = flattenLessons(outline.units);
  const tone = lessonTone(flat.findIndex((l) => l.id === lessonId));
  const isDone = Boolean(outline.progress[lessonId]);
  const isCurrent = !isDone && flat.find((l) => !outline.progress[l.id])?.id === lessonId;

  return (
    <div className="animate-fade-up max-w-2xl">
      <div className="mb-4 flex items-center justify-between">
        <OverviewBackHeader backHref={`/courses/${slug}`} />
        <BookmarkButton lessonId={lessonId} initialBookmarked={bookmarked} />
      </div>

      {/* Hero card in the same language as the course timeline: the lesson's own blob tile + title + progress segments */}
      <section className="flex items-stretch gap-4 overflow-hidden rounded-hero bg-surface pe-5 shadow-soft">
        <BlobTile tone={tone} icon={UNIT_ICONS[unit.icon] ?? UNIT_ICONS.book} className="h-32 w-36" iconSize={42} />
        <div className="flex min-w-0 flex-1 flex-col justify-center py-4">
          <p className="truncate text-[11px] font-medium text-ink-faint" dir="auto">
            {[levelLabel ?? outline.course.level, unitTitle, fmt(to.lessonLabel, { n: formatNumber(lessonIndexInUnit + 1, locale) })].filter(Boolean).join("  ›  ")}
          </p>
          {lesson.title_ko ? (
            <>
              <h1 lang="ko" className="mt-1 font-display text-2xl leading-tight font-bold text-ink">
                {lesson.title_ko}
              </h1>
              <p className="mt-0.5 truncate text-sm text-ink-soft" dir="auto">
                {title}
              </p>
            </>
          ) : (
            <h1 className="mt-1 font-display text-xl leading-tight font-bold text-ink" dir="auto">
              {title}
            </h1>
          )}
          <SegmentBar tone={tone} lit={litSegmentsFor({ isDone, isCurrent })} className="mt-3" />
        </div>
      </section>

      <div className="mt-4 rounded-[1.4rem] bg-surface p-4 shadow-soft">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-xl text-white" style={{ backgroundColor: tone.solid }}>
            <TargetIcon width={16} height={16} />
          </span>
          <p className="text-sm font-semibold text-ink">{to.objectivesTitle}</p>
        </div>
        {objectives.length > 0 ? (
          <ul className="mt-3 flex flex-col gap-2 text-[13px] leading-6 text-ink-soft">
            {objectives.map((line, i) => (
              <li key={i} className="flex items-start gap-2.5" dir="auto">
                <span className="mt-[9px] size-2 shrink-0 rounded-full" style={{ backgroundColor: tone.light }} aria-hidden="true" />
                <span className="min-w-0">{line}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-[13px] leading-6 text-ink-faint">{to.objectivesEmpty}</p>
        )}
      </div>

      <div className="mt-4 grid grid-cols-3 divide-x divide-line rounded-[1.4rem] bg-surface p-3 shadow-soft">
        <MetaItem icon={<WatchIcon width={18} height={18} />} value={lesson.duration_minutes > 0 ? `${formatNumber(lesson.duration_minutes, locale)}′` : "—"} label={to.meta.time} />
        <MetaItem icon={<LevelIcon width={18} height={18} />} value={levelLabel ?? "—"} label={to.meta.level} />
        <MetaItem icon={<LayersIcon width={18} height={18} />} value={fmt(to.activitiesCount, { n: formatNumber(activitiesCount, locale) })} label={to.meta.activities} />
      </div>

      <h2 className="mt-6 font-display text-lg font-semibold">{to.materialsTitle}</h2>
      <div className="mt-3">
        {lesson.materials.length > 0 ? (
          <LessonMaterials lessonId={lessonId} materials={lesson.materials} locale={locale} tone={tone} />
        ) : (
          <p className="rounded-card border border-dashed border-line p-4 text-center text-sm text-ink-soft">{to.materialsEmpty}</p>
        )}
      </div>

      <Link
        href={`/courses/${slug}/lessons/${lessonId}/start`}
        className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-field bg-violet px-5 text-[15px] font-semibold text-white shadow-soft transition hover:bg-violet-deep active:scale-[0.99]"
      >
        <PlayIcon width={18} height={18} />
        {to.startLesson}
        <ChevronIcon width={16} height={16} className="rtl:-scale-x-100" />
      </Link>
    </div>
  );
}

function OverviewBackHeader({ backHref }: { backHref: string }) {
  return (
    <Link href={backHref} aria-label="Back" className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink-soft shadow-soft hover:text-ink">
      <ChevronIcon width={18} height={18} className="rotate-180" />
    </Link>
  );
}

function MetaItem({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1 px-1 text-center">
      <span className="text-ink-faint">{icon}</span>
      <span className="text-[13px] font-semibold whitespace-nowrap text-ink" dir="auto">
        {value}
      </span>
      <span className="text-[11px] leading-[1.35] text-ink-soft" dir="auto">
        {label}
      </span>
    </div>
  );
}
