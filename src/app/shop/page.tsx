import type { Metadata } from "next";
import Link from "next/link";
import { SitePage } from "@/components/site/SitePage";
import { getMessages } from "@/lib/i18n/server";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { m, locale } = await getMessages();
  return pageMetadata({ locale, path: "/shop", title: m.shop.metaTitle, description: m.shop.metaDescription });
}

export default async function ShopPage() {
  const { locale } = await getMessages();
  const fa = locale !== "en";
  const cards = [
    { href: "/shop/education", tag: fa ? "محصولات آموزشی" : "LEARNING PRODUCTS", title: fa ? "دوره‌ها و کتاب‌ها" : "Courses and books", body: fa ? "دوره‌های زبان کره‌ای و کتاب‌های آموزشی رو اینجا ببین." : "Browse Korean courses and learning books.", action: fa ? "دیدن محصولات" : "Browse products", color: "from-[#5D8FE8]/30 to-[#2FE6E0]/10" },
    { href: "/shop/mini-assistant", tag: fa ? "دستیار آموزش زبان" : "LANGUAGE LEARNING ASSISTANT", title: fa ? "اشتراک‌های مینی" : "Mini plans", body: fa ? "برای تمرین مکالمه و تصحیح رایتینگ، پلن مناسب مینی رو انتخاب کن." : "Choose a Mini plan for conversation and writing practice.", action: fa ? "دیدن پلن‌های مینی" : "View Mini plans", color: "from-[#B79CFF]/30 to-[#FF8FC7]/10" },
  ];
  return <SitePage><div dir={fa ? "rtl" : "ltr"} className="mx-auto max-w-[1100px] px-5 pt-14 pb-24 sm:px-6"><p className="text-[13px] font-extrabold tracking-wide text-[#6FF3EE]">{fa ? "فروشگاه کوریا فارسی" : "KOREAFARSI STORE"}</p><h1 className="mt-2 text-[clamp(30px,5vw,46px)] font-black text-white">{fa ? "چی لازم داری؟" : "What are you looking for?"}</h1><p className="mt-3 max-w-2xl text-[#C9BEE3]">{fa ? "محصولات آموزشی و اشتراک دستیار مینی رو جداگانه ببین و راحت‌تر انتخاب کن." : "Explore learning products and Mini assistant plans separately."}</p><div className="mt-8 grid gap-4 md:grid-cols-2">{cards.map((card) => <Link key={card.href} href={card.href} className={`group rounded-[28px] border border-white/12 bg-gradient-to-br ${card.color} p-6 transition hover:-translate-y-0.5 hover:border-white/25 sm:p-8`}><span className="text-xs font-extrabold tracking-wide text-[#6FF3EE]">{card.tag}</span><h2 className="mt-3 text-2xl font-black text-white">{card.title}</h2><p className="mt-2 text-sm leading-7 text-[#DCD3F0]">{card.body}</p><span className="mt-5 inline-flex rounded-full bg-white/90 px-5 py-2.5 text-sm font-extrabold text-[#1C1336]">{card.action} ←</span></Link>)}</div></div></SitePage>;
}
