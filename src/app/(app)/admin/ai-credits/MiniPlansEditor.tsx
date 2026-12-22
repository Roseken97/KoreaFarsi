"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { publishMiniPlusPlans, updateMiniPlusPlan } from "@/lib/chat-agent/credit-actions";

type Plan = { id: string; name: string; price: number; duration_days: number; active: boolean; published: boolean; public_code: string; recommended: boolean; public_chat_quota: number; conversation_quota: number; writing_53_quota: number; writing_54_quota: number };
const fields = [
  ["price", "قیمت (تومان)"], ["public_chat_quota", "چت عمومی (پیام)"], ["conversation_quota", "مکالمهٔ متنی (پیام)"], ["writing_53_quota", "تصحیح سؤال ۵۳ (متن)"], ["writing_54_quota", "تصحیح سؤال ۵۴ (متن)"],
] as const;

export function MiniPlansEditor({ plans }: { plans: Plan[] }) {
  const router = useRouter(); const [busy, setBusy] = useState(""); const [message, setMessage] = useState("");
  async function save(id: string, form: HTMLFormElement) {
    setBusy(id); setMessage(""); const d = new FormData(form);
    const r = await updateMiniPlusPlan({ id, price: Number(d.get("price")), publicChat: Number(d.get("public_chat_quota")), conversation: Number(d.get("conversation_quota")), writing53: Number(d.get("writing_53_quota")), writing54: Number(d.get("writing_54_quota")) });
    setMessage(r.ok ? "تغییرات ذخیره شد؛ هنوز منتشر نشده." : `ذخیره نشد: ${r.error}`); setBusy(""); if (r.ok) router.refresh();
  }
  async function publish() { setBusy("publish"); const r = await publishMiniPlusPlans(); setMessage(r.ok ? "هر سه پلن منتشر شدند و برای کاربران نمایش داده می‌شوند." : `انتشار انجام نشد: ${r.error}`); setBusy(""); if (r.ok) router.refresh(); }
  return <>
    <section className="space-y-3">
      {plans.map((p) => <form key={p.id} onSubmit={(e) => { e.preventDefault(); void save(p.id, e.currentTarget); }} className={`rounded-2xl border bg-surface p-4 shadow-soft ${p.recommended ? "border-violet" : "border-line"}`}>
        <div className="mb-3 flex items-center justify-between gap-3"><h2 className="font-bold">{p.name}{p.recommended ? <span className="ms-2 rounded-full bg-violet/10 px-2 py-1 text-xs text-violet">پیشنهادی</span> : null}</h2><span className={`rounded-full px-2.5 py-1 text-xs ${p.published ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>{p.published ? "منتشرشده" : "پیش‌نویس"}</span></div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{fields.map(([key, label]) => <label key={key} className="grid gap-1 text-xs text-ink-soft"><span>{label}</span><input name={key} type="number" min={key === "price" ? 1 : 0} step="1" required defaultValue={p[key]} className="min-w-0 rounded-xl border border-line bg-cream px-3 py-2 text-sm text-ink"/></label>)}</div>
        <p className="mt-2 text-xs text-ink-soft">اعتبار: {p.duration_days} روز از زمان فعال‌سازی · تمدید خودکار ندارد</p>
        <button disabled={busy === p.id} className="mt-3 rounded-full border border-line px-4 py-2 text-sm font-semibold disabled:opacity-50">{busy === p.id ? "در حال ذخیره…" : "ذخیرهٔ تغییرات"}</button>
      </form>)}
      {!plans.length && <p className="rounded-xl border border-line p-4 text-sm">سه پلن پیدا نشد. مهاجرت و seed پلن‌ها را بررسی کن.</p>}
    </section>
    <section className="rounded-2xl border border-violet/30 bg-violet/5 p-4"><h2 className="font-bold">انتشار روی سایت و اپ</h2><p className="mt-1 text-sm leading-6 text-ink-soft">قبل از انتشار، سیستم بررسی می‌کند نسخهٔ جدید سرویس پرداخت هم فعال باشد. بعد از انتشار، پلن‌های ذخیره‌شده برای کاربران نمایش داده می‌شوند. این کار با ویرایش قیمت و سهمیه جداست.</p><button type="button" disabled={busy === "publish" || plans.length !== 3} onClick={() => void publish()} className="mt-3 rounded-full bg-violet px-5 py-2.5 font-semibold text-white disabled:opacity-50">{busy === "publish" ? "در حال انتشار…" : "انتشار پلن‌ها"}</button></section>
    {message && <p role="status" className="rounded-xl bg-surface p-3 text-sm">{message}</p>}
  </>;
}
