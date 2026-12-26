"use client";

import Link from "next/link";
import { useMemo, useState, type CSSProperties } from "react";
import { ApprovedAiArt, AiModeSwitch, AiBack } from "@/components/ai-hub/ApprovedAiUi";
import { BulbG, CheckG, CrossG, PURPLE, SpeakerG, speakKorean, DemoNote } from "@/components/ai-practice/kit";
import { useI18n } from "@/lib/i18n/client";
import { formatNumber } from "@/lib/i18n/config";
import { saveModeProgress } from "@/lib/ai-modes/actions";
import { GRAMMAR_LEVELS, type GrammarData, type GrammarLevel, type GrammarPoint } from "@/lib/ai-modes/types";

const COPY = {
  fa: { title: "Grammar", subtitle: "گرامر کره‌ای ساده و کاربردی", bannerTitle: "تمرین گرامر", bannerBody: "الگو را بخوان، مثال‌ها را گوش بده و با آزمون کوتاه امتحانش کن.", all: "همه", levels: { beginner: "مبتدی", elementary: "مقدماتی", intermediate: "متوسط", advanced: "پیشرفته" }, learned: "{n} از {total} یاد گرفته‌ای", examples: "مثال‌ها", quiz: "آزمون کوتاه", check: "بررسی", right: "درست!", wrong: "نادرست. جواب درست مشخص شده.", score: "نتیجه: {score} از {total}", retry: "دوباره", empty: "هنوز نکته‌ی گرامری منتشر نشده. به‌زودی سر بزن.", notReady: "جدول‌های این بخش هنوز ساخته نشده‌اند.", noVoice: "مرورگر صدای کره‌ای ندارد.", back: "بازگشت به هوش مصنوعی", points: "{n} نکته" },
  en: { title: "Grammar", subtitle: "Simple, practical Korean grammar", bannerTitle: "Grammar practice", bannerBody: "Read the pattern, hear the examples, then test yourself with a short quiz.", all: "All", levels: { beginner: "Beginner", elementary: "Elementary", intermediate: "Intermediate", advanced: "Advanced" }, learned: "{n} of {total} learned", examples: "Examples", quiz: "Quick quiz", check: "Check", right: "Correct!", wrong: "Not quite. The right answer is marked.", score: "Score: {score} of {total}", retry: "Try again", empty: "No grammar point published yet. Check back soon.", notReady: "This section's tables aren't set up yet.", noVoice: "This browser has no Korean voice.", back: "Back to AI Hub", points: "{n} points" },
} as const;

export function GrammarView({ data }: { data: GrammarData }) {
  const { locale } = useI18n();
  const c = locale === "en" ? COPY.en : COPY.fa;
  const [level, setLevel] = useState<"all" | GrammarLevel>("all");
  const [open, setOpen] = useState<string | null>(()=>data.points[0]?.id??null);
  const [done, setDone] = useState<Record<string, boolean>>(() => Object.fromEntries(Object.entries(data.done).map(([k, v]) => [k, v.done])));
  const nf = (n: number) => formatNumber(n, locale);
  const levels = useMemo(() => GRAMMAR_LEVELS.filter((l) => data.points.some((p) => p.level === l)), [data.points]);
  const list = data.points.filter((p) => level === "all" || p.level === level);


  const learned = data.points.filter((p) => done[p.id]).length;

  return (
    <main className="mg-page mg-grammar" style={{"--mg-ac":"#6285cb","--mg-tint":"#eff5ff","--mg-soft":"#e2ebfb"} as CSSProperties}>
      <header className="mg-header"><AiBack href="/ai-hub" fa={locale!=="en"} className="mg-iconbtn mg-backbtn"/><div className="mg-headcopy"><h1>{locale==="en"?"Grammar":"گرامر"}</h1><small lang="ko" dir="ltr">문법</small></div></header>
      <section className="mg-hero"><div><span>{c.bannerTitle}</span><p>{locale==="en"?"Read the pattern, review the examples, then try a quick quiz.":"الگو رو بخون، مثال‌ها رو ببین و با یک آزمون کوتاه خودت رو محک بزن."}</p></div><span className="mg-art"><ApprovedAiArt name="mini-grammarArt"/></span></section>
      <Link href="/ai-hub/grammar/chat" className="mg-askgrammar"><span className="mg-askicon"><ApprovedAiArt name="grammarAsk"/></span><div><strong>{locale==="en"?"Ask a grammar question":"یه سؤال گرامری بپرس"}</strong><small>{locale==="en"?"The assistant explains with simple examples.":"دستیار با مثال ساده توضیح می‌ده."}</small></div><span className="mg-chevron"><ApprovedAiArt name="grammarChevron"/></span></Link>
      {data.demo&&<DemoNote locale={locale}/>}
      {(!data.ready||!data.points.length)&&<p className="mg-note">{data.ready?c.empty:c.notReady}</p>}
      <section className="mg-lesson-progress"><div><b>{c.learned.replace("{n}",nf(learned)).replace("{total}",nf(data.points.length))}</b><small>{locale==="en"?"Learning progress":"پیشرفت یادگیری"}</small></div><div className="mg-progress-ring" style={{"--p":data.points.length?Math.round(learned/data.points.length*100):0} as CSSProperties}><span>{data.points.length?Math.round(learned/data.points.length*100):0}%</span></div></section>
      <div className="mg-section-label"><strong>{locale==="en"?"Grammar points":"نکته‌های گرامری"}</strong><small>{c.points.replace("{n}",nf(list.length))}</small></div>
      {levels.length > 1 && (
        <nav className="-mx-4 flex gap-2 overflow-x-auto overscroll-x-contain px-4 pb-1 [scrollbar-width:none]" aria-label="levels">
          {(["all", ...levels] as const).map((l) => (
            <button key={l} type="button" onClick={() => setLevel(l)} className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-bold transition ${level === l ? "text-white shadow-[0_10px_20px_-10px_rgba(106,47,214,0.8)]" : "bg-white text-[#1e1b4b] ring-1 ring-[#efeaf8]"}`} style={level === l ? { background: PURPLE } : undefined}>
              {l === "all" ? c.all : c.levels[l]}
            </button>
          ))}
        </nav>
      )}

      <ul className="flex flex-col gap-3">
        {list.map((g) => (
          <li key={g.id}>
            <Point g={g} c={c} open={open === g.id} onToggle={() => setOpen(open === g.id ? null : g.id)} learned={!!done[g.id]} onLearned={() => {
              setDone((d) => ({ ...d, [g.id]: true }));
              if (data.signedIn && !data.demo) void saveModeProgress("grammar", g.id, true, g.quiz.length);
            }} />
          </li>
        ))}
      </ul>
      <AiModeSwitch mode="grammar" fa={locale!=="en"}/>
    </main>
  );
}

function Point({ g, c, open, onToggle, learned, onLearned }: { g: GrammarPoint; c: (typeof COPY)["fa"] | (typeof COPY)["en"]; open: boolean; onToggle: () => void; learned: boolean; onLearned: () => void }) {
  const { locale } = useI18n();
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const answered = Object.keys(picked).length;
  const score = g.quiz.filter((q, i) => picked[i] === q.answer).length;
  const finished = g.quiz.length > 0 && answered === g.quiz.length;

  return (
    <article className="mg-point">
      <button type="button" onClick={onToggle} aria-expanded={open} className="mg-point-head">
        <span lang="ko" className="mg-pattern" dir="ltr">
          {g.pattern}
        </span>
        <span className="mg-point-copy">
          <strong dir="auto">
            {g.title_fa ?? g.pattern}
          </strong>
          {g.summary_fa && (
            <small dir="auto">
              {g.summary_fa}
            </small>
          )}
        </span>
        {learned && (
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#22c55e] text-white">
            <CheckG size={15} />
          </span>
        )}
      </button>

      {open && (
        <div className="mg-point-content">
          {g.body_fa && (
            <div className="flex flex-col gap-2 text-[14px] leading-7 text-[#3a3858]" dir="auto">
              {g.body_fa.split(/\n{2,}/).map((para, i) => (
                <p key={i} className="whitespace-pre-line">
                  {para}
                </p>
              ))}
            </div>
          )}

          {g.examples.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="mg-inner-title">
                <BulbG size={16} />
                {c.examples}
              </p>
              {g.examples.map((ex, i) => (
                <div key={i} className="mg-example">
                  <button type="button" aria-label="listen" onClick={() => !speakKorean(ex.ko) && setNotice(c.noVoice)} className="mg-example-audio">
                    <SpeakerG size={18} />
                  </button>
                  <div className="min-w-0 flex-1">
                    <p lang="ko" dir="ltr" className="text-[16px] font-bold text-[#1e1b4b]">
                      {ex.ko}
                    </p>
                    {ex.romanization && (
                      <p dir="ltr" className="text-[12px] text-[#6b6a80]">
                        [ {ex.romanization} ]
                      </p>
                    )}
                    {ex.fa && (
                      <p className="mt-0.5 text-[13px] text-[#4b2fa0]" dir="auto">
                        {ex.fa}
                      </p>
                    )}
                  </div>
                </div>
              ))}
              {notice && <p className="text-[12px] text-[#dc2626]">{notice}</p>}
            </div>
          )}

          {g.quiz.length > 0 && (
            <div className="flex flex-col gap-3">
              <p className="mg-inner-title">{c.quiz}</p>
              {g.quiz.map((q, qi) => (
                <div key={qi} className="flex flex-col gap-2">
                  <p className="text-[14.5px] font-bold text-[#1e1b4b]" dir="auto">
                    {qi + 1}. {q.question}
                  </p>
                  <div className="mg-quiz-options">
                    {q.options.map((opt, oi) => {
                      const has = picked[qi] !== undefined;
                      const right = has && oi === q.answer;
                      const wrong = has && picked[qi] === oi && oi !== q.answer;
                      return (
                        <button
                          key={oi}
                          type="button"
                          disabled={has}
                          onClick={() => {
                            const next = { ...picked, [qi]: oi };
                            setPicked(next);
                            if (Object.keys(next).length === g.quiz.length) onLearned();
                          }}
                          className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-[14px] font-semibold ${right ? "bg-[#dcfce7] text-[#15803d] ring-2 ring-[#4ade80]" : wrong ? "bg-[#fee2e2] text-[#dc2626] ring-2 ring-[#f87171]" : "bg-[#f6f3fd] text-[#1e1b4b] ring-1 ring-[#ece6f9]"}`}
                          dir="auto"
                        >
                          {right && <CheckG size={14} />}
                          {wrong && <CrossG size={14} />}
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
              {finished && (
                <div className="flex items-center justify-between gap-3 rounded-[16px] bg-[#f3eefc] px-4 py-3">
                  <p className="text-[14px] font-bold text-[#3b2a78]">{c.score.replace("{score}", formatNumber(score, locale)).replace("{total}", formatNumber(g.quiz.length, locale))}</p>
                  <button type="button" onClick={() => setPicked({})} className="rounded-full bg-white px-4 py-1.5 text-[13px] font-bold text-[#6a2fd6]">
                    {c.retry}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
