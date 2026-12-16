import type { Metadata } from "next";
import Link from "next/link";
import { SiteIntro } from "@/components/site/SiteIntro";
import { SitePage } from "@/components/site/SitePage";
import { getLocale } from "@/lib/i18n/server";
import { pageMetadata } from "@/lib/seo";

const fa = { title: "دربارهٔ کوریافارسی", kicker: "آموزش زبان کره‌ای به فارسی", intro: "کوریافارسی برای فارسی‌زبان‌هایی است که می‌خواهند زبان کره‌ای یاد بگیرند. هدف ما این است که مسیر یادگیری، از الفبای هانگول به بعد، روشن‌تر و ساده‌تر باشد.", cards: [
  ["دوره‌ها و کتاب‌ها", "دوره‌ها و کتاب‌های موجود را در فروشگاه ببینید. محتوای هر محصول، شیوهٔ دسترسی و پشتیبانی را در صفحهٔ همان محصول بررسی کنید.", "/shop", "دیدن فروشگاه"],
  ["مدرس کوریافارسی", "رز، مدرس زبان کره‌ای و طراح محتوای آموزشی کوریافارسی است.", "/teacher", "معرفی مدرس"],
  ["ارتباط با ما", "اگر دربارهٔ شروع یادگیری یا خرید سؤالی دارید، راه‌های تماس و پیگیری را در صفحهٔ تماس ببینید.", "/contact", "تماس با ما"],
] };
const en = { title: "About KoreaFarsi", kicker: "Learn Korean in Persian", intro: "KoreaFarsi is for Persian speakers learning Korean. Our goal is to make the path from the Hangul alphabet onward clearer and easier to follow.", cards: [
  ["Courses and books", "Browse available courses and books. Each listing describes what is included, how to access it and what support is offered.", "/shop", "Browse the shop"],
  ["Meet the teacher", "Rose teaches Korean and designs learning materials for KoreaFarsi.", "/teacher", "Meet Rose"],
  ["Get in touch", "For questions about getting started or making a purchase, see the Contact page.", "/contact", "Contact us"],
] };

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = locale === "en" ? en : fa;
  return pageMetadata({ locale, path: "/about", title: t.title, description: t.intro });
}

export default async function AboutPage() {
  const t = await getLocale() === "en" ? en : fa;
  return (
    <SitePage>
      <SiteIntro kicker={t.kicker} title={t.title} subtitle={t.intro} ko="소개" accent="#2FE6E0" />
      <section className="mx-auto grid max-w-[1200px] gap-4 px-5 pb-20 sm:grid-cols-3 sm:px-6">
        {t.cards.map(([title, body, href, label]) => (
          <div key={href} className="flex flex-col gap-3 rounded-[28px] border border-white/12 bg-white/5 p-6">
            <h2 className="m-0 text-xl font-black text-white">{title}</h2>
            <p className="m-0 text-[15px] text-[#C9BEE3]">{body}</p>
            <Link href={href} className="mt-auto pt-2 text-sm font-bold text-[#6FF3EE] underline underline-offset-4">{label}</Link>
          </div>
        ))}
      </section>
    </SitePage>
  );
}
