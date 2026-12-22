import type { Metadata } from "next";
import { BookstoreBrowser } from "@/components/bookstore/BookstoreBrowser";
import { channelHref, configuredChannels } from "@/components/ContactLinks";
import { BookstoreHeader } from "@/components/bookstore/BookstoreHeader";
import { getProducts } from "@/lib/bookstore/catalog";
import { getMessages } from "@/lib/i18n/server";
import { isCreator } from "@/lib/preview";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { m, locale } = await getMessages();
  return pageMetadata({ locale, path: "/shop", title: locale === "en" ? "Learning products" : "محصولات آموزشی", description: m.shop.metaDescription });
}

export default async function EducationProductsPage() {
  const products = await getProducts(await isCreator());
  const channels = configuredChannels();
  const community = channels.includes("instagram") ? "instagram" : channels.includes("telegram") ? "telegram" : null;
  return <div className="animate-fade-up"><BookstoreHeader backHref="/bookstore" /><BookstoreBrowser products={products} communityHref={community ? channelHref(community) : null} /></div>;
}
