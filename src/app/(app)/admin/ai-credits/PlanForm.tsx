"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveCreditPlan } from "@/lib/chat-agent/credit-actions";

type Plan = { id: string; name: string; name_en: string | null; price: number; tokens: number; duration_days: number; active: boolean };

export function PlanForm({ plan }: { plan?: Plan }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true);
    const f = new FormData(e.currentTarget);
    const r = await saveCreditPlan({ id: plan?.id, name: String(f.get("name")||""), nameEn: String(f.get("nameEn")||""), price: Number(f.get("price")), tokens: Number(f.get("tokens")), durationDays: Number(f.get("days")), active: f.get("active") === "on" });
    setMsg(r.ok ? "ذخیره شد." : `خطا: ${r.error}`); setBusy(false);
    if (r.ok) router.refresh();
  }
  return <form onSubmit={submit} className="grid gap-3 rounded-card bg-surface p-4 shadow-soft sm:grid-cols-2">
    <input name="name" required defaultValue={plan?.name} placeholder="نام پلن" className="rounded-field border border-line bg-cream px-3 py-2"/>
    <input name="nameEn" defaultValue={plan?.name_en ?? ""} placeholder="Plan name (English)" className="rounded-field border border-line bg-cream px-3 py-2"/>
    <input name="price" type="number" min="0" required defaultValue={plan?.price} placeholder="قیمت (تومان)" className="rounded-field border border-line bg-cream px-3 py-2"/>
    <input name="tokens" type="number" min="1" required defaultValue={plan?.tokens} placeholder="تعداد توکن" className="rounded-field border border-line bg-cream px-3 py-2"/>
    <input name="days" type="number" min="1" defaultValue={plan?.duration_days ?? 30} required placeholder="مدت اعتبار (روز)" className="rounded-field border border-line bg-cream px-3 py-2"/>
    <label className="flex items-center gap-2 text-sm"><input name="active" type="checkbox" defaultChecked={plan?.active ?? true}/> فعال باشد</label>
    <button disabled={busy} className="rounded-full bg-violet px-4 py-2 font-semibold text-white disabled:opacity-50">{busy ? "…" : plan ? "ذخیره تغییرات" : "افزودن پلن"}</button>
    {msg && <p className="text-sm text-ink-soft sm:col-span-2">{msg}</p>}
  </form>;
}