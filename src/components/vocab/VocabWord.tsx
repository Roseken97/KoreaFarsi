"use client";

import Link from "next/link";
import { useState } from "react";
import { setVocabStar } from "@/lib/vocab/actions";
import type { ReviewWord } from "@/lib/vocab/types";
import { fa, GLASS, GRAD, I, INK, RoundBtn, Say, SOFT, TILE, VocabScreen, WordPicture } from "./ui";

type Tab = "meaning" | "collocations" | "examples";
const ICONS = [I.book, I.link, I.layers, I.target, I.quote];

/** One word: meaning & usage, collocations, example sentences (reference screens "کالوکیشن‌ها" / "جملات نمونه"). */
export function VocabWord({ w, initialTab }: { w: ReviewWord; initialTab?: string | null }) {
  const c = w.content;
  const [tab, setTab] = useState<Tab>(initialTab === "collocations" || initialTab === "examples" ? initialTab : "meaning");
  const [starred, setStarred] = useState(w.starred);
  return (
    <VocabScreen>
      <header className="flex items-center gap-3">
        <RoundBtn href="/vocab/words" label="بازگشت"><I.back size={20} /></RoundBtn>
        <div className="flex-1 text-center">
          <h1 className="font-display text-[22px] font-extrabold text-white">{tab === "meaning" ? "معنی و کاربرد" : tab === "collocations" ? "کالوکیشن‌ها" : "جملات نمونه"}</h1>
          <p className="text-[13px] text-white/75" dir="ltr">{tab === "meaning" ? "Meaning & Usage" : tab === "collocations" ? "Collocations" : "Example Sentences"}</p>
        </div>
        <RoundBtn
          label="ذخیره"
          onClick={() => {
            setStarred(!starred);
            void setVocabStar(w.id, !starred);
          }}
        >
          <span className={starred ? "text-[#6d28d9]" : ""}><I.bookmark size={20} filled={starred} /></span>
        </RoundBtn>
      </header>

      {/* word hero: word, sound, pronunciation, meaning beside the picture */}
      <section className={`grid grid-cols-[1fr_1.15fr] items-stretch overflow-hidden ${GLASS} bg-[linear-gradient(120deg,#ffffff,#f1ecff)]`}>
        <div className="flex flex-col justify-center gap-1 p-4">
          <div className="flex items-center gap-2" dir="ltr">
            <span lang="ko" className={`font-display text-[34px] font-black ${INK}`}>{w.ko}</span>
            <Say text={w.ko} size={34} />
          </div>
          {c.pronunciation && <span className={`text-[14px] ${SOFT}`} dir="ltr">{c.pronunciation}</span>}
          <span className={`text-[15px] font-semibold ${INK}`}>{c.fa}</span>
        </div>
        <WordPicture src={c.image_url} className="m-2 min-h-32 rounded-[22px]" />
      </section>

      <nav className="grid grid-cols-3 gap-2">
        {([
          ["meaning", "معنی و کاربرد", I.book],
          ["collocations", "کالوکیشن‌ها", I.link],
          ["examples", "جملات نمونه", I.quote],
        ] as const).map(([k, label, Icon]) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={`flex flex-col items-center gap-1.5 rounded-[20px] px-2 py-3 text-[13px] font-semibold transition ${tab === k ? `${GRAD} text-white shadow-[0_12px_24px_-12px_rgba(109,40,217,0.9)]` : `bg-white/85 ring-1 ring-[#ece8fb] ${INK}`}`}>
            <Icon size={22} />
            {label}
          </button>
        ))}
      </nav>

      {tab === "meaning" && (
        <section className={`flex flex-col gap-3 p-5 ${GLASS}`}>
          <Row label="معنی" value={c.fa} />
          {c.pos && <Row label="نوع کلمه" value={c.pos} />}
          {c.level && <Row label="سطح" value={c.level} />}
          {c.romanization && <Row label="آوانویسی" value={c.romanization} ltr />}
          {c.forms.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className={`text-[13px] font-bold ${SOFT}`}>شکل‌های پرکاربرد</p>
              <div className="flex flex-wrap gap-2">
                {c.forms.map((f, i) => <span key={i} className="rounded-full bg-[#f3f0ff] px-3 py-1.5 text-[14px]"><span className={SOFT}>{f.label}: </span><b lang="ko">{f.ko}</b></span>)}
              </div>
            </div>
          )}
          {c.notes_fa && <p className="rounded-[18px] bg-[#f3f0ff] p-3 text-[14px] leading-7"><span className="text-[#f59e0b]">💡 </span>{c.notes_fa}</p>}
          {c.mistake_fa && <p className="rounded-[18px] bg-[#fff1f2] p-3 text-[14px] leading-7">⚠️ {c.mistake_fa}</p>}
        </section>
      )}

      {tab === "collocations" && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between px-1">
            <h2 className={`text-[17px] font-extrabold ${INK}`}>کالوکیشن‌های رایج با <span lang="ko">{w.ko}</span></h2>
            <span className="rounded-full bg-white/85 px-3 py-1 text-[12px] ring-1 ring-[#ece8fb]">{fa(c.collocations.length)} مورد</span>
          </div>
          {c.collocations.length === 0 && <p className={`p-5 text-center text-[14px] ${SOFT} ${GLASS}`}>برای این لغت هنوز ترکیبی ثبت نشده.</p>}
          {c.collocations.map((x, i) => {
            const Icon = ICONS[i % ICONS.length];
            return (
              <div key={i} className={`flex items-center gap-3 p-3 ${TILE}`}>
                <Say text={x.ko} size={38} />
                <div className="min-w-0 flex-1">
                  <p lang="ko" className={`text-[18px] font-bold ${INK}`} dir="ltr" style={{ textAlign: "right" }}>{x.ko}</p>
                  <p className={`text-[13px] ${SOFT}`}>{x.fa}</p>
                  {x.example_ko && <p className={`mt-1 text-[13px] ${SOFT}`} lang="ko">{x.example_ko}</p>}
                </div>
                <span className="grid size-12 shrink-0 place-items-center rounded-[16px] bg-[#ede9fe] text-[#7c3aed]"><Icon size={24} /></span>
              </div>
            );
          })}
        </section>
      )}

      {tab === "examples" && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between px-1">
            <h2 className={`text-[17px] font-extrabold ${INK}`}>جملات کاربردی با <span lang="ko">{w.ko}</span></h2>
            <span className="rounded-full bg-white/85 px-3 py-1 text-[12px] ring-1 ring-[#ece8fb]">{fa(c.examples.length)} جمله</span>
          </div>
          {c.examples.length === 0 && <p className={`p-5 text-center text-[14px] ${SOFT} ${GLASS}`}>برای این لغت هنوز جمله‌ای ثبت نشده.</p>}
          {c.examples.map((e, i) => (
            <div key={i} className={`flex items-center gap-3 p-3 ${TILE}`}>
              <Say text={e.ko} size={38} />
              <div className="min-w-0 flex-1">
                <p lang="ko" className={`text-[17px] font-bold ${INK}`}>{e.ko}</p>
                <p className={`text-[13px] ${SOFT}`}>{e.fa}</p>
              </div>
              <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-[#ede9fe] text-[13px] font-bold text-[#7c3aed]">{fa(i + 1)}</span>
            </div>
          ))}
          {c.examples.length > 0 && (
            <Link href={`/vocab/review?mode=word&id=${w.id}`} className={`mt-2 flex h-14 items-center justify-between rounded-full bg-[linear-gradient(135deg,#4c3a8f,#2e2366)] px-3 text-[16px] font-bold text-white`}>
              <span className="grid size-10 place-items-center rounded-full bg-white/15"><I.play size={18} /></span>
              تمرین جملات
              <I.next size={20} />
            </Link>
          )}
        </section>
      )}
    </VocabScreen>
  );
}

function Row({ label, value, ltr }: { label: string; value: string; ltr?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[#f0edfa] pb-2 last:border-0">
      <span className={`text-[13px] ${SOFT}`}>{label}</span>
      <span className={`text-[15px] font-semibold ${INK}`} dir={ltr ? "ltr" : undefined}>{value}</span>
    </div>
  );
}
