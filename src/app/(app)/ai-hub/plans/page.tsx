import type { Metadata } from "next";
import Link from "next/link";
import { MiniPlanPurchaseButton } from "@/components/ai-hub/MiniPlanPurchaseButton";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { NOINDEX } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "اشتراک دستیار اختصاصی KoreaFarsi", robots: NOINDEX };
const number = (n: number) => new Intl.NumberFormat("fa-IR").format(n);

export default async function MiniPlansPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const { data: plans } = await supabaseAdmin()?.from("ai_credit_plans").select("id,name,price,duration_days,public_code,recommended,public_chat_quota,conversation_quota,writing_53_quota,writing_54_quota").eq("active", true).eq("published", true).order("sort_order") ?? { data: [] };
  return <main dir="rtl" className="mx-auto min-h-dvh max-w-4xl space-y-6 px-4 py-8">
    <div className="flex items-center justify-between gap-3"><Link href="/ai-hub" className="text-sm text-violet">← برگشت به مینی</Link><Link href="/ai-hub/profile" className="text-sm font-semibold text-violet">پروفایل اشتراک</Link></div>
    <header><h1 className="text-2xl font-bold">اشتراک دستیار اختصاصی KoreaFarsi</h1><p className="mt-2 leading-7 text-ink-soft">با اشتراک دستیار اختصاصی KoreaFarsi برای تمرین و یادگیری زبان کره‌ای در دسترست است. هر پلن ۳۰ روز از زمان فعال‌سازی اعتبار دارد و تمدید خودکار نمی‌شود؛ کیفیت پاسخ‌ها در همهٔ پلن‌ها یکسان است و فقط سهمیه‌ها فرق می‌کنند.</p></header>
    <section className="rounded-2xl border border-violet/30 bg-violet/5 p-5"><h2 className="font-bold">اول می‌تونی رایگان امتحانش کنی</h2><p className="mt-2 text-sm leading-7 text-ink-soft">چت عمومی هر روز تا ۲۰ پیام در دسترسه و از سهمیهٔ پلن کم نمی‌شه. با ورود به حسابت، تست یک‌روزهٔ مکالمه و رایتینگ از اولین استفاده شروع می‌شه: ۲ پیام مکالمهٔ متنی، ۱ تصحیح سؤال ۵۳ و ۱ تصحیح سؤال ۵۴. این تست برای هر حساب یک‌بار فعاله.</p></section>
    <section aria-labelledby="mini-capabilities" className="rounded-2xl border border-line bg-surface p-5">
      <h2 id="mini-capabilities" className="text-lg font-bold">دستیار اختصاصی KoreaFarsi چه کارهایی انجام می‌دهد؟</h2>
      <ul className="mt-3 grid gap-2 text-sm leading-7 text-ink-soft sm:grid-cols-2">
        <li>• پاسخ به پرسش‌های عمومی زبان کره‌ای، معنی واژه‌ها و کاربرد جمله‌ها</li>
        <li>• تمرین مکالمهٔ متنی آزاد یا موضوعی به زبان کره‌ای</li>
        <li>• تصحیح و بازخورد تمرینی برای رایتینگ سؤال ۵۳ تاپیک</li>
        <li>• تصحیح و بازخورد تمرینی برای رایتینگ سؤال ۵۴ تاپیک</li>
      </ul>
      <p className="mt-3 text-xs leading-6 text-ink-soft">سهمیه‌ها جداگانه‌اند؛ مصرف یک قابلیت از سهمیهٔ قابلیت دیگر کم نمی‌کند. دوره‌ها جداگانه فروخته می‌شوند. صوت، تماس زنده و ارزیابی تلفظ در این پلن‌ها نیست.</p>
    </section>
    {params?.payment === "success" && <p role="status" className="rounded-xl bg-emerald-50 p-4 text-emerald-800">پرداخت تأیید شد و پلنت فعال شد. حالا می‌تونی برگردی و از مینی استفاده کنی.</p>}
    {params?.payment === "failed" && <p role="alert" className="rounded-xl bg-rose-50 p-4 text-rose-800">پرداخت یا فعال‌سازی کامل نشد. اگر مبلغ از حسابت کم شده، با پشتیبانی تماس بگیر.</p>}
    {plans?.length ? <section aria-label="اشتراک دستیار اختصاصی KoreaFarsi" className="-mx-4 overflow-x-auto px-4 pb-5 pt-4 scrollbar-hide snap-x snap-mandatory">
      <div className="flex min-w-min items-stretch gap-4">
        {plans.map((p) => {
          const featured = p.recommended;
          const width = "w-[min(92vw,420px)] shrink-0 snap-center md:w-[calc((100%-2rem)/2)]";
          const card = <article className={`h-full rounded-[24px] bg-surface p-6 shadow-soft ${featured ? "shadow-[0_12px_36px_rgba(88,91,201,0.16)]" : "border border-line"}`}>
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-2"><h2 className="min-w-0 text-xl font-bold leading-8">{p.name.replace(/^مینی\s*/u, "")}</h2>{featured && <span className="shrink-0 rounded-full bg-violet/10 px-2.5 py-1 text-xs font-semibold text-violet">پیشنهادی</span>}</div>
            <p className="mt-3 text-2xl font-bold">{number(Number(p.price))} <span className="text-sm font-normal text-ink-soft">تومان</span></p>
            <p className="mt-1 text-sm text-ink-soft">{number(p.duration_days)} روز · بدون تمدید خودکار</p>
            <ul className="mt-5 space-y-2 border-t border-line pt-4 text-sm leading-6">
              <li>تا {number(p.public_chat_quota)} پیام چت عمومی</li><li>{number(p.conversation_quota)} پیام مکالمهٔ متنی</li><li>{number(p.writing_53_quota)} متن برای سؤال ۵۳</li><li>{number(p.writing_54_quota)} متن برای سؤال ۵۴</li>
            </ul>
            <MiniPlanPurchaseButton code={p.public_code}/>
          </article>;
          return featured
            ? <div key={p.id} className={`relative ${width} rounded-[27px] bg-gradient-to-br from-pink-400 via-violet-500 to-sky-400 p-[2px]`}><span className="absolute -top-3 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-gradient-to-r from-pink-500 via-violet-500 to-blue-500 px-4 py-1 text-[10px] font-bold text-white shadow-sm">پیشنهاد ما برای تو</span>{card}</div>
            : <div key={p.id} className={width}>{card}</div>;
        })}
      </div>
    </section> : <p className="rounded-2xl border border-line p-5 text-ink-soft">پلن‌ها هنوز منتشر نشده‌اند. به‌زودی خبرت می‌کنیم.</p>}
    <p className="-mt-4 text-center text-xs text-ink-soft">برای دیدن پلن بعدی، کارت‌ها رو به طرفین بکش.</p>
    <section aria-labelledby="mini-faq" className="space-y-3">
      <h2 id="mini-faq" className="text-xl font-bold">سؤالات متداول</h2>
      <details className="rounded-xl border border-line bg-surface p-4"><summary className="cursor-pointer font-semibold">اعتبار پلن از چه زمانی حساب می‌شود؟</summary><p className="mt-2 text-sm leading-7 text-ink-soft">۳۰ روز از زمانی که پرداخت تأیید و پلن فعال شود. تمدید خودکار نداریم. هر سهمیه فقط برای همان قابلیتی است که روی پلن نوشته شده.</p></details>
      <details className="rounded-xl border border-line bg-surface p-4"><summary className="cursor-pointer font-semibold">اعتبارهای باقی‌مانده به ماه بعد منتقل می‌شوند؟</summary><p className="mt-2 text-sm leading-7 text-ink-soft">خیر. سهمیه‌ها با پایان اعتبار ۳۰روزه منقضی می‌شوند و به دورهٔ بعد انتقال پیدا نمی‌کنند.</p></details>
      <details className="rounded-xl border border-line bg-surface p-4"><summary className="cursor-pointer font-semibold">چرا پلن پس از خرید قابل استرداد نیست؟</summary><p className="mt-2 text-sm leading-7 text-ink-soft">این پلن اعتبار مصرفی برای استفاده از دستیار است. پس از فعال‌سازی، سهمیه قابل مصرف می‌شود و مصرف یا بخشی از اعتبار را نمی‌توان به حالت اولیه برگرداند یا به کاربر دیگری واگذار کرد؛ بنابراین خرید پلن پس از فعال‌سازی قابل استرداد نیست. اگر پرداخت ناموفق بوده یا مبلغی دوبار کسر شده، برای بررسی با پشتیبانی تماس بگیر.</p></details>
      <details className="rounded-xl border border-line bg-surface p-4"><summary className="cursor-pointer font-semibold">اگر پرداخت دستی انتخاب کنم، پلن چه زمانی فعال می‌شود؟</summary><p className="mt-2 text-sm leading-7 text-ink-soft">بعد از ثبت درخواست و ارسال رسید به پشتیبانی، پرداخت بررسی می‌شود. اعتبار فقط پس از تأیید پرداخت فعال خواهد شد.</p></details>
    </section>
  </main>;
}
