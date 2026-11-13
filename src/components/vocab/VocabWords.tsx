"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { WordListItem } from "@/lib/vocab/types";
import { fa, GLASS, I, INK, RoundBtn, Say, SOFT, TILE, VocabScreen } from "./ui";

const FILTERS = [
  { k: "all", label: "همه" },
  { k: "new", label: "جدید" },
  { k: "scheduled", label: "در برنامه" },
  { k: "mastered", label: "تسلط" },
  { k: "saved", label: "ذخیره‌شده" },
] as const;
type F = (typeof FILTERS)[number]["k"];

/** Every word the learner has, grouped by course › lesson, with search and filters (reference "همه لغات"). */
export function VocabWords({ words, signedIn, initial }: { words: WordListItem[]; signedIn: boolean; initial: string | null }) {
  const [q, setQ] = useState("");
  const [f, setF] = useState<F>((FILTERS.find((x) => x.k === initial)?.k ?? "all") as F);
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return words.filter(
      (w) =>
        (f === "all" || (f === "new" && w.isNew) || (f === "scheduled" && !w.isNew && w.box < 3) || (f === "mastered" && w.box >= 3) || (f === "saved" && w.starred)) &&
        (!s || w.ko.includes(s) || w.fa.toLowerCase().includes(s)),
    );
  }, [words, q, f]);
  const groups = useMemo(() => {
    const m = new Map<string, WordListItem[]>();
    for (const w of shown) m.set(`${w.course} › ${w.lesson}`, [...(m.get(`${w.course} › ${w.lesson}`) ?? []), w]);
    return [...m];
  }, [shown]);

  return (
    <VocabScreen>
      <header className="flex items-center gap-3">
        <RoundBtn href="/vocab" label="بازگشت"><I.back size={20} /></RoundBtn>
        <div className="flex-1 text-center">
          <h1 className="font-display text-[22px] font-extrabold text-white">همه لغات</h1>
          <p className="text-[13px] text-white/75">{fa(words.length)} لغت</p>
        </div>
        <span className="size-11" />
      </header>
      {!signedIn ? (
        <p className={`p-6 text-center text-[14px] ${SOFT} ${GLASS}`}>برای دیدن لغت‌ها وارد حساب شو.</p>
      ) : (
        <>
          <label className={`flex items-center gap-2 px-4 ${TILE}`}>
            <span className={SOFT}><I.search size={20} /></span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="جستجوی لغت یا معنی…" dir="auto" className="h-12 flex-1 bg-transparent text-[15px] outline-none" />
          </label>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
            {FILTERS.map((x) => (
              <button key={x.k} type="button" onClick={() => setF(x.k)} className={`shrink-0 rounded-full px-4 py-2 text-[14px] font-semibold ${f === x.k ? "bg-[linear-gradient(135deg,#8b5cf6,#6d28d9)] text-white" : `bg-white/85 ring-1 ring-[#ece8fb] ${INK}`}`}>
                {x.label}
              </button>
            ))}
          </div>
          {groups.length === 0 && <p className={`p-6 text-center text-[14px] ${SOFT} ${GLASS}`}>لغتی پیدا نشد.</p>}
          {groups.map(([g, list]) => (
            <section key={g} className="flex flex-col gap-2">
              <h2 className="px-1 text-[13px] font-bold text-white/85" dir="auto">{g}</h2>
              <ul className="flex flex-col gap-2">
                {list.map((w) => (
                  <li key={w.id} className={`flex items-center gap-3 p-3 ${TILE}`}>
                    <Say text={w.ko} size={38} />
                    <Link href={`/vocab/word/${w.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="min-w-0 flex-1">
                        <span lang="ko" className={`block text-[19px] font-bold ${INK}`}>{w.ko}</span>
                        <span className={`block truncate text-[13px] ${SOFT}`}>{w.fa}</span>
                      </span>
                      {w.starred && <span className="text-[#f59e0b]"><I.star size={18} filled /></span>}
                      <Level box={w.box} isNew={w.isNew} />
                      <span className={SOFT}><I.next size={18} /></span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </VocabScreen>
  );
}

function Level({ box, isNew }: { box: number; isNew: boolean }) {
  if (isNew) return <span className="rounded-full bg-[#fef3c7] px-2.5 py-1 text-[11px] font-bold text-[#92400e]">جدید</span>;
  const dots = Math.min(5, box);
  return (
    <span className="flex gap-0.5" aria-label={`سطح ${box}`}>
      {[1, 2, 3, 4, 5].map((i) => <span key={i} className={`size-1.5 rounded-full ${i <= dots ? "bg-[#8b5cf6]" : "bg-[#e4dff7]"}`} />)}
    </span>
  );
}
