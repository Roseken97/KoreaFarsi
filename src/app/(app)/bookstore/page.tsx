import type { Metadata } from "next";
import Link from "next/link";
import { BookstoreHeader } from "@/components/bookstore/BookstoreHeader";
import { getMessages } from "@/lib/i18n/server";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { m, locale } = await getMessages();
  return pageMetadata({ locale, path: "/shop", title: m.bookstore.metaTitle, description: m.shop.metaDescription });
}

export default async function BookstorePage() {
  const { locale } = await getMessages();
  const fa = locale !== "en";
  return <div className="animate-fade-up"><BookstoreHeader backHref="/home" /><div dir={fa ? "rtl" : "ltr"} className="mt-4 grid gap-4"><header><h1 className="font-display text-2xl font-bold">{fa ? "فروشگاه" : "Store"}</h1><p className="mt-1 text-sm text-ink-soft">{fa ? "محصولات آموزشی و دستیار مینی هرکدوم صفحهٔ جدا دارن." : "Learning products and Mini assistant plans have separate pages."}</p></header><Link href="/bookstore/education" className="rounded-card border border-line bg-surface p-5 shadow-soft"><span className="text-xs font-bold text-teal-deep">{fa ? "محصولات آموزشی" : "LEARNING PRODUCTS"}</span><h2 className="mt-2 text-lg font-bold">{fa ? "دوره‌ها و کتاب‌ها" : "Courses and books"}</h2><p className="mt-1 text-sm text-ink-soft">{fa ? "مرور و خرید محصولات آموزش زبان" : "Browse and purchase language learning products"}</p><span className="mt-4 inline-flex rounded-full bg-teal-deep px-4 py-2 text-sm font-bold text-white">{fa ? "ورود به محصولات" : "Browse products"} ←</span></Link><Link href="/ai-hub/plans" className="rounded-card border border-violet/30 bg-violet/5 p-5 shadow-soft"><span className="text-xs font-bold text-violet">{fa ? "دستیار اختصاصی آموزش" : "LEARNING ASSISTANT"}</span><h2 className="mt-2 text-lg font-bold">{fa ? "پلن‌های مینی" : "Mini plans"}</h2><p className="mt-1 text-sm text-ink-soft">{fa ? "اشتراک مکالمه و تصحیح رایتینگ با مینی" : "Mini subscription for conversation and writing feedback"}</p><span className="mt-4 inline-flex rounded-full bg-violet px-4 py-2 text-sm font-bold text-white">{fa ? "دیدن پلن‌ها" : "View plans"} ←</span></Link></div></div>;
}
