"use client";

import { useState } from "react";
import type { Course } from "@/lib/courses/types";
import type { Locale } from "@/lib/i18n/config";
import { HorizontalScrollCard } from "@/components/shop/HorizontalScrollCard";
import { HorizontalScrollContainer } from "@/components/shop/HorizontalScrollContainer";

type Tab = "four-skills" | "specialized" | "books";

interface BookstoreBrowserProps {
  fourSkillsCourses: Course[];
  specializedCourses: Course[];
  locale: Locale;
}

const tabLabels: Record<Tab, string> = {
  "four-skills": "دوره های چهارمهارت",
  specialized: "دوره های تخصصی",
  books: "کتاب ها",
};

export function BookstoreBrowser({
  fourSkillsCourses,
  specializedCourses,
  locale,
}: BookstoreBrowserProps) {
  const [activeTab, setActiveTab] = useState<Tab>("four-skills");

  const tabs: Tab[] = ["four-skills", "specialized", "books"];

  return (
    <div className="space-y-6 mt-6">
      {/* Tabs */}
      <div className="flex gap-2 border-b border-line">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-3 font-medium text-sm transition border-b-2 -mb-px ${
              activeTab === tab
                ? "text-ink border-ink"
                : "text-ink-soft border-transparent hover:text-ink"
            }`}
            dir="auto"
          >
            {tabLabels[tab]}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="space-y-4">
        {activeTab === "four-skills" && (
          <HorizontalScrollContainer>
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
                price={29900} // TODO: Get from product table
                category="four-skills"
                actionLabel="خرید"
                actionHref={`/shop/checkout/${course.id}`}
                locale={locale}
              />
            ))}
          </HorizontalScrollContainer>
        )}

        {activeTab === "specialized" && (
          <HorizontalScrollContainer>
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
                price={49900} // TODO: Get from product table
                category="specialized"
                actionLabel="خرید"
                actionHref={`/shop/checkout/${course.id}`}
                locale={locale}
              />
            ))}
          </HorizontalScrollContainer>
        )}

        {activeTab === "books" && (
          <div className="text-center py-12 text-ink-soft">
            کتاب‌ها به زودی اضافه می‌شوند
          </div>
        )}
      </div>
    </div>
  );
}
