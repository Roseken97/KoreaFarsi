"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveAiBudget } from "@/lib/ai-usage/actions";

/** The admin enters the tokens bought from the provider; usage is counted against it from the moment it's reset. */
export function BudgetForm({ fa, tokens, note }: { fa: boolean; tokens: number; note: string }) {
  const L = (a: string, b: string) => (fa ? a : b);
  const router = useRouter();
  const [value, setValue] = useState(tokens ? String(tokens) : "");
  const [text, setText] = useState(note);
  const [reset, setReset] = useState(!tokens);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const digits = value.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[^\d]/g, "");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r = await saveAiBudget({ tokens: Number(digits || 0), note: text, resetCount: reset });
    setMsg(r.ok ? L("ذخیره شد.", "Saved.") : `${L("خطا", "Error")}: ${r.error}`);
    setBusy(false);
    if (r.ok) router.refresh();
  }

  return (
    <form onSubmit={save} className="space-y-3 rounded-card bg-surface p-5 shadow-soft">
      <h2 className="font-semibold text-ink">{L("تنظیم اعتبار توکن", "Set the token budget")}</h2>
      <label className="block text-sm">
        <span className="text-ink-soft">{L("تعداد توکن خریداری‌شده", "Tokens bought")}</span>
        <input
          inputMode="numeric"
          dir="ltr"
          value={digits ? Number(digits).toLocaleString("en-US") : ""}
          onChange={(e) => setValue(e.target.value)}
          placeholder="10,000,000"
          className="mt-1 w-full rounded-field border border-line bg-cream px-3 py-2 text-ink"
        />
      </label>
      <label className="block text-sm">
        <span className="text-ink-soft">{L("یادداشت (اختیاری، مثلاً پلن یا مبلغ)", "Note (optional, e.g. plan or price)")}</span>
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={200} className="mt-1 w-full rounded-field border border-line bg-cream px-3 py-2 text-ink" />
      </label>
      <label className="flex items-center gap-2 text-sm text-ink">
        <input type="checkbox" checked={reset} onChange={(e) => setReset(e.target.checked)} />
        {L("شمارش مصرف از همین الان از صفر شروع شود (برای شارژ جدید)", "Start counting usage from zero now (for a new top-up)")}
      </label>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={busy} className="rounded-full bg-violet px-5 py-2 text-sm font-semibold text-white disabled:opacity-50">
          {busy ? "…" : L("ذخیره", "Save")}
        </button>
        {msg && <span className="text-sm text-ink-soft">{msg}</span>}
      </div>
    </form>
  );
}
