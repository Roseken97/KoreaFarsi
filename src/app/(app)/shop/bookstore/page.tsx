import type { Metadata } from "next";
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

export default async function BookstorePage() {
  const preview = await isCreator();
  const plansPromise = listStorePlans();
  const [{ locale }, courses, products, purchased, plans] = await Promise.all([
    getMessages(),
    getCourses(preview),
    getProducts(preview),
    getPurchasedCourses(),
    plansPromise,
  ]);

  const ownedIds = new Set(purchased.map((c) => c.id));
  const productById = new Map(products.map((p) => [p.id, p]));
  const items = [
    ...courses.map((c) => courseItem(c, c.product_id ? productById.get(c.product_id) : undefined, ownedIds.has(c.id), locale)),
    ...products.filter((p) => p.category === "book").map((p) => bookItem(p, locale)),
  ];

  const channels = configuredChannels();
  const community = channels.includes("instagram") ? "instagram" : channels.includes("telegram") ? "telegram" : null;

  return (
    <div className="max-w-4xl">
      <BookstoreBrowser
        items={items}
        locale={locale}
        communityHref={community ? channelHref(community) : null}
        adminPreview={preview}
        miniPlansSection={<MiniPlansStoreSection plans={plans.filter((plan) => Boolean(plan.public_code))} locale={locale} />}
      />
    </div>
  );
}
