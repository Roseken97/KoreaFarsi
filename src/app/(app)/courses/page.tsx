import type { Metadata } from "next";
import { ApprovedCourseHeader } from "@/components/courses/ApprovedCourseHeader";
import "@/components/courses/approved-course-design.css";
import { getPurchasedCourses } from "@/lib/courses/queries";
import { getMessages } from "@/lib/i18n/server";
import { localeAlternates, NOINDEX } from "@/lib/seo";
import { MyCoursesView } from "./MyCoursesView";

export async function generateMetadata(): Promise<Metadata> {
  const { m, locale } = await getMessages();
  return { title: m.courses.metaTitle, alternates: localeAlternates("/courses", locale), robots: NOINDEX };
}

export default async function CoursesPage() {
  const [{ m, locale }, courses] = await Promise.all([
    getMessages(),
    getPurchasedCourses(),
  ]);

  return (
    <div className="kf-course-design"><div className="cl-page">
      <ApprovedCourseHeader title={m.courses.title} backHref="/home" backLabel={m.common.backHome} />

      <MyCoursesView courses={courses} locale={locale} />
    </div></div>
  );
}
