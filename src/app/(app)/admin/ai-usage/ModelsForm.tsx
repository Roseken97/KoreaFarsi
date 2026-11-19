"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveAiModel, testAiModel } from "@/lib/ai-usage/actions";

type Mode = "ask" | "talk" | "coach" | "vocab" | "practice";

/** Models offered in the picker; "other" lets the admin type any id the provider serves. */
const PRESETS: { id: string; label: string }[] = [
  { id: "claude-opus-5-5", label: "Claude Opus 5.5" },
  { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5" },
  { id: "claude-fable-5-2", label: "Claude Fable 5.2" },
  { id: "claude-haiku-5-5", label: "Claude Haiku 5.5" },
];

const LABEL: Record<Mode, [string, string, string, string]> = {
  ask: ["چت هوشمند", "Smart chat", "پاسخ به سؤال‌ها؛ کیفیت پاسخ مهم است.", "Answers questions; quality matters."],
  talk: ["مکالمه", "Conversation", "نوبت‌های کوتاه و زیاد؛ سرعت و هزینه مهم است.", "Many short turns; speed and cost matter."],
  coach: ["تصحیح صدا و سؤال جمله", "Voice coach", "پاسخ کوتاه و دقیق.", "Short, precise answers."],
  practice: ["تمرین‌ها (توضیح اشتباه و گزارش)", "Practice (mistake help & reports)", "پاسخ‌های کوتاه فارسی؛ Sonnet یا Haiku کافی است.", "Short answers; Sonnet or Haiku is enough."],
  vocab: ["ساخت واژگان (ادمین)", "Vocabulary drafts (admin)", "متن‌های طولانی و دقیق؛ قوی‌ترین مدل بهتر است.", "Long, careful output; the strongest model is best."],
};

export function ModelsForm({ fa, models }: { fa: boolean; models: Record<Mode, { chosen: string | null; fallback: string }> }) {
  const L = (a: string, b: string) => (fa ? a : b);
  return (
    <section className="space-y-3 rounded-card bg-surface p-5 shadow-soft">
      <div>
        <h2 className="font-semibold text-ink">{L("مدل هوش مصنوعی هر بخش", "AI model per section")}</h2>
        <p className="mt-1 text-[12px] leading-6 text-ink-soft">
          {L(
            "پلن فعلی سرویس‌دهنده (token.club) مدل‌های Opus و Sonnet را ارائه می‌کند. قبل از ذخیره، با «تست» مطمئن شوید مدل جواب می‌دهد. تغییر حداکثر ۳۰ ثانیه بعد اعمال می‌شود.",
            "The current provider plan (token.club) serves Opus and Sonnet. Use “Test” before saving a model. Changes apply within 30 seconds.",
          )}
        </p>
      </div>
      <ul className="divide-y divide-line/70">
        {(Object.keys(LABEL) as Mode[]).map((mode) => (
          <ModelRow key={mode} fa={fa} mode={mode} label={LABEL[mode]} chosen={models[mode].chosen} fallback={models[mode].fallback} />
        ))}
      </ul>
    </section>
  );
}

function ModelRow({ fa, mode, label, chosen, fallback }: { fa: boolean; mode: Mode; label: [string, string, string, string]; chosen: string | null; fallback: string }) {
  const L = (a: string, b: string) => (fa ? a : b);
  const router = useRouter();
  const current = chosen ?? fallback;
  const [value, setValue] = useState(current);
  const [custom, setCustom] = useState(!PRESETS.some((p) => p.id === current));
  const [busy, setBusy] = useState<"save" | "test" | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function save() {
    setBusy("save");
    const r = await saveAiModel(mode, value === fallback ? "" : value);
    setMsg(r.ok ? { ok: true, text: L("ذخیره شد", "Saved") } : { ok: false, text: r.error ?? "error" });
    setBusy(null);
    if (r.ok) router.refresh();
  }
  async function test() {
    setBusy("test");
    const r = await testAiModel(value);
    const sec = ((r.ms ?? 0) / 1000).toFixed(1);
    const other = r.served && r.served !== value;
    setMsg(
      r.ok
        ? other
          ? { ok: false, text: L(`جواب داد، ولی با مدل دیگری: ${r.served} (${sec} ثانیه)`, `Answered, but by another model: ${r.served} (${sec} s)`) }
          : { ok: true, text: L(`کار می‌کند — مدل پاسخ‌دهنده: ${r.served ?? value} (${sec} ثانیه)`, `Works — answered by ${r.served ?? value} (${sec} s)`) }
        : { ok: false, text: r.error ?? "error" },
    );
    setBusy(null);
  }

  return (
    <li className="space-y-2 py-3">
      <div>
        <p className="font-semibold text-ink">{fa ? label[0] : label[1]}</p>
        <p className="text-[12px] text-ink-soft">{fa ? label[2] : label[3]}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <select
          dir="ltr"
          value={custom ? "__other" : value}
          onChange={(e) => {
            setMsg(null);
            if (e.target.value === "__other") return setCustom(true);
            setCustom(false);
            setValue(e.target.value);
          }}
          className="rounded-field border border-line bg-cream px-3 py-1.5 text-sm text-ink"
        >
          {PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
              {p.id === fallback ? ` (${L("پیش‌فرض", "default")})` : ""}
            </option>
          ))}
          <option value="__other">{L("مدل دیگر…", "Other…")}</option>
        </select>
        {custom && (
          <input dir="ltr" value={value} onChange={(e) => setValue(e.target.value)} placeholder="model-id" className="w-44 rounded-field border border-line bg-cream px-3 py-1.5 text-sm text-ink" />
        )}
        <button type="button" onClick={test} disabled={!!busy || !value.trim()} className="rounded-full border border-line px-4 py-1.5 text-sm font-semibold text-ink disabled:opacity-50">
          {busy === "test" ? "…" : L("تست", "Test")}
        </button>
        <button type="button" onClick={save} disabled={!!busy || !value.trim() || value === current} className="rounded-full bg-violet px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-40">
          {busy === "save" ? "…" : L("ذخیره", "Save")}
        </button>
      </div>
      <p className="text-[12px] text-ink-faint" dir="ltr">
        {L("فعلی", "Now")}: {current}
        {!chosen && ` (${L("پیش‌فرض", "default")})`}
      </p>
      {msg && <p className={`text-[12px] ${msg.ok ? "text-teal-deep" : "text-danger"}`}>{msg.text}</p>}
    </li>
  );
}
