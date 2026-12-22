import type { Metadata } from "next";
import Link from "next/link";
import { BookstoreHeader } from "@/components/bookstore/BookstoreHeader";
import { MiniPlanPurchaseButton } from "@/components/ai-hub/MiniPlanPurchaseButton";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getMessages } from "@/lib/i18n/server";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { m, locale } = await getMessages();
  return pageMetadata({ locale, path: "/shop", title: m.bookstore.metaTitle, description: m.shop.metaDescription });
}

export default async function BookstorePage() {
  const { locale } = await getMessages();
  const fa = locale !== "en";
  const store = supabaseAdmin();
  const { data } = store ? await store.from("ai_credit_plans").select("id,name,price,duration_days,public_code,recommended,conversation_quota,writing_53_quota,writing_54_quota").eq("active", true).eq("published", true).order("sort_order") : { data: [] };
  const plans = (data ?? []).filter((plan) => Boolean(plan.public_code));
  return <div className="animate-fade-up"><BookstoreHeader backHref="/home" /><div dir={fa ? "rtl" : "ltr"} className="mt-4 grid gap-4"><header><h1 className="font-display text-2xl font-bold">{fa ? "فروشگاه" : "Store"}</h1><p className="mt-1 text-sm text-ink-soft">{fa ? "محصولات آموزشی و دستیار مینی هرکدوم صفحهٔ جدا دارن." : "Learning products and Mini assistant plans have separate pages."}</p></header><Link href="/bookstore/education" className="rounded-card border border-line bg-surface p-5 shadow-soft"><span className="text-xs font-bold text-teal-deep">{fa ? "محصولات آموزشی" : "LEARNING PRODUCTS"}</span><h2 className="mt-2 text-lg font-bold">{fa ? "دوره‌ها و کتاب‌ها" : "Courses and books"}</h2><p className="mt-1 text-sm text-ink-soft">{fa ? "مرور و خرید محصولات آموزش زبان" : "Browse and purchase language learning products"}</p><span className="mt-4 inline-flex rounded-full bg-teal-deep px-4 py-2 text-sm font-bold text-white">{fa ? "ورود به محصولات" : "Browse products"} ←</span></Link><Link href="/ai-hub/plans" className="rounded-card border border-violet/30 bg-violet/5 p-5 shadow-soft"><span className="text-xs font-bold text-violet">{fa ? "دستیار اختصاصی آموزش" : "LEARNING ASSISTANT"}</span><h2 className="mt-2 text-lg font-bold">{fa ? "پلن‌های مینی" : "Mini plans"}</h2><p className="mt-1 text-sm text-ink-soft">{fa ? "اشتراک مکالمه و تصحیح رایتینگ با مینی" : "Mini subscription for conversation and writing feedback"}</p><span className="mt-4 inline-flex rounded-full bg-violet px-4 py-2 text-sm font-bold text-white">{fa ? "دیدن پلن‌ها" : "View plans"} ←</span></Link></div>
    {plans.length > 0 && <section dir="rtl" className="mt-6 rounded-card border border-violet/20 bg-surface p-4 shadow-soft"><div className="flex flex-wrap items-end justify-between gap-2"><div><span className="text-xs font-bold text-violet">{fa ? "دستیار اختصاصی آموزش" : "LEARNING ASSISTANT"}</span><h2 className="mt-1 text-lg font-bold">{fa ? "اشتراک‌های مینی" : "Mini assistant plans"}</h2><p className="mt-1 text-xs leading-5 text-ink-soft">{fa ? "پلن‌ها را همین‌جا ببین؛ پرداخت دستی هم در دسترس است." : "Compare plans here; manual payment is available too."}</p></div><Link href="/ai-hub/plans" className="text-xs font-bold text-violet">{fa ? "جزئیات کامل" : "Full details"} ←</Link></div><div className="mt-4 grid gap-3">{plans.map((plan) => <article key={plan.id} className={`rounded-2xl border bg-white p-4 ${plan.recommended ? "border-violet/50" : "border-line"}`}><div className="flex items-center justify-between gap-2"><h3 className="font-bold">{plan.name}</h3>{plan.recommended && <span className="rounded-full bg-violet/10 px-2 py-1 text-[10px] font-bold text-violet">{fa ? "پیشنهادی" : "Recommended"}</span>}</div><p className="mt-2 text-xl font-extrabold">{new Intl.NumberFormat(fa ? "fa-IR" : "en-US").format(Number(plan.price))} <span className="text-xs font-normal text-ink-soft">{fa ? "تومان" : "Toman"}</span></p><p className="mt-1 text-[11px] leading-5 text-ink-soft">{fa ? `${plan.duration_days} روز · ${plan.conversation_quota} پیام مکالمه · ${plan.writing_53_quota} تصحیح سؤال ۵۳ · ${plan.writing_54_quota} تصحیح سؤال ۵۴` : `${plan.duration_days} days · ${plan.conversation_quota} conversation messages · ${plan.writing_53_quota} Q53 and ${plan.writing_54_quota} Q54 corrections`}</p><MiniPlanPurchaseButton code={plan.public_code!} /></article>)}</div></section>}
  </div></div>;
}
