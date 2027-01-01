"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { saveDiscount, setDiscountActive, type DiscountInput, type DiscountMode, type DiscountRow, type DiscountScope, type DiscountTargets } from "@/lib/discounts/admin-actions";
import { formatPrice, toRial, toToman, validRial, tomanGuide } from "@/lib/bookstore/format";

function empty(mode: DiscountMode): DiscountInput {
  return { id: null, mode, title: "", code: "", scope: "all", percent: 10, amount: null, active: false, startsAt: null, endsAt: null, maxRedemptions: null, productIds: [], courseIds: [] };
}
function localDate(value: string | null) {
  if (!value) return "";
  const d = new Date(value);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0,16);
}
export function DiscountsAdmin({ discounts, targets }: { discounts: DiscountRow[]; targets: DiscountTargets }) {
  const router = useRouter();
  const [mode, setMode] = useState<DiscountMode>("automatic");
  const [form, setForm] = useState<DiscountInput>(empty("automatic"));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const rows = discounts.filter((d) => d.discount_mode === mode);
  function set<K extends keyof DiscountInput>(key: K, value: DiscountInput[K]) { setForm((f) => ({ ...f, [key]: value })); }
  function changeMode(value: DiscountMode) { setMode(value); setForm(empty(value)); setMessage(""); }
  function edit(row: DiscountRow) {
    setMode(row.discount_mode);
    setForm({ id: row.id, mode: row.discount_mode, title: row.title, code: row.discount_mode === "coupon" ? row.code : "",
      scope: row.scope === "mini" ? "all" : row.scope, percent: row.discount_percent, amount: row.discount_toman === null ? null : toRial(row.discount_toman),
      active: row.active, startsAt: row.starts_at, endsAt: row.ends_at, maxRedemptions: row.max_redemptions,
      productIds: row.target_product_ids || [], courseIds: row.target_course_ids || [] });
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (form.amount !== null && !validRial(form.amount)) { setMessage("مبلغ تخفیف ریالی باید مضرب ۱۰ باشد."); return; }
    setBusy(true); setMessage("");
    try {
      const result = await saveDiscount({ ...form, amount: form.amount === null ? null : toToman(form.amount) });
      setMessage(result.ok ? "تخفیف ذخیره شد." : result.error);
      if (result.ok) { setForm(empty(mode)); router.refresh(); }
    } catch { setMessage("خطا در ذخیرهٔ تخفیف."); }
    finally { setBusy(false); }
  }
  async function toggle(id: string, active: boolean) {
    setBusy(true);
    const result = await setDiscountActive(id, active);
    setMessage(result.ok ? "وضعیت تخفیف تغییر کرد." : result.error);
    setBusy(false); router.refresh();
  }
  const label = mode === "automatic" ? "تخفیف خودکار" : "کوپن";
  return <div dir="rtl" className="space-y-5">
    <div role="tablist" aria-label="نوع تخفیف" className="flex gap-2">
      {(["automatic","coupon"] as const).map((value) => <button key={value} type="button" role="tab" aria-selected={mode === value} onClick={() => changeMode(value)}
        className={`rounded-full px-4 py-2 text-sm font-bold ${mode === value ? "bg-violet text-white" : "border border-line bg-surface"}`}>
        {value === "automatic" ? "تخفیف‌های خودکار" : "کوپن‌ها"}
      </button>)}
    </div>
    <p className="text-sm leading-6 text-ink-soft">{mode === "automatic"
      ? "بدون واردکردن کد، روی دوره‌ها و محصولات انتخاب‌شده اعمال می‌شود."
      : "کاربر کد کوپن را هنگام خرید وارد می‌کند. کوپن با تخفیف خودکار جمع نمی‌شود."}</p>
    <form onSubmit={submit} className="space-y-4 rounded-3xl border border-line bg-surface p-5 shadow-soft">
      <h2 className="font-bold">{form.id ? `ویرایش ${label}` : `ساخت ${label}`}</h2>
      <label className="block text-sm">نام مدیریتی<input required value={form.title} onChange={(e) => set("title", e.target.value)} className="mt-1 h-11 w-full rounded-xl border border-line px-3" /></label>
      {mode === "coupon" && <label className="block text-sm">کد کوپن<input required dir="ltr" value={form.code} onChange={(e) => set("code", e.target.value.toUpperCase())} placeholder="EXAMPLE20" className="mt-1 h-11 w-full rounded-xl border border-line px-3" /></label>}
      <fieldset className="space-y-2"><legend className="text-sm font-bold">نوع تخفیف</legend>
        <div className="flex flex-wrap gap-3">
          <label className="flex items-center gap-2 text-sm"><input type="radio" name="discount-kind" checked={form.percent !== null} onChange={() => { set("percent", 10); set("amount", null); }} />درصدی</label>
          <label className="flex items-center gap-2 text-sm"><input type="radio" name="discount-kind" checked={form.amount !== null} onChange={() => { set("amount", 100000); set("percent", null); }} />مبلغ ثابت</label>
        </div>
      </fieldset>
      {form.percent !== null ? <label className="block text-sm">درصد<input type="number" min="1" max="100" value={form.percent} onChange={(e) => set("percent", Number(e.target.value))} className="mt-1 h-11 w-full rounded-xl border border-line px-3" /></label>
        : <label className="block text-sm">مبلغ تخفیف (ریال)<input type="number" min="10" step="10" value={form.amount ?? ""} onChange={(e) => set("amount", Number(e.target.value))} className="mt-1 h-11 w-full rounded-xl border border-line px-3" />{form.amount !== null && <small className="mt-1 block text-ink-soft">معادل: {tomanGuide(form.amount)}</small>}</label>}
      <fieldset className="space-y-2"><legend className="text-sm font-bold">اعمال روی</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {([["all","همهٔ محصولات و دوره‌ها"],["products","همهٔ محصولات غیر از دوره"],["courses","همهٔ دوره‌های قابل‌نمایش"],["selected","انتخاب چند دوره یا محصول"]] as const).map(([value,text]) =>
            <label key={value} className="flex items-center gap-2 rounded-xl border border-line p-3 text-sm"><input type="radio" name="scope" checked={form.scope === value} onChange={() => set("scope", value as DiscountScope)} />{text}</label>)}
        </div>
      </fieldset>
      {form.scope === "selected" && <div className="grid gap-4 sm:grid-cols-2">
        <TargetList title="دوره‌ها" rows={targets.courses} selected={form.courseIds} onChange={(ids) => set("courseIds", ids)} />
        <TargetList title="محصولات" rows={targets.products} selected={form.productIds} onChange={(ids) => set("productIds", ids)} />
      </div>}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">شروع (اختیاری)<input type="datetime-local" value={localDate(form.startsAt)} onChange={(e) => set("startsAt", e.target.value ? new Date(e.target.value).toISOString() : null)} className="mt-1 h-11 w-full rounded-xl border border-line px-3" /></label>
        <label className="text-sm">پایان (اختیاری)<input type="datetime-local" value={localDate(form.endsAt)} onChange={(e) => set("endsAt", e.target.value ? new Date(e.target.value).toISOString() : null)} className="mt-1 h-11 w-full rounded-xl border border-line px-3" /></label>
      </div>
      {mode === "coupon" && <label className="block text-sm">حداکثر تعداد استفاده (اختیاری)<input type="number" min="1" value={form.maxRedemptions ?? ""} onChange={(e) => set("maxRedemptions", e.target.value ? Number(e.target.value) : null)} className="mt-1 h-11 w-full rounded-xl border border-line px-3" /></label>}
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.active} onChange={(e) => set("active", e.target.checked)} />فعال</label>
      <div className="flex gap-2"><button type="submit" disabled={busy} className="rounded-full bg-violet px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">{busy ? "در حال ذخیره…" : "ذخیره"}</button>
        {form.id && <button type="button" onClick={() => setForm(empty(mode))} className="rounded-full border border-line px-4 py-2 text-sm">لغو ویرایش</button>}</div>
      {message && <p role="status" className="text-sm text-ink-soft">{message}</p>}
    </form>
    <section className="space-y-3"><h2 className="font-bold">{mode === "automatic" ? "تخفیف‌های خودکار" : "کوپن‌های ثبت‌شده"}</h2>
      {rows.length ? rows.map((row) => <div key={row.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4">
        <div><p className="font-semibold">{row.title}</p><p className="text-xs text-ink-soft">{row.discount_mode === "coupon" ? `کد: ${row.code} · ` : ""}{row.discount_percent ? `${row.discount_percent}٪` : formatPrice(row.discount_toman ?? 0, "fa")} · {row.active ? "فعال" : "غیرفعال"} · {row.redemption_count} استفاده</p></div>
        <div className="flex gap-2"><button type="button" onClick={() => edit(row)} className="rounded-full border border-line px-3 py-1 text-xs">ویرایش</button><button type="button" disabled={busy} onClick={() => void toggle(row.id, !row.active)} className="rounded-full border border-line px-3 py-1 text-xs">{row.active ? "غیرفعال‌کردن" : "فعال‌کردن"}</button></div>
      </div>) : <p className="text-sm text-ink-soft">هنوز موردی ثبت نشده است.</p>}
    </section>
  </div>;
}
function TargetList({ title, rows, selected, onChange }: { title: string; rows: DiscountTargets["courses"]; selected: string[]; onChange: (ids: string[]) => void }) {
  return <fieldset className="max-h-56 overflow-y-auto rounded-xl border border-line p-3"><legend className="px-1 text-sm font-bold">{title}</legend>
    {rows.length ? rows.map((row) => <label key={row.id} className="flex items-center gap-2 py-1 text-sm">
      <input type="checkbox" checked={selected.includes(row.id)} onChange={() => onChange(selected.includes(row.id) ? selected.filter((id) => id !== row.id) : [...selected,row.id])} />
      {row.title}{row.preview && !row.available && <span className="text-xs text-ink-soft">(پیش‌نمایش)</span>}
    </label>) : <p className="text-xs text-ink-soft">مورد قابل انتخابی وجود ندارد.</p>}
  </fieldset>;
}
