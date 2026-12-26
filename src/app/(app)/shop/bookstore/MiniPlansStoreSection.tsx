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
    <section dir={fa ? "rtl" : "ltr"} aria-labelledby="mini-store-plans" className="mt-8 grid min-w-0 grid-cols-[78px_minmax(0,1fr)] items-center gap-2.5 border-b border-line pb-4">
      <h2 id="mini-store-plans" className="grid min-h-[78px] place-items-center rounded-[14px] border border-[#eacfe4] bg-[#faeaf5] px-2 text-center font-display text-[11px] leading-5 font-bold text-[#ad527e]">{fa ? "اشتراک دستیار" : "Assistant plans"}</h2>

      {plans.length ? (
        <div className="min-w-0 overflow-x-auto pb-2 scrollbar-hide snap-x snap-proximity">
          <div className="flex w-max min-w-full items-stretch gap-2.5">
            {plans.map((plan, index) => {
              const featured = plan.recommended;
              const width = "w-[min(82vw,285px)] shrink-0 snap-start";
              const card = (
                <article className={`h-full rounded-[25px] border border-line bg-white p-3 shadow-soft ${index === 0 ? "border-[#c6935b]" : index === 1 ? "border-[#aab2c5]" : "border-[#d3ad56]"}`}>
                  <div className={`grid size-9 place-items-center rounded-full text-lg shadow-soft ${index === 0 ? "bg-[#e6bd8b]" : index === 1 ? "bg-[#d6dbe7]" : "bg-[#f5dc8e]"}`} aria-hidden="true">✦</div>
                  <h3 className="mt-2 text-sm font-extrabold">{plan.name}</h3>
                  <p className="mt-1 text-[10px] text-ink-soft">{fa ? `${number(plan.duration_days)} روز اعتبار` : `${number(plan.duration_days)} days`}</p>
                  <div className="mt-2 flex items-end gap-1.5">
                    <span className="text-base font-extrabold tracking-tight">{number(Number(plan.price))}</span>
                    <span className="pb-1 text-xs text-ink-soft">{fa ? "تومان" : "Toman"}</span>
                  </div>
                  <ul className="mt-2 space-y-1 border-t border-slate-100 pt-2 text-[10px] leading-5 text-ink-soft">
                    <li className="flex gap-2"><span className="font-bold text-violet">✓</span><span>{fa ? `${number(plan.public_chat_quota)} پیام چت عمومی` : `${number(plan.public_chat_quota)} public chat messages`}</span></li>
                    <li className="flex gap-2"><span className="font-bold text-violet">✓</span><span>{fa ? `${number(plan.conversation_quota)} پیام مکالمهٔ متنی` : `${number(plan.conversation_quota)} text conversation messages`}</span></li>
                    <li className="flex gap-2"><span className="font-bold text-violet">✓</span><span>{fa ? `${number(plan.writing_53_quota)} تصحیح سؤال ۵۳` : `${number(plan.writing_53_quota)} Q53 corrections`}</span></li>
                    <li className="flex gap-2"><span className="font-bold text-violet">✓</span><span>{fa ? `${number(plan.writing_54_quota)} تصحیح سؤال ۵۴` : `${number(plan.writing_54_quota)} Q54 corrections`}</span></li>
                  </ul>
                  <div className="[&_button]:!py-2 [&_button]:!text-[11px]"><MiniPlanPurchaseButton code={plan.public_code} /></div>
                </article>
              );
              return featured ? (
                <div key={plan.id} className={`relative ${width} rounded-[27px] bg-gradient-to-br from-pink-400 via-violet-500 to-sky-400 p-[2px]`}>
                  {card}
                </div>
              ) : <div key={plan.id} className={width}>{card}</div>;
            })}
          </div>
        </div>
      ) : (
        <p className="rounded-2xl border border-dashed border-line p-5 text-center text-sm text-ink-soft">{fa ? "فعلاً پلنی برای نمایش منتشر نشده." : "No plans are published yet."}</p>
      )}
    </section>
  );
}
