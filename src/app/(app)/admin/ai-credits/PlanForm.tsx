"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { saveCreditPlan } from "@/lib/chat-agent/credit-actions";
import { toToman, validRial, tomanGuide } from "@/lib/bookstore/format";

export function PlanForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [priceRial, setPriceRial] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const rial = Number(f.get("price"));
    if (!validRial(rial)) { setMsg("قیمت ریالی باید مضرب ۱۰ باشد."); return; }
    setBusy(true);
    const r = await saveCreditPlan({ name: String(f.get("name") || ""), nameEn: String(f.get("nameEn") || ""), price: toToman(rial), tokens: Number(f.get("tokens")), durationDays: Number(f.get("days")), active: true });
    setMsg(r.ok ? "ذخیره شد." : `خطا: ${r.error}`);
    setBusy(false);
    if (r.ok) { form.reset(); setPriceRial(""); router.refresh(); }
  }
  return <form onSubmit={submit} className="grid gap-3 rounded-card bg-surface p-5 shadow-soft sm:grid-cols-2">
    <input name="name" required placeholder="نام پلن" className="rounded-field border border-line bg-cream px-3 py-2"/>
    <input name="nameEn" placeholder="Plan name (English)" className="rounded-field border border-line bg-cream px-3 py-2"/>
    <label className="grid gap-1 text-sm">قیمت (ریال)
      <input name="price" type="number" min="0" step="10" required value={priceRial} onChange={(e) => setPriceRial(e.target.value)} className="rounded-field border border-line bg-cream px-3 py-2"/>
      {priceRial && <small className="text-ink-soft">معادل: {tomanGuide(Number(priceRial))}</small>}
    </label>
    <input name="tokens" type="number" min="1" required placeholder="تعداد توکن" className="rounded-field border border-line bg-cream px-3 py-2"/>
    <input name="days" type="number" min="1" defaultValue="30" required placeholder="مدت اعتبار (روز)" className="rounded-field border border-line bg-cream px-3 py-2"/>
    <button disabled={busy} className="rounded-full bg-violet px-4 py-2 font-semibold text-white disabled:opacity-50">{busy ? "…" : "افزودن پلن"}</button>
    {msg && <p className="text-sm text-ink-soft sm:col-span-2">{msg}</p>}
  </form>;
}
