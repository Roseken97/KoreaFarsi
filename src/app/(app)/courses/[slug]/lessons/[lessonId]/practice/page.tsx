import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { Player } from "@/components/practice/Player";
import { SectionTheme } from "@/components/theme/SectionTheme";
import { getLessonWithCourse } from "@/lib/courses/queries";
import { flattenLessons, isLessonUnlocked, isPracticeOnly, lessonNumbers } from "@/lib/courses/types";
import { fmt, formatNumber } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/server";
import { getPracticeStep } from "@/lib/practice/actions";
import { NOINDEX } from "@/lib/seo";
import { StagedHub } from "@/components/practice/staged/StagedHub";
import { StageRunner } from "@/components/practice/staged/StageRunner";
import { buildStage, type Stage } from "@/lib/practice/staged";
import { getStageScores, getWeakItems } from "@/lib/practice/staged-actions";
import { getStudioAvailability } from "@/lib/practice/studio/service";
import { StudioHub } from "@/components/practice/studio/StudioHub";
import { StudioRunner } from "@/components/practice/studio/StudioRunner";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.practice.metaTitle, robots: NOINDEX };
}

/** A practice card's interactive exercises, full screen. Only for someone who may open the lesson; otherwise back to it. */
export default async function LessonPracticePage({ params, searchParams }: PageProps<"/courses/[slug]/lessons/[lessonId]/practice">) {
  const { slug, lessonId } = await params;
  const { stage: stageParam, mode } = await searchParams;
  const [{ m, locale }, result] = await Promise.all([getMessages(), getLessonWithCourse(slug, lessonId)]);
  if (!result) notFound();
  const { outline, lesson } = result;
  const lessonHref = `/courses/${slug}/lessons/${lessonId}`;
  const open = outline.hasAccess && (outline.preview || isLessonUnlocked(outline.units, outline.progress, lessonId));
  const smart = !!lesson.practiceSmart && !!lesson.practiceSet;
  const manual = !!lesson.practiceManual;
  if (!open) redirect(isPracticeOnly(lesson) ? `/courses/${slug}/lessons` : lessonHref);

  // A card that is only practice has no lesson page (it redirects here), so "back" goes to the lesson list.
  const outHref = isPracticeOnly(lesson) ? `/courses/${slug}/lessons` : lessonHref;
  const base = `/courses/${slug}/lessons/${lessonId}/practice`;
  const flat = flattenLessons(outline.units);
  const idx = flat.findIndex((l) => l.id === lessonId);
  const next = idx >= 0 && idx < flat.length - 1 ? flat[idx + 1] : null;
  const nextHref = next ? `/courses/${slug}/lessons/${next.id}` : null;
  const activeMode = Array.isArray(mode) ? mode[0] : mode;
  const wantsManual = activeMode === "manual";
  const wantsLegacy = activeMode === "legacy";
  const legacyBase = wantsLegacy ? `${base}?mode=legacy` : base;
  // The new engine is opt-in and fail-closed. Incomplete/disabled content never replaces the existing practice.
  const availability = !wantsManual && !wantsLegacy ? await getStudioAvailability(slug, lessonId).catch(() => null) : null;
  if (availability) {
    // Passing voluntary practice on a normal lesson does not mark its teaching content done.
    const studioNextHref = lesson.kind === "practice" || (next && (outline.preview || isLessonUnlocked(outline.units, outline.progress, next.id))) ? nextHref : null;
    const n = Number(Array.isArray(stageParam) ? stageParam[0] : stageParam);
    if (n === 1 || n === 2 || n === 3) {
      const stage = n as Stage;
      if (stage > 1 && (availability.best[stage - 2] ?? -1) < availability.pass) redirect(base);
      const lessonLabel = locale === "en" ? lesson.title_en || lesson.title : lesson.title;
      return <StudioRunner key={`${lessonId}:${stage}`} courseSlug={slug} lessonId={lessonId} stage={stage} base={base} lessonLabel={lessonLabel} nextHref={studioNextHref}/>;
    }
    return <StudioHub base={base} backHref={outHref} best={availability.best} pass={availability.pass} signedIn letters={[]} legacyHref={lesson.kind === "practice" && smart ? `${base}?mode=legacy` : null} manualHref={lesson.kind === "practice" && manual ? `${base}?mode=manual` : null} manualCount={lesson.exercises.length} nextHref={(availability.best[2] ?? -1) >= availability.pass ? studioNextHref : null}/>;
  }
  if (lesson.kind !== "practice" || (!smart && !manual)) redirect(isPracticeOnly(lesson) ? `/courses/${slug}/lessons` : lessonHref);

  // Smart (generated) practice: the stage path, or one stage built fresh (random) for this run.
  if (smart && !wantsManual) {
    const set = lesson.practiceSet!;
    const [scores, user] = await Promise.all([getStageScores(lessonId), getCurrentUser()]);
    const n = Number(Array.isArray(stageParam) ? stageParam[0] : stageParam);
    if (n === 1 || n === 2 || n === 3) {
      const stage = n as Stage;
      // A stage opens once the one before it is passed (signed-in learners; guests can try every stage).
      if (user && stage > 1 && (scores.best[stage - 2] ?? -1) < set.pass) redirect(legacyBase);
      const weak = user ? await getWeakItems() : {};
      const drills = buildStage(set, stage, `${lessonId}:${randomUUID()}`, weak);
      return <StageRunner drills={drills} stage={stage} pass={set.pass} base={legacyBase} courseSlug={slug} lessonId={lessonId} signedIn={!!user} nextHref={nextHref} />;
    }
    return <StagedHub base={legacyBase} backHref={wantsLegacy?base:outHref} best={scores.best} pass={set.pass} signedIn={!!user} letters={set.letters} manualHref={manual ? `${base}?mode=manual` : null} manualCount={lesson.exercises.length} nextHref={(scores.best[2] ?? -1) >= set.pass ? nextHref : null} />;
  }
  if (!manual) redirect(base);

  const number = lessonNumbers(flat).get(lessonId) ?? null;
  const title = locale === "en" ? lesson.title_en || lesson.title : lesson.title;
  const { stored, step } = await getPracticeStep(lessonId);

  return (
    <SectionTheme>
    <Player
      lessonId={lessonId}
      courseSlug={slug}
      exercises={lesson.exercises}
      label={number !== null ? fmt(m.practice.lessonLabel, { n: formatNumber(number, locale) }) : title}
      startStep={step}
      stored={stored}
      backHref={smart ? base : outHref}
      nextHref={nextHref}
    />
    </SectionTheme>
  );
}
