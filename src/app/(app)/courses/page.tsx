import type { Metadata } from "next";
import { SakuraBranch } from "@/components/brand/SakuraBranch";
import { SeoulSkyline } from "@/components/brand/SeoulSkyline";
import { Hero } from "@/components/shell/Hero";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { getCourseLessonCounts, getCourses, getCourseOutline } from "@/lib/courses/queries";
import { getMessages } from "@/lib/i18n/server";
import { localeAlternates, NOINDEX } from "@/lib/seo";
import { CoursesBrowser } from "./CoursesBrowser";

export async function generateMetadata(): Promise<Metadata> {
  const { m, locale } = await getMessages();
  // The in-app "My courses" view; the public, indexable catalogue is /shop/courses.
  return { title: m.courses.metaTitle, alternates: localeAlternates("/courses", locale), robots: NOINDEX };
}

/** Course list (sketch 06). */
export default async function CoursesPage() {
  const [{ m, locale }, courses] = await Promise.all([getMessages(), getCourses()]);
  const counts = await getCourseLessonCounts(courses.map((c) => c.id));

  // Fetch course outlines for all courses to show expandable lesson lists
  const outlines = await Promise.all(
    courses.map(async (c) => {
      const outline = await getCourseOutline(c.slug);
      return { slug: c.slug, units: outline?.units ?? [] };
    })
  );

  // Build a map of course ID to units
  const courseUnits = courses.reduce(
    (acc, course) => {
      const outline = outlines.find((o) => o.slug === course.slug);
      if (outline) {
        acc[course.id] = outline.units;
      }
      return acc;
    },
    {} as Record<string, typeof outlines[0]["units"]>
  );

  return (
    <div className="animate-fade-up">
      <SubPageHeader title={m.courses.title} backHref="/home" backLabel={m.common.backHome} />
      <p className="mb-5 text-sm text-ink-soft">{m.courses.subtitle}</p>

      {/* Hero — Visual Element (sketch 06, callout #6): brand illustration, or the active announcement banner */}
      <div className="mb-6">
        <Hero placement="courses" locale={locale} size="sm">
          <SakuraBranch className="absolute -top-3 -end-3 w-32 rtl:-scale-x-100" />
          <SeoulSkyline className="absolute! inset-x-0 bottom-0 h-16" />
        </Hero>
      </div>

      <CoursesBrowser courses={courses} lessonCounts={counts} courseUnits={courseUnits} />
    </div>
  );
}
