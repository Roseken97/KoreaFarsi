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
    <section dir={fa ? "rtl" : "ltr"} aria-labelledby="mini-store-plans" className="mb-8 rounded-[28px] border border-line bg-white px-4 py-7 shadow-soft sm:px-7 sm:py-9">
      <header className="mx-auto max-w-2xl text-center">
        <span className="inline-flex rounded-full bg-violet/10 px-3 py-1 text-[11px] font-bold tracking-wide text-violet">{fa ? "دستیار اختصاصی آموزش" : "LEARNING ASSISTANT"}</span>
        <h2 id="mini-store-plans" className="mt-3 font-display text-2xl font-bold">{fa ? "اشتراک دستیار اختصاصی KoreaFarsi" : "Mini plans"}</h2>
        <p className="mt-2 text-sm leading-6 text-ink-soft">{fa ? "پلن مناسب تمرینت رو انتخاب کن؛ مکالمه و تصحیح رایتینگ با سهمیه‌های جدا." : "Choose a plan for conversation and writing practice, each with its own quota."}</p>
      </header>

      {plans.length ? (
        <div className="mt-8 -mx-4 overflow-x-auto px-4 pb-5 pt-4 scrollbar-hide snap-x snap-mandatory sm:-mx-7 sm:px-7">
          <div className="flex min-w-min items-stretch gap-4">
            {plans.map((plan) => {
              const featured = plan.recommended;
              const width = "w-[min(92vw,420px)] shrink-0 snap-center md:w-[calc((100%-2rem)/2)]";
              const card = (
                <article className={`h-full rounded-[24px] bg-white p-6 ${featured ? "shadow-[0_12px_36px_rgba(88,91,201,0.16)]" : "border border-slate-200 shadow-[0_8px_24px_rgba(30,41,59,0.06)]"}`}>
                  <div className="flex items-center gap-2 text-[11px] font-semibold text-ink-soft"><span aria-hidden="true">✦</span>{fa ? "اشتراک دستیار اختصاصی KoreaFarsi" : "KoreaFarsi AI assistant subscription"}</div>
                  <h3 className="mt-3 text-xl font-extrabold leading-8">{plan.name}</h3>
                  <p className="mt-1 text-xs text-ink-soft">{fa ? "۳۰ روز استفاده، بدون تمدید خودکار" : "30 days, no automatic renewal"}</p>
                  <div className="mt-5 flex items-end gap-1.5">
                    <span className="text-2xl font-extrabold tracking-tight">{number(Number(plan.price))}</span>
                    <span className="pb-1 text-xs text-ink-soft">{fa ? "تومان" : "Toman"}</span>
                  </div>
                  <ul className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-sm leading-6 text-ink-soft">
                    <li className="flex gap-2"><span className="font-bold text-violet">✓</span><span>{fa ? `${number(plan.public_chat_quota)} پیام چت عمومی` : `${number(plan.public_chat_quota)} public chat messages`}</span></li>
                    <li className="flex gap-2"><span className="font-bold text-violet">✓</span><span>{fa ? `${number(plan.conversation_quota)} پیام مکالمهٔ متنی` : `${number(plan.conversation_quota)} text conversation messages`}</span></li>
                    <li className="flex gap-2"><span className="font-bold text-violet">✓</span><span>{fa ? `${number(plan.writing_53_quota)} تصحیح سؤال ۵۳` : `${number(plan.writing_53_quota)} Q53 corrections`}</span></li>
                    <li className="flex gap-2"><span className="font-bold text-violet">✓</span><span>{fa ? `${number(plan.writing_54_quota)} تصحیح سؤال ۵۴` : `${number(plan.writing_54_quota)} Q54 corrections`}</span></li>
                  </ul>
                  <MiniPlanPurchaseButton code={plan.public_code} />
                </article>
              );
              return featured ? (
                <div key={plan.id} className={`relative ${width} rounded-[27px] bg-gradient-to-br from-pink-400 via-violet-500 to-sky-400 p-[2px]`}>
                  <span className="absolute -top-3 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-gradient-to-r from-pink-500 via-violet-500 to-blue-500 px-4 py-1 text-[10px] font-bold text-white shadow-sm">{fa ? "پیشنهاد ما برای تو" : "BEST VALUE FOR YOU"}</span>
                  {card}
                </div>
              ) : <div key={plan.id} className={width}>{card}</div>;
            })}
          </div>
        </div>
      ) : (
        <p className="mt-6 rounded-2xl border border-dashed border-line p-5 text-center text-sm text-ink-soft">{fa ? "فعلاً پلنی برای نمایش منتشر نشده." : "No plans are published yet."}</p>
      )}

      <p className="mt-3 text-center text-xs text-ink-soft">
        {fa ? "برای دیدن پلن بعدی، کارت‌ها رو به طرفین بکش." : "Swipe to see the other plans."}
        {" "}
        <Link href="/ai-hub/plans" className="font-bold text-violet underline underline-offset-2">{fa ? "جزئیات کامل پلن‌ها" : "Plan details"}</Link>
      </p>
    </section>
  );
}
