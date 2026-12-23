import Link from "next/link";
import { MiniPlanPurchaseButton } from "@/components/ai-hub/MiniPlanPurchaseButton";

export type StoreMiniPlan = {
  id: string;
  name: string;
  price: number;
  duration_days: number;
  public_code: string;
  recommended: boolean;
  public_chat_quota: number;
  conversation_quota: number;
  writing_53_quota: number;
  writing_54_quota: number;
};

export function MiniPlansStoreSection({ plans, locale }: { plans: StoreMiniPlan[]; locale: "fa" | "en" }) {
  const fa = locale === "fa";
  const number = (value: number) => new Intl.NumberFormat(fa ? "fa-IR" : "en-US").format(value);

  return (
    <section dir={fa ? "rtl" : "ltr"} aria-labelledby="mini-store-plans" className="mb-8 rounded-card border border-violet/20 bg-violet/5 p-4 shadow-soft sm:p-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="text-xs font-bold text-violet">{fa ? "دستیار اختصاصی آموزش" : "LEARNING ASSISTANT"}</span>
          <h2 id="mini-store-plans" className="mt-1 font-display text-xl font-bold">{fa ? "پلن‌های مینی" : "Mini assistant plans"}</h2>
          <p className="mt-1 text-sm leading-6 text-ink-soft">{fa ? "اشتراک‌های مکالمه و تصحیح رایتینگ، جدا از دوره‌ها و کتاب‌ها." : "Conversation and writing plans, separate from courses and books."}</p>
        </div>
        <Link href="/ai-hub/plans" className="rounded-full border border-violet/30 bg-white px-4 py-2 text-xs font-bold text-violet">
          {fa ? "جزئیات کامل پلن‌ها" : "Plan details"} ←
        </Link>
      </header>

      {plans.length ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan) => (
            <article key={plan.id} className={`rounded-2xl border bg-white p-4 ${plan.recommended ? "border-violet/50 ring-1 ring-violet/20" : "border-line"}`}>
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-bold">{plan.name}</h3>
                {plan.recommended && <span className="shrink-0 rounded-full bg-violet/10 px-2 py-1 text-[10px] font-bold text-violet">{fa ? "پیشنهادی" : "Recommended"}</span>}
              </div>
              <p className="mt-2 text-xl font-extrabold">{number(Number(plan.price))} <span className="text-xs font-normal text-ink-soft">{fa ? "تومان" : "Toman"}</span></p>
              <p className="mt-1 text-xs leading-5 text-ink-soft">
                {fa
                  ? `${number(plan.duration_days)} روز · ${number(plan.conversation_quota)} پیام مکالمه · ${number(plan.writing_53_quota)} تصحیح سؤال ۵۳ · ${number(plan.writing_54_quota)} تصحیح سؤال ۵۴`
                  : `${number(plan.duration_days)} days · ${number(plan.conversation_quota)} conversation messages · ${number(plan.writing_53_quota)} Q53 · ${number(plan.writing_54_quota)} Q54 corrections`}
              </p>
              <MiniPlanPurchaseButton code={plan.public_code} />
            </article>
          ))}
        </div>
      ) : (
        <p className="mt-4 rounded-xl border border-dashed border-violet/20 bg-white p-4 text-sm text-ink-soft">
          {fa ? "فعلاً پلنی برای نمایش منتشر نشده." : "No plans are published yet."}
        </p>
      )}
    </section>
  );
}
