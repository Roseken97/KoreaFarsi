"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BookG, BulbG, CARD, CheckG, CrossG, Empty, PracticeBanner, PracticeHeader, ProgressCard, PURPLE, SpeakerG, speakKorean, DemoNote } from "@/components/ai-practice/kit";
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
  const [open, setOpen] = useState<string | null>(null);
  const [done, setDone] = useState<Record<string, boolean>>(() => Object.fromEntries(Object.entries(data.done).map(([k, v]) => [k, v.done])));
  const nf = (n: number) => formatNumber(n, locale);
  const levels = useMemo(() => GRAMMAR_LEVELS.filter((l) => data.points.some((p) => p.level === l)), [data.points]);
  const list = data.points.filter((p) => level === "all" || p.level === level);

  if (!data.ready) return <Empty text={c.notReady} />;
  if (data.points.length === 0) return <Empty text={c.empty} />;
  const learned = data.points.filter((p) => done[p.id]).length;

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 pb-10">
      <PracticeHeader title={c.title} subtitle={c.subtitle} Icon={BookG} back="/ai-hub" backLabel={c.back} />
      <Link
        href="/ai-hub/grammar/chat"
        className="rounded-2xl bg-white px-4 py-3 text-center text-sm font-bold text-violet-800 ring-1 ring-violet-200"
      >
        {locale === "en" ? "Ask a grammar question" : "یه سؤال گرامری بپرس"}
      </Link>
      {data.demo && <DemoNote locale={locale} />}
      <PracticeBanner title={c.bannerTitle} body={c.bannerBody} image={data.points[0]?.banner_url ?? null} Icon={BookG} />
      <ProgressCard left={nf(data.points.length)} right={c.learned.replace("{n}", nf(learned)).replace("{total}", nf(data.points.length))} fraction={learned / data.points.length} />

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
    </div>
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
    <article className={`overflow-hidden ${CARD} rounded-[24px]`}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-3 px-4 py-4 text-start">
        <span lang="ko" className="grid h-14 min-w-14 shrink-0 place-items-center rounded-[18px] bg-[linear-gradient(135deg,#f1e9ff,#e5d8ff)] px-3 font-display text-[20px] font-extrabold text-[#4b2fa0]">
          {g.pattern}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-[16px] font-extrabold text-[#1e1b4b]" dir="auto">
            {g.title_fa ?? g.pattern}
          </span>
          {g.summary_fa && (
            <span className="mt-0.5 line-clamp-2 block text-[12.5px] leading-5 text-[#6b6a80]" dir="auto">
              {g.summary_fa}
            </span>
          )}
        </span>
        {learned && (
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#22c55e] text-white">
            <CheckG size={15} />
          </span>
        )}
      </button>

      {open && (
        <div className="flex flex-col gap-4 border-t border-[#efeaf8] px-4 py-4">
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
              <p className="flex items-center gap-1.5 text-[13px] font-bold text-[#8b4dff]">
                <BulbG size={16} />
                {c.examples}
              </p>
              {g.examples.map((ex, i) => (
                <div key={i} className="flex items-center gap-3 rounded-[16px] bg-[#f6f1ff] px-3 py-3">
                  <button type="button" aria-label="listen" onClick={() => !speakKorean(ex.ko) && setNotice(c.noVoice)} className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-[#6a2fd6] shadow-sm">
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
              <p className="text-[13px] font-bold text-[#8b4dff]">{c.quiz}</p>
              {g.quiz.map((q, qi) => (
                <div key={qi} className="flex flex-col gap-2">
                  <p className="text-[14.5px] font-bold text-[#1e1b4b]" dir="auto">
                    {qi + 1}. {q.question}
                  </p>
                  <div className="flex flex-wrap gap-2">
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
