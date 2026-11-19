"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Notice } from "@/components/ui/Notice";
import { saveLessonPracticeSet } from "@/lib/courses/admin-actions";
import { draftLetterExtras } from "@/lib/practice/ai-admin";
import { LETTERS } from "@/lib/practice/hangul";
import { DEFAULT_SET, STAGES, buildStage, itemsOf, sanitizeSet, syllablesOf, type PracticeSet } from "@/lib/practice/staged";

const GROUPS: { label: string; fa: string; chars: string[] }[] = [
  { label: "Simple vowels", fa: "مصوت‌های ساده", chars: ["ㅏ", "ㅓ", "ㅗ", "ㅜ", "ㅡ", "ㅣ"] },
  { label: "Combined vowels", fa: "مصوت‌های ترکیبی", chars: ["ㅑ", "ㅕ", "ㅛ", "ㅠ", "ㅐ", "ㅔ"] },
  { label: "Consonants", fa: "صامت‌ها", chars: ["ㄱ", "ㄴ", "ㄷ", "ㄹ", "ㅁ", "ㅂ", "ㅅ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"] },
  { label: "Double consonants", fa: "صامت‌های مشدد", chars: ["ㄲ", "ㄸ", "ㅃ", "ㅆ", "ㅉ"] },
];
const TYPE_FA: Record<string, string> = { listen: "شنیداری", similar: "حروف مشابه", speak: "گفتاری", write: "نوشتن", combine: "ساخت هجا", match: "اتصال صدا", speed: "سرعت" };
const STAGE_FA = ["مرحله ۱ · آماده‌سازی (همه‌ی حروف، یکی‌یکی)", "مرحله ۲ · ترکیبی", "مرحله ۳ · چالش و ارزیابی"];

/**
 * Smart (generated) practice for a practice card: tap the letters this lesson teaches and the earlier ones to mix
 * in; the app builds a fresh random run of three stages from them every time. "Preview" shows a sample run.
 */
export function PracticeSetEditor({ lessonId, courseId, initial }: { lessonId: string; courseId: string; initial: unknown }) {
  const router = useRouter();
  const start = sanitizeSet(initial);
  const [enabled, setEnabled] = useState(!!start);
  const [set, setSet] = useState<PracticeSet>(start ?? DEFAULT_SET);
  const [seed, setSeed] = useState("admin-preview");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [drafting, setDrafting] = useState(false);

  async function draft() {
    setDrafting(true);
    setStatus(null);
    const r = await draftLetterExtras(set.letters);
    setDrafting(false);
    if (!r.ok) return setStatus({ tone: "error", text: `ساخت با هوش مصنوعی انجام نشد: ${r.error}` });
    setSet((s) => ({ ...s, extras: { ...(s.extras ?? {}), ...r.extras } }));
    setStatus({ tone: "success", text: "پیش‌نویس ساخته شد. بررسی و در صورت نیاز اصلاح کنید، بعد «ذخیره‌ی تغییرات»." });
  }
  const setExtra = (l: string, field: "word" | "fa" | "tip", v: string) =>
    setSet((s) => ({ ...s, extras: { ...(s.extras ?? {}), [l]: { word: "", fa: "", tip: "", ...(s.extras?.[l] ?? {}), [field]: v } } }));

  const toggle = (field: "letters" | "review", ch: string) =>
    setSet((s) => {
      const other = field === "letters" ? "review" : "letters";
      const has = s[field].includes(ch);
      return { ...s, [field]: has ? s[field].filter((x) => x !== ch) : [...s[field], ch], [other]: s[other].filter((x) => x !== ch) };
    });
  const clean = sanitizeSet(set);

  async function save(on: boolean) {
    setSaving(true);
    setStatus(null);
    const r = await saveLessonPracticeSet(lessonId, courseId, on ? set : null);
    setSaving(false);
    if (!r.ok)
      return setStatus({
        tone: "error",
        text:
          r.error === "migration"
            ? "دیتابیس هنوز آماده نیست: مایگریشن 0066_staged_practice باید اجرا شود."
            : r.error === "empty"
              ? "حداقل یک حرف برای این درس انتخاب کنید."
              : r.error === "not-practice"
                ? "فقط کارت‌های نوع «تمرین» تمرین هوشمند دارند."
                : r.error === "forbidden"
                  ? "فقط ادمین."
                  : "ذخیره نشد. دوباره امتحان کنید.",
      });
    setEnabled(on);
    setStatus({ tone: "success", text: on ? "ذخیره شد. زبان‌آموزان حالا تمرین سه‌مرحله‌ای تصادفی می‌بینند." : "تمرین هوشمند خاموش شد؛ تمرین‌های دستی پایین نمایش داده می‌شوند." });
    router.refresh();
  }

  return (
    <div dir="rtl" className="mt-4 rounded-card border border-[#2f6bff]/30 bg-[#eef3ff] p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h4 className="font-display text-base font-semibold">تمرین هوشمند (ساخت خودکار و تصادفی)</h4>
          <p className="mt-1 text-xs leading-5 text-ink-soft">
            حروف این درس را انتخاب کنید (و در صورت تمایل حروف درس‌های قبل برای مرور). هر بار که زبان‌آموز وارد می‌شود، تمرین‌های سه مرحله تازه و تصادفی ساخته می‌شوند و حروفی که او بیشتر اشتباه کرده بیشتر می‌آیند. وقتی روشن باشد، جای تمرین‌های دستی را می‌گیرد.
          </p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${enabled ? "bg-[#2f6bff] text-white" : "bg-white text-ink-soft"}`}>{enabled ? "روشن" : "خاموش"}</span>
      </div>

      {status && (
        <div className="mt-3">
          <Notice tone={status.tone}>{status.text}</Notice>
        </div>
      )}

      {GROUPS.map((g) => (
        <div key={g.label} className="mt-3">
          <p className="text-[12px] font-semibold text-ink-soft">{g.fa}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5" dir="ltr">
            {g.chars.map((ch) => {
              const inLesson = set.letters.includes(ch);
              const inReview = set.review.includes(ch);
              return (
                <button
                  key={ch}
                  type="button"
                  lang="ko"
                  title={`${LETTERS[ch]?.roman} · ${LETTERS[ch]?.fa} — یک بار: این درس، دو بار: مرور، سه بار: هیچ`}
                  onClick={() => (inLesson ? toggle("review", ch) : inReview ? toggle("review", ch) : toggle("letters", ch))}
                  className={`size-11 rounded-xl border-2 text-[20px] font-black transition ${inLesson ? "border-[#2f6bff] bg-[#2f6bff] text-white" : inReview ? "border-[#7c5cf0] bg-[#efe9ff] text-[#5b3fd0]" : "border-line bg-white text-ink"}`}
                >
                  {ch}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <p className="mt-2 text-[11px] text-ink-soft">
        <span className="me-1 inline-block size-2.5 rounded-sm bg-[#2f6bff]" /> حرف این درس · <span className="mx-1 inline-block size-2.5 rounded-sm bg-[#efe9ff] ring-1 ring-[#7c5cf0]" /> مرور (از درس‌های قبل) — هر حرف را بزنید: یک بار «این درس»، دوباره «مرور»، دوباره خالی.
      </p>

      {set.letters.length > 0 && (
        <div className="mt-4 rounded-field bg-white p-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[12px] font-semibold text-ink">کلمه‌ی نمونه و نکته‌ی تلفظ هر حرف (اختیاری)</p>
              <p className="text-[11px] text-ink-soft">در مرحله‌ی ۱، بعد از جواب هر حرف به زبان‌آموز نشان داده می‌شود.</p>
            </div>
            <button type="button" onClick={draft} disabled={drafting} className="shrink-0 rounded-full bg-gradient-to-b from-[#8b5cf6] to-[#6d28d9] px-3.5 py-1.5 text-[12px] font-semibold text-white disabled:opacity-50">
              {drafting ? "در حال ساخت…" : "✨ ساخت با هوش مصنوعی"}
            </button>
          </div>
          <div className="mt-2 space-y-2">
            {set.letters.map((l) => {
              const e = set.extras?.[l];
              return (
                <div key={l} className="grid grid-cols-[2.5rem_minmax(0,1fr)_minmax(0,1fr)] items-start gap-1.5">
                  <span lang="ko" className="grid h-9 place-items-center rounded-lg bg-[#2f6bff] text-[18px] font-black text-white">
                    {l}
                  </span>
                  <input lang="ko" dir="ltr" value={e?.word ?? ""} onChange={(ev) => setExtra(l, "word", ev.target.value)} placeholder="가방" className="w-full min-w-0 rounded-lg border border-line px-2 py-1.5 text-sm" />
                  <input value={e?.fa ?? ""} onChange={(ev) => setExtra(l, "fa", ev.target.value)} placeholder="معنی (کیف)" className="w-full min-w-0 rounded-lg border border-line px-2 py-1.5 text-sm" />
                  <span />
                  <textarea value={e?.tip ?? ""} onChange={(ev) => setExtra(l, "tip", ev.target.value)} rows={2} placeholder="نکته‌ی تلفظ برای فارسی‌زبان‌ها" className="col-span-2 w-full min-w-0 rounded-lg border border-line px-2 py-1.5 text-[13px]" />
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STAGES.map((st, i) => (
          <label key={st} className="text-[12px] text-ink-soft">
            تعداد سؤال مرحله‌ی {["۱", "۲", "۳"][i]}
            <input
              type="number"
              min={3}
              max={20}
              value={set.counts[i]}
              onChange={(e) => setSet((s) => ({ ...s, counts: s.counts.map((c, j) => (j === i ? Number(e.target.value) : c)) as PracticeSet["counts"] }))}
              className="mt-1 w-full rounded-field border border-line bg-white px-2 py-1.5 text-ink"
            />
          </label>
        ))}
        <label className="text-[12px] text-ink-soft">
          نمره‌ی قبولی (٪)
          <input type="number" min={0} max={100} value={set.pass} onChange={(e) => setSet((s) => ({ ...s, pass: Number(e.target.value) }))} className="mt-1 w-full rounded-field border border-line bg-white px-2 py-1.5 text-ink" />
        </label>
      </div>

      {clean && (
        <div className="mt-4 rounded-field bg-white p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[12px] font-semibold text-ink">
              پیش‌نمایش یک اجرا · هجاها: <span lang="ko">{syllablesOf(clean).join(" ")}</span>
            </p>
            <button type="button" onClick={() => setSeed(String(Math.random()))} className="rounded-full border border-line px-3 py-1 text-[12px] font-semibold text-ink-soft hover:text-ink">
              ساخت دوباره
            </button>
          </div>
          {STAGES.map((st) => (
            <div key={st} className="mt-2">
              <p className="text-[11px] font-bold text-[#2f6bff]">{STAGE_FA[st - 1]}</p>
              <ol className="mt-1 flex flex-wrap gap-1">
                {buildStage(clean, st, seed).map((d, i) => (
                  <li key={i} className="rounded-full bg-[#f3f6ff] px-2 py-0.5 text-[11px] text-ink">
                    {TYPE_FA[d.type]}
                    {d.type === "write" ? (d.copy ? " (از روی حرف)" : " (از روی صدا)") : ""}: <span lang="ko">{itemsOf(d).join(" ")}</span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" disabled={saving || !clean} onClick={() => save(true)} className="rounded-full bg-[#2f6bff] px-5 py-2 text-sm font-semibold text-white disabled:opacity-50">
          {saving ? "…" : enabled ? "ذخیره‌ی تغییرات" : "روشن کردن تمرین هوشمند"}
        </button>
        {enabled && (
          <button type="button" disabled={saving} onClick={() => save(false)} className="rounded-full border border-line px-5 py-2 text-sm font-semibold text-ink-soft">
            خاموش کردن
          </button>
        )}
      </div>
    </div>
  );
}
