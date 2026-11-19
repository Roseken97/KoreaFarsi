"use client";

import Link from "next/link";
import { LockIcon } from "@/components/icons";
import { formatNumber } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { BackArrow, PracticeScreen, roundButton } from "../ui";
import { STAGE_ART, STAGE_INFO, StagedTheme } from "./theme";

/**
 * A practice card's start screen, per the design: the 연습 title art, the three stages as a path (warm-up → mixed →
 * challenge), each with its best score, and a start button that opens the first stage still to pass. A stage opens
 * once the one before it reached the pass mark.
 */
export function StagedHub({ base, backHref, best, pass, signedIn, letters, manualHref = null, manualCount = 0, nextHref = null }: { base: string; backHref: string; best: (number | null)[]; pass: number; signedIn: boolean; letters: string[]; /** The card's hand-written exercises, when they're switched on too: a separate section. */ manualHref?: string | null; manualCount?: number; /** Shown once the challenge is passed. */ nextHref?: string | null }) {
  const { locale } = useI18n();
  const fa = locale !== "en";
  const nf = (n: number) => formatNumber(n, locale);
  const open = (i: number) => !signedIn || i === 0 || (best[i - 1] ?? -1) >= pass;
  const nextStage = [0, 1, 2].find((i) => open(i) && (best[i] ?? -1) < pass) ?? 2;

  return (
    <StagedTheme>
      <PracticeScreen bare>
        <header className="flex items-center">
          <Link href={backHref} aria-label={fa ? "بازگشت" : "Back"} className={roundButton}>
            <BackArrow />
          </Link>
        </header>

        {/* Title art: 연습 in a glass capsule with an orbit ring, headphones on one side and a letter tile on the other. */}
        <div className="relative mx-auto mt-1 flex h-36 max-w-sm items-center justify-center" dir="ltr" aria-hidden="true">
          <span className="absolute left-0 top-6 size-24 opacity-95">
            {(() => {
              const Art = STAGE_ART[0];
              return <Art className="size-full" />;
            })()}
          </span>
          <span className="relative grid h-24 w-48 place-items-center rounded-[48px] border border-white/80 bg-gradient-to-b from-white/90 to-[#e6edff]/80 shadow-[0_18px_40px_-18px_rgba(47,107,255,.55),inset_0_2px_0_#fff]">
            <span lang="ko" className="text-[52px] leading-none font-black tracking-tight text-[#0f1640]">
              연습
            </span>
            <span className="absolute -inset-x-5 top-1/2 h-14 -translate-y-1/2 -rotate-6 rounded-[50%] border-[3px] border-[#3b6dff]/70" />
          </span>
          <span lang="ko" className="absolute right-1 top-8 grid size-14 rotate-12 place-items-center rounded-2xl border border-white bg-gradient-to-b from-white to-[#e4ecff] text-[28px] font-black text-[#2f6bff] shadow-[0_12px_24px_-12px_rgba(47,107,255,.6)]">
            {letters[0] ?? "ㄱ"}
          </span>
        </div>
        <h1 className="sr-only">{fa ? "تمرین" : "Practice"}</h1>

        <div className="mt-2 rounded-[32px] border border-white/80 bg-white/50 p-3 shadow-[0_20px_50px_-30px_rgba(47,107,255,.5)] backdrop-blur">
          {STAGE_INFO.map((s, i) => {
            const Art = STAGE_ART[i];
            const isOpen = open(i);
            const score = best[i];
            const [title, sub] = fa ? s.fa : s.en;
            const card = (
              <div className={`relative flex items-center gap-3 rounded-[26px] border border-white bg-gradient-to-l ${s.card} p-3 shadow-[0_12px_30px_-20px_rgba(30,40,100,.45)] ${isOpen ? "" : "grayscale-[.6] opacity-70"}`}>
                <span className={`grid size-10 shrink-0 place-items-center rounded-full bg-white shadow-[0_6px_14px_-8px_rgba(30,40,100,.5)] ${isOpen ? "text-ink" : "text-ink-faint"}`}>
                  {isOpen ? (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="rtl:-scale-x-100" aria-hidden="true">
                      <path d="m9 5 7 7-7 7" />
                    </svg>
                  ) : (
                    <LockIcon width={16} height={16} />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <span className={`inline-block rounded-full px-3 py-0.5 text-[12px] font-bold text-white ${s.badge}`}>
                    {fa ? `مرحله ${nf(s.n)}` : `Stage ${s.n}`}
                  </span>
                  <p className="mt-1 text-[18px] font-black text-[#121a3f]">{title}</p>
                  <p className="text-[13px] text-ink-soft">{sub}</p>
                  {score !== null && (
                    <p className="mt-0.5 text-[12px] font-semibold" style={{ color: s.ring }}>
                      {fa ? "بهترین نمره" : "Best"}: {nf(score)}٪{score >= pass ? " ✓" : ""}
                    </p>
                  )}
                </div>
                <span className="grid h-24 w-28 shrink-0 place-items-center rounded-[22px] bg-white/55">
                  <Art className="h-20 w-24" />
                </span>
              </div>
            );
            return (
              <div key={s.n}>
                {i > 0 && (
                  <div className="relative flex h-7 justify-center" aria-hidden="true">
                    <span className="absolute inset-y-0 w-1 rounded-full" style={{ background: STAGE_INFO[i - 1].ring }} />
                    <span className="relative z-10 -my-1 grid size-8 place-items-center rounded-full border border-white bg-white shadow" style={{ color: s.ring }}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </span>
                  </div>
                )}
                {isOpen ? (
                  <Link href={`${base}?stage=${s.n}`} className="block transition active:scale-[.98]">
                    {card}
                  </Link>
                ) : (
                  <div aria-disabled="true" title={fa ? `اول مرحله‌ی ${nf(s.n - 1)} را با نمره‌ی ${nf(pass)}٪ قبول شو` : `Pass stage ${s.n - 1} with ${pass}% first`}>
                    {card}
                  </div>
                )}
              </div>
            );
          })}

          <Link
            href={`${base}?stage=${nextStage + 1}`}
            className="mt-5 flex h-14 items-center justify-center gap-3 rounded-full bg-gradient-to-b from-[#3f7bff] to-[#1d3fbf] text-[17px] font-bold text-white shadow-[0_14px_30px_-12px_rgba(31,79,214,.8),inset_0_1px_0_rgba(255,255,255,.35)] transition active:scale-[.98]"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M7 4.5v15l12-7.5z" />
            </svg>
            {best.some((b) => b !== null) ? (fa ? "ادامه‌ی تمرین‌ها" : "Continue") : fa ? "شروع تمرین‌ها" : "Start practising"}
          </Link>
          {nextHref && (
            <Link href={nextHref} className="mt-3 flex h-12 items-center justify-center rounded-full border border-[#c9d8ff] bg-white text-[15px] font-bold text-[#1f4fd6]">
              {fa ? "درس بعد" : "Next lesson"}
            </Link>
          )}
          {signedIn ? (
            <p className="mt-3 text-center text-[12px] text-ink-soft">{fa ? `هر مرحله با نمره‌ی ${nf(pass)}٪ مرحله‌ی بعد را باز می‌کند. هر بار تمرین‌ها تازه و تصادفی ساخته می‌شوند.` : `Each stage opens the next at ${pass}%. Exercises are new and random every time.`}</p>
          ) : (
            <p className="mt-3 text-center text-[12px] text-ink-soft">{fa ? "برای ذخیره‌ی پیشرفت وارد حساب شو." : "Sign in to save your progress."}</p>
          )}
        </div>
        {manualHref && (
          <section className="mt-5">
            <h2 className="mb-2 px-1 text-[14px] font-black text-[#121a3f]">{fa ? "تمرین‌های دستی" : "Hand-written exercises"}</h2>
            <Link href={manualHref} className="flex items-center gap-3 rounded-[26px] border border-white bg-gradient-to-l from-[#fff4dc] via-[#fff9ee] to-white p-4 shadow-[0_12px_30px_-20px_rgba(30,40,100,.45)] transition active:scale-[.98]">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white shadow-[0_6px_14px_-8px_rgba(30,40,100,.5)]">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="rtl:-scale-x-100" aria-hidden="true">
                  <path d="m9 5 7 7-7 7" />
                </svg>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[17px] font-black text-[#121a3f]">{fa ? "تمرین‌های این درس" : "This lesson's exercises"}</span>
                <span className="block text-[13px] text-ink-soft">{fa ? `${nf(manualCount)} تمرین ثابت، به ترتیب` : `${manualCount} set exercises, in order`}</span>
              </span>
              <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/70 text-[26px]" aria-hidden="true">
                📝
              </span>
            </Link>
          </section>
        )}
      </PracticeScreen>
    </StagedTheme>
  );
}
