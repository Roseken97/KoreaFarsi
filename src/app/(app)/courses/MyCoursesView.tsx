"use client";

import Link from "next/link";
import type { Course } from "@/lib/courses/types";
import type { Locale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { HorizontalScrollCard } from "@/components/shop/HorizontalScrollCard";
import { HorizontalScrollContainer } from "@/components/shop/HorizontalScrollContainer";

interface MyCoursesViewProps {
  courses: Course[];
  locale: Locale;
}

export function MyCoursesView({ courses, locale }: MyCoursesViewProps) {
  const { m } = useI18n();
  const tabs = m.bookstore.shop.tabs;
  // Separate courses by category
  const fourSkillsCourses = courses.filter((c) => c.category === "four-skills" || !c.category);
  const specializedCourses = courses.filter((c) => c.category === "specialized");

  if (courses.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <p className="text-ink-soft mb-4">دوره‌ای خریداری نشده است</p>
        <Link href="/shop/bookstore" className="text-clay-deep font-semibold hover:underline">
          مرور فروشگاه
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8 mt-6">
      {/* Four Skills Courses */}
      {fourSkillsCourses.length > 0 && (
        <HorizontalScrollContainer title={tabs.fourSkills}>
          {fourSkillsCourses.map((course) => (
            <HorizontalScrollCard
              key={course.id}
              title={locale === "en" ? course.title_en || course.title : course.title}
              description={
                locale === "en"
                  ? course.description_en || course.description
                  : course.description
              }
              image={course.cover_image_url}
              video={course.cover_video_url}
              category="four-skills"
              actionLabel={m.bookstore.shop.start}
              actionHref={`/courses/${course.slug}`}
              locale={locale}
            />
          ))}
        </HorizontalScrollContainer>
      )}

      {/* Specialized Courses */}
      {specializedCourses.length > 0 && (
        <HorizontalScrollContainer title={tabs.specialized}>
          {specializedCourses.map((course) => (
            <HorizontalScrollCard
              key={course.id}
              title={locale === "en" ? course.title_en || course.title : course.title}
              description={
                locale === "en"
                  ? course.description_en || course.description
                  : course.description
              }
              image={course.cover_image_url}
              video={course.cover_video_url}
              category="specialized"
              actionLabel={m.bookstore.shop.start}
              actionHref={`/courses/${course.slug}`}
              locale={locale}
            />
          ))}
        </HorizontalScrollContainer>
      )}
    </div>
  );
}
