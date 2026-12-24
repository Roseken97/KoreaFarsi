import type { Metadata } from "next";
import Link from "next/link";
import { MiniPlanPurchaseButton } from "@/components/ai-hub/MiniPlanPurchaseButton";
import { SitePage } from "@/components/site/SitePage";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { NOINDEX } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "اشتراک دستیار اختصاصی KoreaFarsi", robots: NOINDEX };
const number = (n: number) => new Intl.NumberFormat("fa-IR").format(n);

export default async function MiniPlansPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const { data: plans } = await supabaseAdmin()?.from("ai_credit_plans").select("id,name,price,duration_days,public_code,recommended,public_chat_quota,conversation_quota,writing_53_quota,writing_54_quota").eq("active", true).eq("published", true).order("sort_order") ?? { data: [] };
  return <SitePage><main dir="rtl" className="mx-auto min-h-dvh max-w-4xl space-y-6 px-4 py-8">
    <Link href="/shop" className="text-sm text-violet">← برگشت به فروشگاه</Link>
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
    {plans?.length ? <section aria-label="اشتراک دستیار اختصاصی KoreaFarsi" className="grid gap-4 md:grid-cols-3">{plans.map((p) => <article key={p.id} className={`rounded-2xl border bg-surface p-5 shadow-soft ${p.recommended ? "border-violet ring-1 ring-violet/30" : "border-line"}`}>
      <div className="flex items-start justify-between gap-2"><h2 className="text-lg font-bold">مینی {p.name.replace(/^مینی\s*/u, "")}</h2>{p.recommended && <span className="shrink-0 rounded-full bg-violet/10 px-2.5 py-1 text-xs font-semibold text-violet">پیشنهادی</span>}</div>
      <p className="mt-3 text-2xl font-bold">{number(Number(p.price))} <span className="text-sm font-normal text-ink-soft">تومان</span></p>
      <p className="mt-1 text-sm text-ink-soft">{number(p.duration_days)} روز · بدون تمدید خودکار</p>
      <ul className="mt-5 space-y-2 border-t border-line pt-4 text-sm leading-6">
        <li>تا ۲۰ پیام چت عمومی در روز</li><li>{number(p.conversation_quota)} پیام مکالمهٔ متنی</li><li>{number(p.writing_53_quota)} متن برای سؤال ۵۳</li><li>{number(p.writing_54_quota)} متن برای سؤال ۵۴</li>
      </ul><MiniPlanPurchaseButton code={p.public_code}/>
    </article>)}</section> : <p className="rounded-2xl border border-line p-5 text-ink-soft">پلن‌ها هنوز منتشر نشده‌اند. به‌زودی خبرت می‌کنیم.</p>}
    <section aria-labelledby="mini-faq" className="space-y-3">
      <h2 id="mini-faq" className="text-xl font-bold">سؤالات متداول</h2>
      <details className="rounded-xl border border-line bg-surface p-4"><summary className="cursor-pointer font-semibold">اعتبار پلن از چه زمانی حساب می‌شود؟</summary><p className="mt-2 text-sm leading-7 text-ink-soft">۳۰ روز از زمانی که پرداخت تأیید و پلن فعال شود. تمدید خودکار نداریم. هر سهمیه فقط برای همان قابلیتی است که روی پلن نوشته شده.</p></details>
      <details className="rounded-xl border border-line bg-surface p-4"><summary className="cursor-pointer font-semibold">اعتبارهای باقی‌مانده به ماه بعد منتقل می‌شوند؟</summary><p className="mt-2 text-sm leading-7 text-ink-soft">خیر. سهمیه‌ها با پایان اعتبار ۳۰روزه منقضی می‌شوند و به دورهٔ بعد انتقال پیدا نمی‌کنند.</p></details>
      <details className="rounded-xl border border-line bg-surface p-4"><summary className="cursor-pointer font-semibold">چرا پلن پس از خرید قابل استرداد نیست؟</summary><p className="mt-2 text-sm leading-7 text-ink-soft">این پلن اعتبار مصرفی برای استفاده از دستیار است. پس از فعال‌سازی، سهمیه قابل مصرف می‌شود و مصرف یا بخشی از اعتبار را نمی‌توان به حالت اولیه برگرداند یا به کاربر دیگری واگذار کرد؛ بنابراین خرید پلن پس از فعال‌سازی قابل استرداد نیست. اگر پرداخت ناموفق بوده یا مبلغی دوبار کسر شده، برای بررسی با پشتیبانی تماس بگیر.</p></details>
      <details className="rounded-xl border border-line bg-surface p-4"><summary className="cursor-pointer font-semibold">اگر پرداخت دستی انتخاب کنم، پلن چه زمانی فعال می‌شود؟</summary><p className="mt-2 text-sm leading-7 text-ink-soft">بعد از ثبت درخواست و ارسال رسید به پشتیبانی، پرداخت بررسی می‌شود. اعتبار فقط پس از تأیید پرداخت فعال خواهد شد.</p></details>
    </section>
  </main></SitePage>;
}
