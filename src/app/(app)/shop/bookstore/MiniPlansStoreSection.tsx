import Link from "next/link";
import Image from "next/image";
import { HorizontalScrollContainer } from "@/components/shop/HorizontalScrollContainer";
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
    <section dir={fa ? "rtl" : "ltr"} aria-labelledby="mini-store-plans" className="mt-5">
      <h2 id="mini-store-plans" className="sr-only">{fa ? "اشتراک دستیار اختصاصی" : "Assistant subscriptions"}</h2>

      {plans.length ? (
        <HorizontalScrollContainer title={fa ? "اشتراک دستیار" : "Assistant plans"} appStyle>
            {plans.map((plan) => {
              const featured = plan.recommended;
              const width = "w-[275px] shrink-0 snap-center min-[390px]:w-[308px]";
              const card = (
                <article className={`h-full rounded-[22px] bg-white p-3.5 ${featured ? "shadow-[0_12px_36px_rgba(88,91,201,0.16)]" : "border border-slate-200 shadow-[0_8px_24px_rgba(30,41,59,0.06)]"}`}>
                  <div className="flex items-center gap-2 text-[11px] font-semibold text-ink-soft"><span aria-hidden="true">✦</span>{fa ? "اشتراک دستیار اختصاصی KoreaFarsi" : "KoreaFarsi AI assistant subscription"}</div>
                  <div className="mt-2 flex items-center justify-between gap-2"><h3 className="text-base font-bold">{plan.name}</h3><Image src={`/ui-refresh/KoreaFarsi-Membership-${/pro/i.test(plan.public_code) ? "Pro" : /plus/i.test(plan.public_code) ? "Plus" : "Starter"}.svg`} alt="" width={92} height={65} className="h-12 w-auto"/></div>
                  <p className="mt-1 text-xs text-ink-soft">{fa ? "۳۰ روز استفاده، بدون تمدید خودکار" : "30 days, no automatic renewal"}</p>
                  <div className="mt-2 flex items-end justify-end gap-1.5">
                    <span className="text-lg font-extrabold tracking-tight">{number(Number(plan.price))}</span>
                    <span className="pb-1 text-xs text-ink-soft">{fa ? "تومان" : "Toman"}</span>
                  </div>
                  <ul className="mt-2 grid grid-cols-2 gap-1.5 border-t border-slate-100 pt-2 text-xs leading-5 text-ink-soft">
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
        </HorizontalScrollContainer>
      ) : (
        <p className="mt-6 rounded-2xl border border-dashed border-line p-5 text-center text-sm text-ink-soft">{fa ? "فعلاً پلنی برای نمایش منتشر نشده." : "No plans are published yet."}</p>
      )}

      <p className="mt-1 text-center text-[11px] text-ink-soft">
        {fa ? "برای دیدن پلن بعدی، کارت‌ها رو به طرفین بکش." : "Swipe to see the other plans."}
        {" "}
        <Link href="/ai-hub/plans" className="font-bold text-violet underline underline-offset-2">{fa ? "جزئیات کامل پلن‌ها" : "Plan details"}</Link>
      </p>
    </section>
  );
}
