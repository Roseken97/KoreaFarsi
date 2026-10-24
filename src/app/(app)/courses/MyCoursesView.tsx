"use client";

import type { Course } from "@/lib/courses/types";
import type { Locale } from "@/lib/i18n/config";
import { HorizontalScrollCard } from "@/components/shop/HorizontalScrollCard";
import { HorizontalScrollContainer } from "@/components/shop/HorizontalScrollContainer";

interface MyCoursesViewProps {
  courses: Course[];
  locale: Locale;
}

export function MyCoursesView({ courses, locale }: MyCoursesViewProps) {
  // Separate courses by category
  const fourSkillsCourses = courses.filter((c) => c.category === "four-skills" || !c.category);
  const specializedCourses = courses.filter((c) => c.category === "specialized");

  if (courses.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <p className="text-ink-soft mb-4">دوره‌ای خریداری نشده است</p>
        <a href="/shop/bookstore" className="text-clay-deep font-semibold hover:underline">
          مرور فروشگاه
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-8 mt-6">
      {/* Four Skills Courses */}
      {fourSkillsCourses.length > 0 && (
        <HorizontalScrollContainer title="دوره های چهارمهارت">
          {fourSkillsCourses.map((course) => (
            <HorizontalScrollCard
              key={course.id}
              id={course.id}
              title={locale === "en" ? course.title_en || course.title : course.title}
              description={
                locale === "en"
                  ? course.description_en || course.description
                  : course.description
              }
              image={course.cover_image_url}
              price={0}
              category="four-skills"
              actionLabel="شروع دوره"
              actionHref={`/courses/${course.slug}`}
              locale={locale}
            />
          ))}
        </HorizontalScrollContainer>
      )}

      {/* Specialized Courses */}
      {specializedCourses.length > 0 && (
        <HorizontalScrollContainer title="دوره های تخصصی">
          {specializedCourses.map((course) => (
            <HorizontalScrollCard
              key={course.id}
              id={course.id}
              title={locale === "en" ? course.title_en || course.title : course.title}
              description={
                locale === "en"
                  ? course.description_en || course.description
                  : course.description
              }
              image={course.cover_image_url}
              price={0}
              category="specialized"
              actionLabel="شروع دوره"
              actionHref={`/courses/${course.slug}`}
              locale={locale}
            />
          ))}
        </HorizontalScrollContainer>
      )}
    </div>
  );
}
