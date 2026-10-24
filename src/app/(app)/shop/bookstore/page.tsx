import type { Metadata } from "next";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { getProducts } from "@/lib/bookstore/catalog";
import { getCourses, getPurchasedCourses } from "@/lib/courses/queries";
import { getMessages } from "@/lib/i18n/server";
import { NOINDEX } from "@/lib/seo";
import { BookstoreBrowser } from "./BookstoreBrowser";
import { bookItem, courseItem } from "./items";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.bookstore.shop.title, robots: NOINDEX };
}

export default async function BookstorePage() {
  const [{ m, locale }, courses, products, purchased] = await Promise.all([getMessages(), getCourses(), getProducts(), getPurchasedCourses()]);

  const ownedIds = new Set(purchased.map((c) => c.id));
  const productById = new Map(products.map((p) => [p.id, p]));

  const items = [
    ...courses.map((c) => courseItem(c, c.product_id ? productById.get(c.product_id) : undefined, ownedIds.has(c.id), locale)),
    ...products.filter((p) => p.category === "book" && p.is_available).map((p) => bookItem(p, locale)),
  ];

  return (
    <div className="animate-fade-up max-w-4xl">
      <SubPageHeader title={m.bookstore.shop.title} backHref="/home" backLabel={m.common.backHome} />
      <BookstoreBrowser items={items} locale={locale} />
    </div>
  );
}
