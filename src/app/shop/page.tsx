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
import { MiniPlanPurchaseButton } from "@/components/ai-hub/MiniPlanPurchaseButton";

async function getPublicMiniPlans() {
  const store = supabaseAdmin();
  if (!store) return [];
  const { data } = await store.from("ai_credit_plans").select("id,name,price,duration_days,public_code,recommended,public_chat_quota,conversation_quota,writing_53_quota,writing_54_quota").eq("active", true).eq("published", true).order("sort_order");
  return data ?? [];
}

export async function generateMetadata(): Promise<Metadata> {
  const [{ m, locale }, products, miniPlans] = await Promise.all([getMessages(), getProducts(), getPublicMiniPlans()]);
  // An empty listing is a thin page: keep it out of the index until it has items.
  return pageMetadata({ locale, path: "/shop", title: m.shop.metaTitle, description: m.shop.metaDescription, robots: products.some((p) => !p.is_sample) || miniPlans.length ? undefined : NOINDEX });
}

/**
 * Website shop: the app shop's layout (banner, search, and lanes for four-skills courses, specialized courses and
 * books) in the website's look. Same catalogue and visibility rules as the app: creators also see Preview items.
 */
export default async function ShopPage() {
  const preview = await isCreator();
  const [{ m, locale }, courses, products, purchased, miniPlans] = await Promise.all([getMessages(), getCourses(preview), getProducts(preview), getPurchasedCourses(), getPublicMiniPlans()]);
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

        {miniPlans.length > 0 && <section id="mini-plus" dir="rtl" className="mt-8 rounded-[28px] border border-white/10 bg-white/[0.045] p-5 sm:p-7">
          <p className="text-[13px] font-extrabold tracking-wide text-[#6FF3EE]">دستیار اختصاصی آموزش زبان</p>
          <h2 className="mt-2 text-2xl font-black text-white">پلن‌های مینی</h2>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-[#C9BEE3]">مینی برای پرسش‌های زبان کره‌ای، تمرین مکالمهٔ متنی و تصحیح رایتینگ سؤال‌های ۵۳ و ۵۴ تاپیک کمکت می‌کند. سهمیهٔ هر قابلیت جداست؛ هر پلن ۳۰ روز پس از فعال‌سازی اعتبار دارد و تمدید خودکار نمی‌شود.</p>
          <p className="mt-2 max-w-3xl text-xs leading-6 text-[#E5DDF1]">قبل از خرید می‌تونی با حساب کاربریت یک‌بار تست یک‌روزه داشته باشی: ۱۰ پیام چت عمومی، ۲ پیام مکالمه و یک تصحیح برای هرکدام از سؤال‌های ۵۳ و ۵۴. تست با اولین استفاده شروع می‌شود و سهمیهٔ هر بخش جداگانه حساب می‌شود.</p>
          <p className="mt-2 max-w-3xl text-xs leading-6 text-[#C9BEE3]">صوت، تماس زنده و ارزیابی تلفظ شامل این پلن‌ها نیست. اعتبارها مصرفی‌اند و پس از فعال‌سازی قابل استرداد نیستند؛ اگر پرداخت ناموفق بوده یا مبلغی دوبار کسر شده، با پشتیبانی تماس بگیر.</p>
          <div className="mt-5 grid gap-3 md:grid-cols-3">{miniPlans.map((p) => <article key={p.id} className={`rounded-2xl border p-4 ${p.recommended ? "border-[#B79CFF] bg-[#B79CFF]/10" : "border-white/15 bg-black/10"}`}>
            <div className="flex items-center justify-between gap-2"><h3 className="font-bold text-white">{p.name}</h3>{p.recommended && <span className="rounded-full bg-[#B79CFF]/20 px-2 py-1 text-[11px] font-bold text-white">پیشنهادی</span>}</div>
            <p className="mt-3 text-xl font-black text-white">{new Intl.NumberFormat("fa-IR").format(Number(p.price))} <span className="text-xs font-medium">تومان</span></p>
            <ul className="mt-3 space-y-1.5 text-xs leading-5 text-[#E5DDF1]"><li>{new Intl.NumberFormat("fa-IR").format(p.public_chat_quota)} پیام چت عمومی</li><li>{new Intl.NumberFormat("fa-IR").format(p.conversation_quota)} پیام مکالمهٔ متنی</li><li>{new Intl.NumberFormat("fa-IR").format(p.writing_53_quota)} متن سؤال ۵۳</li><li>{new Intl.NumberFormat("fa-IR").format(p.writing_54_quota)} متن سؤال ۵۴</li></ul>
            <MiniPlanPurchaseButton code={p.public_code}/>
          </article>)}</div>
          <details className="mt-4 rounded-xl border border-white/15 bg-black/10 p-4 text-sm text-[#E5DDF1]"><summary className="cursor-pointer font-bold text-white">سؤالات متداول دربارهٔ پلن‌های مینی</summary><div className="mt-3 space-y-3 leading-7"><p><strong className="text-white">اعتبار از چه زمانی شروع می‌شود؟</strong><br/>از زمان فعال‌شدن پلن، ۳۰ روز فرصت استفاده داری. تمدید خودکار نیست و سهمیهٔ استفاده‌نشده به دورهٔ بعد منتقل نمی‌شود.</p><p><strong className="text-white">چرا خرید قابل استرداد نیست؟</strong><br/>این پلن اعتبار مصرفی دستیار است. پس از فعال‌سازی، سهمیه قابل استفاده است و مصرف یا بخشی از اعتبار را نمی‌توان به حالت اولیه برگرداند یا به کاربر دیگری واگذار کرد؛ برای همین خرید پس از فعال‌سازی قابل استرداد نیست. در صورت پرداخت ناموفق یا کسر دوبارهٔ مبلغ، موضوع را با پشتیبانی پیگیری کن.</p><p><strong className="text-white">پرداخت دستی چطور انجام می‌شود؟</strong><br/>درخواستت را ثبت کن و رسید را برای پشتیبانی بفرست. پلن پس از بررسی و تأیید پرداخت فعال می‌شود.</p></div></details>
        </section>}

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
