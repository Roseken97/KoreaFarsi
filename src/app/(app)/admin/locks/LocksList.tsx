"use client";

import Link from "next/link";
import { useState } from "react";
import { setSectionLock } from "@/lib/locks/actions";
import type { LockKey } from "@/lib/locks/sections";

type Row = { key: LockKey; fa: string; en: string; path: string; parent?: LockKey; locked: boolean; message: string };

/** One row per section: a lock switch and the message learners see while it's locked. */
export function LocksList({ fa, rows: initial }: { fa: boolean; rows: Row[] }) {
  const [rows, setRows] = useState(initial);
  const [busy, setBusy] = useState<LockKey | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save(key: LockKey, locked: boolean, message: string) {
    setBusy(key);
    setError(null);
    const r = await setSectionLock(key, locked, message);
    if (r.ok) setRows((rs) => rs.map((x) => (x.key === key ? { ...x, locked, message } : x)));
    else setError(r.error ?? "error");
    setBusy(null);
  }

  return (
    <div className="space-y-3">
      {error && <p className="rounded-field bg-danger-soft px-4 py-2 text-sm text-danger">{error}</p>}
      <ul className="divide-y divide-line/70 overflow-hidden rounded-card bg-surface shadow-soft">
        {rows.map((r) => {
          const parent = r.parent ? rows.find((x) => x.key === r.parent) : undefined;
          const inherited = !!parent?.locked && !r.locked;
          return (
            <li key={r.key} className={`space-y-2 px-4 py-3 ${r.parent ? "ps-8" : ""}`}>
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink">{fa ? r.fa : r.en}</p>
                  <p className="text-[12px] text-ink-faint" dir="ltr">
                    {r.path}
                  </p>
                </div>
                {/* Admins get past the lock, so this opens the section as it is, to check and edit it while learners can't. */}
                <Link href={r.path as "/home"} target="_blank" className="rounded-full border border-line px-3 py-1 text-[12px] font-semibold text-ink-soft hover:text-ink">
                  {fa ? "پیش‌نمایش" : "Preview"}
                </Link>
                <span className={`text-[12px] font-semibold ${r.locked ? "text-danger" : inherited ? "text-orange-600" : "text-teal-deep"}`}>
                  {r.locked ? (fa ? "قفل" : "Locked") : inherited ? (fa ? `قفل (با ${parent!.key === "ai-hub" ? "AI Hub" : "HaruKorea"})` : `Locked via ${parent!.key === "ai-hub" ? "AI Hub" : "HaruKorea"}`) : fa ? "باز" : "Open"}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={r.locked}
                  aria-label={fa ? `قفل ${r.fa}` : `Lock ${r.en}`}
                  disabled={busy === r.key}
                  onClick={() => save(r.key, !r.locked, r.message)}
                  className={`relative h-7 w-12 shrink-0 rounded-full transition disabled:opacity-50 ${r.locked ? "bg-danger" : "bg-line"}`}
                >
                  <span className={`absolute top-1 size-5 rounded-full bg-white shadow transition-all ${r.locked ? "start-6" : "start-1"}`} />
                </button>
              </div>
              {r.locked && (
                <MessageField
                  fa={fa}
                  value={r.message}
                  busy={busy === r.key}
                  onSave={(m) => save(r.key, true, m)}
                />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function MessageField({ fa, value, busy, onSave }: { fa: boolean; value: string; busy: boolean; onSave: (m: string) => void }) {
  const [text, setText] = useState(value);
  return (
    <div className="flex gap-2">
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={300}
        placeholder={fa ? "پیام برای کاربران (اختیاری)" : "Message for learners (optional)"}
        className="min-w-0 flex-1 rounded-field border border-line bg-cream px-3 py-1.5 text-sm text-ink"
      />
      <button type="button" disabled={busy || text === value} onClick={() => onSave(text)} className="rounded-full bg-violet px-4 text-sm font-semibold text-white disabled:opacity-40">
        {fa ? "ذخیره" : "Save"}
      </button>
    </div>
  );
}
