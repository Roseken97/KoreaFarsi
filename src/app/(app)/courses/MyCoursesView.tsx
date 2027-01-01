"use client";
import Link from "next/link";
import type { Course } from "@/lib/courses/types";
import type { Locale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { CoverMedia } from "@/components/media/CoverMedia";
import { ApprovedCourseArt } from "@/components/courses/approved-course-art";
import "@/components/courses/approved-course-design.css";

export function MyCoursesView({courses,locale,signedIn}:{courses:Course[];locale:Locale;signedIn:boolean}) {
 const {m}=useI18n();const fa=locale==="fa"; const tabs=m.bookstore.shop.tabs;
 const groups=[{key:"four",title:tabs.fourSkills,ko:"한국어 4대 기능",courses:courses.filter(c=>c.category!=="specialized")},{key:"special",title:tabs.specialized,ko:"한글 강좌",courses:courses.filter(c=>c.category==="specialized")}];
 return <div className="kf-course-design">
 <section className="co-owned-banner"><div><span lang="ko" dir="ltr">내 강좌</span><h2>{fa?"یادگیری رو ادامه بده":"Continue learning"}</h2><p>{fa?"دوره‌هایی که تهیه کردی، اینجا هستن.":"Your purchased courses are here."}</p></div><ApprovedCourseArt name="ownedBanner" className="co-owned-banner-art"/></section>
 {!courses.length?<div className="kf-owned-empty"><ApprovedCourseArt name="ownedEmpty" className="kf-owned-empty-icon"/><strong>{signedIn ? (fa?"هنوز دوره‌ای تهیه نکردی.":"You haven't purchased a course yet.") : (fa?"برای دیدن دوره‌های خریداری‌شده وارد حساب خود شوید.":"Sign in to see your purchased courses.")}</strong><p>{signedIn ? (fa?"بعد از تأیید خرید، دوره‌ها اینجا قرار می‌گیرن.":"Purchased courses appear here after payment confirmation.") : (fa?"با همان حسابی وارد شوید که خرید را با آن انجام داده‌اید.":"Use the same account you used for your purchase.")}</p><Link className="kf-owned-empty-action" href={signedIn?"/shop/bookstore":"/auth/login?next=/courses"}>{signedIn?(fa?"دیدن فروشگاه":"Visit store"):(fa?"ورود به حساب":"Sign in")}<ApprovedCourseArt name="ownedArrow"/></Link></div>:
 groups.filter(g=>g.courses.length>0).map(g=><section className="owned-panel" key={g.key}><div className="owned-heading"><h2>{g.title}</h2></div>{g.courses.map(course=><article className="co-owned-card" key={course.id}><div className="co-owned-art">{course.cover_image_url||course.cover_video_url?<CoverMedia image={course.cover_image_url} video={course.cover_video_url} sizes="140px"/>:<ApprovedCourseArt name="ownedArt"/>}</div><div className="co-owned-copy"><small lang="ko" dir="ltr">{g.ko}</small><h3 dir="auto">{fa?course.title:course.title_en||course.title}</h3>{(fa?course.description:course.description_en||course.description)&&<p className="kf-course-description" dir="auto">{fa?course.description:course.description_en||course.description}</p>}<div className="co-owned-action"><span>{g.title}</span><Link className="co-enter" href={`/courses/${course.slug}`}>{fa?"ورود به دوره":"Open course"}<ApprovedCourseArt name="ownedArrow"/></Link></div></div></article>)}</section>)}
 </div>;
}
