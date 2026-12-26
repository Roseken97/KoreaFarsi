import { courseMinutes } from "@/lib/courses/duration";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShieldIcon } from "@/components/icons";
import { CoverMedia } from "@/components/media/CoverMedia";
import { ApprovedCourseHeader } from "@/components/courses/ApprovedCourseHeader";
import { ApprovedCourseArt } from "@/components/courses/approved-course-art";
import "@/components/courses/approved-course-design.css";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { lessonCount, levelBucket } from "@/lib/courses/types";
import { getCourseOutline, getCourseResources, getCourseReviews } from "@/lib/courses/queries";
import { fmt, formatNumber } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/server";
import { pageMetadata, snippet } from "@/lib/seo";
import { getCurrentUser } from "@/lib/supabase/server";
import { CourseDetailTabs } from "./CourseDetailTabs";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const [{ slug }, { locale }] = await Promise.all([params, getMessages()]);
  const outline = await getCourseOutline(slug);
  if (!outline) return { title: "Course" };
  const c = outline.course;
  const title = locale === "en" ? c.title_en || c.title : c.title;
  return pageMetadata({ locale, path: `/courses/${slug}`, title, description: snippet(locale === "en" ? c.description_en || c.description : c.description), image: c.cover_image_url, imageAlt: title });
}

/** Course Detail (sketch 07): hero uses the course's own cover image, then key info + tabs (Overview/Lessons/Resources/Reviews). */
export default async function CourseDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [{ m, locale }, outline] = await Promise.all([getMessages(), getCourseOutline(slug)]);
  if (!outline) notFound();
  const { course, units, hasAccess } = outline;
  const t = m.courses;

  const title = locale === "en" ? course.title_en || course.title : course.title;
  const description = locale === "en" ? course.description_en || course.description : course.description;
  const total = lessonCount(units);
  const totalMinutes = courseMinutes(units.flatMap((u) => u.lessons));
  const levelLabel = course.level ? t.levels[levelBucket(course.level) ?? "beginner"] || course.level : null;
  const hasCover = Boolean(course.cover_image_url || course.cover_video_url);

  let resources: Awaited<ReturnType<typeof getCourseResources>> = [];
  let reviews: Awaited<ReturnType<typeof getCourseReviews>> = [];
  let currentUserId: string | null = null;
  if (hasAccess) {
    const [r, rv, currentUser] = await Promise.all([getCourseResources(course.id), getCourseReviews(course.id), getCurrentUser()]);
    resources = r;
    reviews = rv;
    currentUserId = currentUser?.id ?? null;
  }

  return (
    <div className="kf-course-design" data-kf-course-page="course-detail"><div className="cl-page">
      <ApprovedCourseHeader title={t.title} backHref="/courses" backLabel={t.title}/>
      <div className="cl-cover co-detail-hero">
        <div className="co-hero-art">{hasCover?<CoverMedia image={course.cover_image_url} video={course.cover_video_url} sizes="160px" priority/>:<ApprovedCourseArt name="detailArt"/>}</div>
        <div className="co-detail-title"><small lang="ko" dir="ltr">{course.category==="specialized"?"한글 강좌":"한국어 강좌"}</small><h2 dir="auto">{title}</h2>{levelLabel&&<span className="co-level">{levelLabel}</span>}</div>
      </div>
      <div className="cl-facts">
        <KeyInfo icon={<ApprovedCourseArt name="factsLessons"/>} value={formatNumber(total, locale)} label={t.detail.keyInfo.lessons}/>
        <KeyInfo icon={<ApprovedCourseArt name="factsLevel"/>} value={levelLabel??"—"} label={t.detail.keyInfo.level}/>
        <KeyInfo icon={<ApprovedCourseArt name="factsTime"/>} value={totalMinutes>0?fmt(t.detail.keyInfo.minutes,{n:formatNumber(totalMinutes,locale)}):"—"} label={t.detail.keyInfo.duration}/>
      </div>
      {hasAccess&&<div className="co-quick-start"><Link href={`/courses/${slug}/lessons`}><ApprovedCourseArt name="quickStart"/>{locale==="fa"?"ورود به درس‌ها":"Open lessons"}</Link></div>}
      {!hasAccess ? (
        <div className="mt-6 flex flex-col items-center gap-3 rounded-card bg-surface p-6 text-center shadow-soft">
          <ShieldIcon width={28} height={28} className="text-ink-faint" />
          <p className="font-semibold text-ink">{t.lockedTitle}</p>
          <p className="text-sm text-ink-soft">{t.lockedBody}</p>
          <ButtonLink href="/shop/bookstore" className="mt-2 w-auto! px-8">
            {t.getAccessCta}
          </ButtonLink>
        </div>
      ) : (
        <CourseDetailTabs
          course={course}
          locale={locale}
          description={description}
          resources={resources}
          reviews={reviews}
          currentUserId={currentUserId}
        />
      )}
    </div></div>
  );
}

function KeyInfo({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div>{icon}<small dir="auto">{label}</small><b dir="auto">{value}</b></div>
  );
}
