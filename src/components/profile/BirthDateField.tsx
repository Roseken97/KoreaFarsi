"use client";

import { useId, useState } from "react";
import { JALALI_MONTHS, gregorianToJalali, isoDate, jalaliMonthLength, jalaliToGregorian } from "@/lib/profile/contact";

const EN_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const faNum = (n: number) => String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

type Tone = "pill" | "site" | "plain" | "approved";
const SELECT: Record<Tone, string> = {
  approved: "",
  pill: "h-14 rounded-full border border-transparent bg-surface px-3 text-[15px] text-ink shadow-[0_8px_24px_-12px_rgb(41_38_61/0.18)] outline-none focus:border-violet/40 focus:ring-4 focus:ring-violet/10",
  site: "h-12 rounded-2xl border border-white/15 bg-white/[0.06] px-3 text-[15px] text-white outline-none focus:border-[#6FF3EE]/60 [&>option]:text-[#1C1336]",
  plain: "h-13 rounded-field border border-line bg-surface px-3 text-[15px] text-ink outline-none focus:border-violet/50 focus:ring-4 focus:ring-violet/12",
};

/**
 * Birth date as three pickers: day, month, year — the Persian (Jalali) calendar in Persian, Gregorian in English.
 * `value` and `onChange` use an ISO date ("1997-08-03"), or "" while incomplete.
 */
export function BirthDateField({ value, onChange, fa, label, error, tone = "plain", optionalLabel }: { value: string; onChange: (iso: string) => void; fa: boolean; label: string; error?: string; tone?: Tone; optionalLabel?: string }) {
  const id = useId();
  const initial = (() => {
    const m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return { y: 0, mo: 0, d: 0 };
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
    if (!fa) return { y, mo, d };
    const j = gregorianToJalali(y, mo, d);
    return { y: j.jy, mo: j.jm, d: j.jd };
  })();
  const [parts, setParts] = useState(initial);

  const now = new Date();
  const thisYear = fa ? gregorianToJalali(now.getFullYear(), now.getMonth() + 1, now.getDate()).jy : now.getFullYear();
  const years = Array.from({ length: 96 }, (_, i) => thisYear - 5 - i);
  const days = parts.y && parts.mo ? (fa ? jalaliMonthLength(parts.y, parts.mo) : new Date(parts.y, parts.mo, 0).getDate()) : 31;

  function set(next: Partial<typeof parts>) {
    const p = { ...parts, ...next };
    const max = p.y && p.mo ? (fa ? jalaliMonthLength(p.y, p.mo) : new Date(p.y, p.mo, 0).getDate()) : 31;
    if (p.d > max) p.d = max;
    setParts(p);
    if (!p.y || !p.mo || !p.d) return onChange("");
    if (!fa) return onChange(isoDate(p.y, p.mo, p.d));
    const g = jalaliToGregorian(p.y, p.mo, p.d);
    onChange(isoDate(g.gy, g.gm, g.gd));
  }

  const cls = `${SELECT[tone]} min-w-0 ${error ? "!border-danger" : ""}`;
  const n = (x: number) => (fa ? faNum(x) : String(x));
  return (
    <fieldset className={tone === "approved" ? "birth" : "flex flex-col gap-1.5"} aria-describedby={error ? `${id}-e` : undefined}>
      <legend className={tone === "approved" ? undefined : `mb-1.5 text-sm font-medium ${tone === "site" ? "text-[#C9BEE3]" : "text-ink"}`}>
        {label}
        {optionalLabel && <span className={tone === "approved" ? "optional" : `ms-1 text-xs font-normal ${tone === "site" ? "text-[#A99FC4]" : "text-ink-faint"}`}>({optionalLabel})</span>}
      </legend>
      <div dir={tone === "approved" ? (fa ? "rtl" : "ltr") : undefined} className={tone === "approved" ? "selectrow" : "grid grid-cols-[1fr_1.4fr_1.2fr] gap-2"}>
        <select aria-label={fa ? "روز" : "Day"} value={parts.d || ""} onChange={(e) => set({ d: Number(e.target.value) })} className={cls}>
          <option value="">{fa ? "روز" : "Day"}</option>
          {Array.from({ length: days }, (_, i) => i + 1).map((d) => (
            <option key={d} value={d}>
              {n(d)}
            </option>
          ))}
        </select>
        <select aria-label={fa ? "ماه" : "Month"} value={parts.mo || ""} onChange={(e) => set({ mo: Number(e.target.value) })} className={cls}>
          <option value="">{fa ? "ماه" : "Month"}</option>
          {(fa ? JALALI_MONTHS : EN_MONTHS).map((name, i) => (
            <option key={name} value={i + 1}>
              {name}
            </option>
          ))}
        </select>
        <select aria-label={fa ? "سال" : "Year"} value={parts.y || ""} onChange={(e) => set({ y: Number(e.target.value) })} className={cls}>
          <option value="">{fa ? "سال" : "Year"}</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {n(y)}
            </option>
          ))}
        </select>
      </div>
      {error && (
        <p id={`${id}-e`} className="text-xs text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}
