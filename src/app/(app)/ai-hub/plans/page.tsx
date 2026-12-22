import type { Metadata } from "next";
import Link from "next/link";
import { MiniPlanPurchaseButton } from "@/components/ai-hub/MiniPlanPurchaseButton";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { NOINDEX } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "پلن‌های مینی پلاس", robots: NOINDEX };
const number = (n: number) => new Intl.NumberFormat("fa-IR").format(n);

export default async function MiniPlansPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const { data: plans } = await supabaseAdmin()?.from("ai_credit_plans").select("id,name,price,duration_days,public_code,recommended,public_chat_quota,conversation_quota,writing_53_quota,writing_54_quota").eq("active", true).eq("published", true).order("sort_order") ?? { data: [] };
  return <main dir="rtl" className="mx-auto min-h-dvh max-w-4xl space-y-6 px-4 py-8">
    <Link href="/ai-hub" className="text-sm text-violet">← برگشت به مینی</Link>
    <header><h1 className="text-2xl font-bold">پلن‌های مینی پلاس</h1><p className="mt-2 leading-7 text-ink-soft">هر پلن از زمان فعال‌سازی ۳۰ روز اعتبار دارد و تمدید خودکار ندارد. کیفیت پاسخ‌ها در همهٔ پلن‌ها یکسان است؛ فقط تعداد استفاده‌ها فرق می‌کند.</p></header>
    {params?.payment === "success" && <p role="status" className="rounded-xl bg-emerald-50 p-4 text-emerald-800">پرداخت تأیید شد و پلنت فعال شد. حالا می‌تونی برگردی و از مینی استفاده کنی.</p>}
    {params?.payment === "failed" && <p role="alert" className="rounded-xl bg-rose-50 p-4 text-rose-800">پرداخت یا فعال‌سازی کامل نشد. اگر مبلغ از حسابت کم شده، با پشتیبانی تماس بگیر.</p>}
    {plans?.length ? <section className="grid gap-4 md:grid-cols-3">{plans.map((p) => <article key={p.id} className={`rounded-2xl border bg-surface p-5 shadow-soft ${p.recommended ? "border-violet ring-1 ring-violet/30" : "border-line"}`}>
      <div className="flex items-start justify-between gap-2"><h2 className="text-lg font-bold">مینی {p.name.replace(/^مینی\s*/u, "")}</h2>{p.recommended && <span className="shrink-0 rounded-full bg-violet/10 px-2.5 py-1 text-xs font-semibold text-violet">پیشنهادی</span>}</div>
      <p className="mt-3 text-2xl font-bold">{number(Number(p.price))} <span className="text-sm font-normal text-ink-soft">تومان</span></p>
      <p className="mt-1 text-sm text-ink-soft">{number(p.duration_days)} روز · بدون تمدید خودکار</p>
      <ul className="mt-5 space-y-2 border-t border-line pt-4 text-sm leading-6">
        <li>{number(p.public_chat_quota)} پیام چت عمومی</li><li>{number(p.conversation_quota)} پیام مکالمهٔ متنی</li><li>{number(p.writing_53_quota)} متن برای سؤال ۵۳</li><li>{number(p.writing_54_quota)} متن برای سؤال ۵۴</li>
      </ul><MiniPlanPurchaseButton code={p.public_code}/>
    </article>)}</section> : <p className="rounded-2xl border border-line p-5 text-ink-soft">پلن‌ها هنوز منتشر نشده‌اند. به‌زودی خبرت می‌کنیم.</p>}
  </main>;
}
