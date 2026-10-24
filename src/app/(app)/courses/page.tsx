import type { Metadata } from "next";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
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
    <div className="animate-fade-up">
      <SubPageHeader title={m.courses.title} backHref="/home" backLabel={m.common.backHome} />
      <p className="mb-5 text-sm text-ink-soft">{m.courses.subtitle}</p>

      <MyCoursesView courses={courses} locale={locale} />
    </div>
  );
}
