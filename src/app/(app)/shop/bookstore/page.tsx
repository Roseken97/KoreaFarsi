import type { Metadata } from "next";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { getMessages } from "@/lib/i18n/server";
import { getCourses } from "@/lib/courses/queries";
import { BookstoreBrowser } from "./BookstoreBrowser";

export async function generateMetadata(): Promise<Metadata> {
  const { m, locale } = await getMessages();
  return { title: "فروشگاه | کوریافارسی" };
}

export default async function BookstorePage() {
  const [{ m, locale }, courses] = await Promise.all([
    getMessages(),
    getCourses(),
  ]);

  // Separate courses by category
  const fourSkillsCourses = courses.filter((c) => c.category === "four-skills" || !c.category);
  const specializedCourses = courses.filter((c) => c.category === "specialized");

  return (
    <div className="animate-fade-up max-w-4xl">
      <SubPageHeader title="فروشگاه" backHref="/home" backLabel="خانه" />

      <BookstoreBrowser
        fourSkillsCourses={fourSkillsCourses}
        specializedCourses={specializedCourses}
        locale={locale}
      />
    </div>
  );
}
