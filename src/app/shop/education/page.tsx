import type { Metadata } from "next";
import Link from "next/link";
import { SitePage } from "@/components/site/SitePage";
import { SiteShopBrowser } from "@/components/shop/SiteShopBrowser";
import { getProducts } from "@/lib/bookstore/catalog";
import { bookItem, courseItem } from "@/lib/bookstore/shop-items";
import { getCourses, getPurchasedCourses } from "@/lib/courses/queries";
import { getMessages } from "@/lib/i18n/server";
import { isCreator } from "@/lib/preview";
import { NOINDEX, pageMetadata } from "@/lib/seo";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function generateMetadata(): Promise<Metadata> {
  const [{ m, locale }, products] = await Promise.all([getMessages(), getProducts()]);
  // An empty listing is a thin page: keep it out of the index until it has items.
  return pageMetadata({ locale, path: "/shop/education", title: locale === "en" ? "Learning products" : "محصولات آموزشی", description: m.shop.metaDescription, robots: products.some((p) => !p.is_sample) || miniPlans.length ? undefined : NOINDEX });
}

/**
 * Website shop: the app shop's layout (banner, search, and lanes for four-skills courses, specialized courses and
 * books) in the website's look. Same catalogue and visibility rules as the app: creators also see Preview items.
 */
export default async function EducationShopPage() {
  const preview = await isCreator();
  const [{ m, locale }, courses, products, purchased] = await Promise.all([getMessages(), getCourses(preview), getProducts(preview), getPurchasedCourses()]);
  const t = m.shop;
  const s = m.bookstore.shop;

  const owned = new Set(purchased.map((c) => c.id));
  const productById = new Map(products.map((p) => [p.id, p]));
  const items = [
    ...courses.map((c) => courseItem(c, c.product_id ? productById.get(c.product_id) : undefined, owned.has(c.id), locale, "site")),
    ...products.filter((p) => p.category === "book").map((p) => bookItem(p, locale, "site")),
  ];

  return (
    <SitePage>
      <div className="mx-auto max-w-[1200px] px-5 pt-14 pb-24 sm:px-6">
        <span className="text-[13px] font-extrabold tracking-wide text-[#6FF3EE]">{t.kicker}</span>
        <h1 className="m-0 mt-2 text-[clamp(30px,5vw,48px)] leading-tight font-black text-white">{t.title}</h1>
        <p className="mt-3 max-w-[640px] text-[#C9BEE3]">{t.subtitle}</p>
        {preview && <p className="mt-4 rounded-2xl border border-dashed border-white/30 bg-white/[0.04] px-4 py-3 text-[14px] leading-7 text-[#E4DAF7]">{s.adminNote}</p>}

        <section className="relative mt-8 overflow-hidden rounded-[28px] border border-white/10 bg-gradient-to-br from-[#B79CFF]/25 via-[#5D8FE8]/15 to-[#2FE6E0]/20 p-6 sm:p-8">
          <div aria-hidden="true" className="pointer-events-none absolute -top-16 end-[-6%] size-[260px] rounded-full bg-[#FF8FC7] opacity-25 blur-[90px]" />
          <span className="relative text-[13px] font-extrabold tracking-wide text-[#6FF3EE]">{s.hero.kicker}</span>
          <h2 className="relative m-0 mt-2 max-w-[640px] text-[clamp(22px,3.4vw,32px)] leading-snug font-black text-white">{s.hero.title}</h2>
          <Link href="#catalog" className="relative mt-5 inline-flex rounded-full bg-white/90 px-6 py-2.5 text-sm font-extrabold text-[#1C1336] hover:bg-white">
            {s.hero.cta}
          </Link>
        </section>

        <div className="mt-8">
          {items.length === 0 ? (
            <p className="rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center text-[#C9BEE3]">{t.emptyCatalog}</p>
          ) : (
            <SiteShopBrowser items={items} locale={locale} />
          )}
        </div>
      </div>
    </SitePage>
  );
}
