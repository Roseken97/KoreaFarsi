"use client";

import { useState } from "react";
import { ApprovedCourseArt } from "@/components/courses/approved-course-art";
import Link from "next/link";
import type { CourseResource, CourseReview } from "@/lib/courses/types";
import type { CourseOutline } from "@/lib/courses/types";
import type { Locale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { ResourcesTab } from "./ResourcesTab";
import { ReviewsTab } from "./ReviewsTab";

type Tab = "overview" | "reviews";

/** Step 1 of a course: general info and the course's resources, then a button into the lesson list (its own page). */
export function CourseDetailTabs({
  course,
  locale,
  description,
  resources,
  reviews,
  currentUserId,
}: {
  course: CourseOutline["course"];
  locale: Locale;
  description: string | null;
  resources: CourseResource[];
  reviews: CourseReview[];
  currentUserId: string | null;
}) {
  const { m } = useI18n();
  const t = m.courses;
  const [tab, setTab] = useState<Tab>("overview");

  const fa=locale==="fa";
  const text=description??"";
  const firstBreak=text.indexOf("\n\n");
  const cutoff=firstBreak>0&&firstBreak<340?firstBreak:text.length>340?Math.max(1,text.lastIndexOf(" ",340)):text.length;
  const first=text.slice(0,cutoff);
  const rest=text.slice(cutoff).trim();
  const skills=course.skills??[];
  return <>
    <div className="cl-tabs">{(["overview","reviews"] as Tab[]).map(key=><button type="button" key={key} aria-pressed={tab===key} onClick={()=>setTab(key)}>{t.detail.tabs[key]}</button>)}</div>
    {tab==="overview"?<section className="ed-overview">
      <div className="ed-about"><h3>{t.detail.about}</h3><p dir="auto" style={{whiteSpace:"pre-wrap"}}>{first||"—"}</p>{rest&&<details className="ed-more"><summary>{fa?"ادامهٔ توضیحات":"Read more"}</summary><p dir="auto" style={{whiteSpace:"pre-wrap"}}>{rest}</p></details>}</div>
      {skills.length>0&&<><h3 className="ed-features-heading">{fa?"ویژگی‌های دوره":"Course features"}</h3><div className="ed-features">{skills.map((skill,i)=>{const label=locale==="en"?skill.title_en||skill.title:skill.title; return <article className="ed-feature" key={`${skill.icon}-${i}`} style={{"--ed-c":["#8155ba","#c5776c","#388d83","#b98b3e"][i%4],"--ed-bg":["#eee2fb","#fbe8e2","#e2f5ee","#fdf0d8"][i%4],"--ed-edge":["#e2cdf6","#f6d5c9","#cdebe1","#f7e1b4"][i%4]} as React.CSSProperties}><ApprovedCourseArt name={(`feature${i%4}`) as "feature0"|"feature1"|"feature2"|"feature3"} className="ed-feature-art"/><div className="ed-feature-copy"><b>{label}</b></div></article>})}</div></>}
      <div className="ed-resource"><ApprovedCourseArt name="resource" className="ed-resource-icon"/><div><h3>{t.detail.resourcesTitle}</h3>{!resources.length&&<p>{fa?"هنوز منبعی ثبت نشده.":"No resources yet."}</p>}</div></div>{resources.length>0&&<ResourcesTab resources={resources} locale={locale}/>}
    </section>:<section className="cl-detail-card"><ReviewsTab courseId={course.id} courseSlug={course.slug} reviews={reviews} currentUserId={currentUserId} locale={locale}/></section>}
    <Link href={`/courses/${course.slug}/lessons`} className="cl-primary">{t.detail.lessonsCta}<ApprovedCourseArt name="ownedArrow"/></Link>
  </>;
}
