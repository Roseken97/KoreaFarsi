import type { Metadata } from "next";
import Link from "next/link";
import { channelHref, configuredChannels } from "@/components/ContactLinks";
import { getProducts } from "@/lib/bookstore/catalog";
import { getCourses, getPurchasedCourses } from "@/lib/courses/queries";
import { getMessages } from "@/lib/i18n/server";
import { isCreator } from "@/lib/preview";
import { NOINDEX } from "@/lib/seo";
import { listStorePlans } from "@/lib/bookstore/store-plans";
import { BookstoreBrowser } from "./BookstoreBrowser";
import { bookItem, courseItem } from "@/lib/bookstore/shop-items";
import { MiniPlansStoreSection } from "./MiniPlansStoreSection";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.bookstore.shop.title, robots: NOINDEX };
}

export default async function BookstorePage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const canPreview = await isCreator();
  const publicView = canPreview && (await searchParams).view === "public";
  const preview = canPreview && !publicView;
  const plansPromise = listStorePlans();
  const [{ locale }, courses, products, purchased, plans] = await Promise.all([
    getMessages(),
    getCourses(preview),
    getProducts(preview),
    getPurchasedCourses(),
    plansPromise,
  ]);

  const ownedIds = new Set(publicView ? [] : purchased.map((c) => c.id));
  const productById = new Map(products.map((p) => [p.id, p]));
  const items = [
    ...courses.filter((c) => !c.product_id || productById.has(c.product_id) || preview).map((c) => courseItem(c, c.product_id ? productById.get(c.product_id) : undefined, ownedIds.has(c.id), locale)),
    ...products.filter((p) => p.category === "book").map((p) => bookItem(p, locale)),
  ];

  items.sort((a, b) => Number(Boolean(b.isFeatured && !b.hidden)) - Number(Boolean(a.isFeatured && !a.hidden)));

  const channels = configuredChannels();
  const community = channels.includes("instagram") ? "instagram" : channels.includes("telegram") ? "telegram" : null;

  return (
    <div className="max-w-4xl">
      {canPreview && <Link href={publicView ? "/shop/bookstore" : "/shop/bookstore?view=public"} className="mb-3 inline-block rounded-full border border-line px-3 py-1.5 text-xs font-semibold">{publicView ? "بازگشت به نمای مدیر" : "نمایش فروشگاه مثل خریدار"}</Link>}
      <BookstoreBrowser
        items={items}
        locale={locale}
        communityHref={community ? channelHref(community) : null}
        adminPreview={preview && items.some((item) => item.hidden)}
        miniPlansSection={<MiniPlansStoreSection plans={plans.filter((plan) => Boolean(plan.public_code))} locale={locale} />}
      />
    </div>
  );
}
