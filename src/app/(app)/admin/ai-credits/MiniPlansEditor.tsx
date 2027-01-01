"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { setMiniPlanPublished, updateMiniPlusPlan } from "@/lib/chat-agent/credit-actions";
import { toRial, toToman, validRial, tomanGuide } from "@/lib/bookstore/format";

type Plan = { id: string; name: string; price: number; duration_days: number; active: boolean; published: boolean; public_code: string; recommended: boolean; public_chat_quota: number; conversation_quota: number; writing_53_quota: number; writing_54_quota: number };
const fields = [
  ["price", "قیمت (ریال)"], ["conversation_quota", "مکالمهٔ متنی (پیام)"], ["writing_53_quota", "تصحیح سؤال ۵۳ (متن)"], ["writing_54_quota", "تصحیح سؤال ۵۴ (متن)"],
] as const;

export function MiniPlansEditor({ plans }: { plans: Plan[] }) {
  const router = useRouter(); const [busy, setBusy] = useState(""); const [message, setMessage] = useState("");
  const [rialPrices, setRialPrices] = useState<Record<string, number>>({});
  async function save(id: string, form: HTMLFormElement) {
    const d = new FormData(form); const rial = Number(d.get("price"));
    if (!validRial(rial) || rial === 0) { setMessage("قیمت ریالی باید بیشتر از صفر و مضرب ۱۰ باشد."); return; }
    setBusy(id); setMessage("");
    const r = await updateMiniPlusPlan({ id, price: toToman(rial), conversation: Number(d.get("conversation_quota")), writing53: Number(d.get("writing_53_quota")), writing54: Number(d.get("writing_54_quota")) });
    setMessage(r.ok ? "تغییرات ذخیره شد." : `ذخیره نشد: ${r.error}`); setBusy(""); if (r.ok) router.refresh();
  }
  async function toggleSale(id: string, published: boolean) {
    setBusy(id); setMessage("");
    const r = await setMiniPlanPublished(id, published);
    setMessage(r.ok ? (published ? "پلن برای فروش منتشر شد." : "فروش این پلن متوقف شد.") : `تغییر وضعیت انجام نشد: ${r.error}`);
    setBusy(""); if (r.ok) router.refresh();
  }
  return <>
    <section className="space-y-3">
      {plans.map((p) => <form key={p.id} onSubmit={(e) => { e.preventDefault(); void save(p.id, e.currentTarget); }} className={`rounded-2xl border bg-surface p-4 shadow-soft ${p.recommended ? "border-violet" : "border-line"}`}>
        <div className="mb-3 flex items-center justify-between gap-3"><h2 className="font-bold">{p.name}{p.recommended ? <span className="ms-2 rounded-full bg-violet/10 px-2 py-1 text-xs text-violet">پیشنهادی</span> : null}</h2><span className={`rounded-full px-2.5 py-1 text-xs ${p.published ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>{p.published ? "قابل خرید" : "منتشر نشده · فروش متوقف"}</span></div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{fields.map(([key, label]) => <label key={key} className="grid gap-1 text-xs text-ink-soft"><span>{label}</span>{key === "price" ? <><input name={key} type="number" min="10" step="10" required value={rialPrices[p.id] ?? toRial(p.price)} onChange={(e) => setRialPrices((current) => ({ ...current, [p.id]: Number(e.target.value) }))} className="min-w-0 rounded-xl border border-line bg-cream px-3 py-2 text-sm text-ink"/><small>معادل: {tomanGuide(rialPrices[p.id] ?? toRial(p.price))}</small></> : <input name={key} type="number" min="0" step="1" required defaultValue={p[key]} className="min-w-0 rounded-xl border border-line bg-cream px-3 py-2 text-sm text-ink"/>}</label>)}</div>
        <p className="mt-2 text-xs text-ink-soft">اعتبار: {p.duration_days} روز از زمان فعال‌سازی · تمدید خودکار ندارد</p>
        <div className="mt-3 flex flex-wrap gap-2"><button disabled={Boolean(busy)} className="rounded-full border border-line px-4 py-2 text-sm font-semibold disabled:opacity-50">{busy === p.id ? "در حال انجام…" : "ذخیرهٔ تغییرات"}</button><button type="button" disabled={Boolean(busy)} onClick={() => void toggleSale(p.id, !p.published)} className={`rounded-full px-4 py-2 text-sm font-semibold disabled:opacity-50 ${p.published ? "border border-rose-300 text-rose-700" : "bg-violet text-white"}`}>{p.published ? "عدم انتشار · توقف فروش" : "انتشار برای فروش"}</button></div>
      </form>)}
      {!plans.length && <p className="rounded-xl border border-line p-4 text-sm">سه پلن پیدا نشد. مهاجرت و seed پلن‌ها را بررسی کن.</p>}
    </section>
    {message && <p role="status" className="rounded-xl bg-surface p-3 text-sm">{message}</p>}
  </>;
}
