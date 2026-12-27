"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { CheckIcon, HeadphonesIcon, MicIcon, PencilIcon } from "@/components/icons";
import { formatNumber } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { speakKorean } from "@/lib/practice/client";
import { LETTERS, syllable } from "@/lib/practice/hangul";
import { itemsOf, type Drill, type Stage } from "@/lib/practice/staged";
import { saveStageResult } from "@/lib/practice/staged-actions";
import { explainMistake, stageReport } from "@/lib/practice/ai";
import { SpeakExercise } from "../Player";
import { StrokeWriter } from "../StrokeWriter";
import { BackArrow, PracticeScreen, Ring, roundButton } from "../ui";
import { STAGE_ART, STAGE_INFO, StagedTheme } from "./theme";

type L = (fa: string, en: string) => string;

/** Label and icon of each kind of exercise (the pill at the top of the card). */
const KIND: Record<Drill["type"], { fa: string; en: string; icon: "ear" | "mic" | "pen" | "puzzle" | "bolt" }> = {
  listen: { fa: "تمرین شنیداری", en: "Listening", icon: "ear" },
  similar: { fa: "تشخیص حروف مشابه", en: "Sound-alikes", icon: "ear" },
  speak: { fa: "تمرین گفتاری", en: "Speaking", icon: "mic" },
  write: { fa: "تمرین نوشتاری", en: "Writing", icon: "pen" },
  combine: { fa: "ساخت هجا", en: "Build a syllable", icon: "puzzle" },
  match: { fa: "اتصال صدا به حرف", en: "Match the sounds", icon: "ear" },
  speed: { fa: "آزمون سرعت و دقت", en: "Speed test", icon: "bolt" },
};

function KindIcon({ icon }: { icon: (typeof KIND)[keyof typeof KIND]["icon"] }) {
  if (icon === "mic") return <MicIcon width={18} height={18} />;
  if (icon === "pen") return <PencilIcon width={18} height={18} />;
  if (icon === "ear") return <HeadphonesIcon width={18} height={18} />;
  if (icon === "bolt")
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M13 2 4 14h7l-1 8 9-12h-7z" />
      </svg>
    );
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M4 4h6a2 2 0 1 1 4 0h6v6a2 2 0 1 1 0 4v6h-6a2 2 0 1 0-4 0H4v-6a2 2 0 1 0 0-4z" />
    </svg>
  );
}

/**
 * Runs one stage of a generated practice, per the design: the 연습 header, the three-stage stepper, then a card
 * with the exercise kind, the count, the prompt and the exercise. Choice questions are answered by picking and then
 * "Check"; writing and speaking check themselves. The score is the share answered right the first time; at the end
 * the result is saved (best score per stage, mistakes per letter) and the next stage opens at the pass mark.
 */
export function StageRunner({ drills, stage, pass, base, courseSlug, lessonId, signedIn, nextHref = null }: { drills: Drill[]; stage: Stage; pass: number; base: string; courseSlug: string; lessonId: string; signedIn: boolean; nextHref?: string | null }) {
  const { locale } = useI18n();
  const fa = locale !== "en";
  const L: L = (a, b) => (fa ? a : b);
  const nf = (n: number) => formatNumber(n, locale);
  const total = drills.length;
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<Record<number, boolean>>({});
  const [done, setDone] = useState<null | { score: number; items: { item: string; wrong: boolean }[] }>(null);
  const [saved, setSaved] = useState<boolean | null>(null);
  const d = drills[index];

  /** First result of an exercise counts; later tries don't change it. */
  const result = useCallback((ok: boolean) => setResults((r) => (index in r ? r : { ...r, [index]: ok })), [index]);
  function next() {
    if (index + 1 < total) return setIndex(index + 1);
    const final = { ...results };
    const right = drills.filter((_, i) => final[i]).length;
    const score = Math.round((right / total) * 100);
    const items = drills.flatMap((dr, i) => itemsOf(dr).map((item) => ({ item, wrong: !final[i] })));
    setDone({ score, items });
    if (signedIn) {
      saveStageResult({ courseSlug, lessonId, stage, score, items }).then((r) => setSaved(r.ok)).catch(() => setSaved(false));
    }
  }

  return (
    <StagedTheme>
      <PracticeScreen bare>
        <header className="flex items-center justify-between">
          <Link href={base} aria-label={L("بازگشت", "Back")} className={roundButton}>
            <BackArrow />
          </Link>
          <span lang="ko" className="relative text-[30px] font-black text-[#0f1640]">
            연습
            <span className="absolute -bottom-1 left-1/2 h-1 w-20 -translate-x-1/2 rounded-full bg-gradient-to-r from-transparent via-[#7c5cf0] to-transparent" />
          </span>
          <Link href={base} aria-label={L("مراحل", "Stages")} className={`${roundButton} text-[#2f6bff]`}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <path d="M9 6h11M9 12h11M9 18h11" />
              <circle cx="4.5" cy="6" r="1" fill="currentColor" />
              <circle cx="4.5" cy="12" r="1" fill="currentColor" />
              <circle cx="4.5" cy="18" r="1" fill="currentColor" />
            </svg>
          </Link>
        </header>

        <Stepper stage={stage} L={L} nf={nf} />

        {done ? (
          <Finish nextHref={nextHref} score={done.score} items={done.items} pass={pass} stage={stage} base={base} saved={saved} signedIn={signedIn} L={L} nf={nf} onRetry={() => location.reload()} />
        ) : (
          <section className="mt-4 rounded-[30px] border border-white/90 bg-white/60 p-4 shadow-[0_20px_50px_-30px_rgba(47,107,255,.55)] backdrop-blur">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 rounded-full bg-[#e4ecff] px-3.5 py-1.5 text-[14px] font-bold text-[#1f2b66]">
                <span className="text-[#2f6bff]">
                  <KindIcon icon={KIND[d.type].icon} />
                </span>
                {fa ? KIND[d.type].fa : KIND[d.type].en}
              </span>
              <span className="rounded-full bg-white px-3 py-1 text-[13px] font-bold text-ink-soft shadow-sm" dir="ltr">
                {nf(index + 1)} / {nf(total)}
              </span>
            </div>
            <DrillView key={index} d={d} stage={stage} L={L} signedIn={signedIn} onResult={result} onNext={next} />
          </section>
        )}
      </PracticeScreen>
    </StagedTheme>
  );
}

function Stepper({ stage, L, nf }: { stage: Stage; L: L; nf: (n: number) => string }) {
  return (
    <ol className="relative mt-4 grid grid-cols-3" aria-label={L("مراحل", "Stages")}>
      <span aria-hidden="true" className="absolute inset-x-[16%] top-6 h-1 rounded-full bg-[#dfe6fb]" />
      {STAGE_INFO.map((s, i) => {
        const Art = STAGE_ART[i];
        const now = s.n === stage;
        const past = s.n < stage;
        return (
          <li key={s.n} className="relative flex flex-col items-center text-center" aria-current={now ? "step" : undefined}>
            <span
              className={`grid size-12 place-items-center rounded-full border-2 ${now ? "border-white bg-gradient-to-b from-[#4c86ff] to-[#1f4fd6] shadow-[0_0_0_6px_rgba(47,107,255,.15),0_10px_20px_-8px_rgba(31,79,214,.8)]" : past ? "border-white bg-[#c9f2e4]" : "border-white bg-[#eef1fa]"}`}
            >
              {past ? <CheckIcon width={18} height={18} className="text-[#16876e]" /> : <Art className={`h-8 w-9 ${now ? "brightness-0 invert" : "opacity-50 grayscale"}`} />}
            </span>
            <span className={`mt-1.5 text-[12px] font-bold ${now ? "text-[#121a3f]" : "text-ink-soft"}`}>{L(`مرحله ${nf(s.n)}`, `Stage ${s.n}`)}</span>
            <span className={`text-[11px] ${now ? "font-semibold text-[#121a3f]" : "text-ink-faint"}`}>{L(s.fa[0], s.en[0])}</span>
          </li>
        );
      })}
    </ol>
  );
}

/* ---------- one exercise ---------- */

function DrillView({ d, L, signedIn, onResult, onNext }: { d: Drill; stage: Stage; L: L; signedIn: boolean; onResult: (ok: boolean) => void; onNext: () => void }) {
  const seen = useSeen();
  const writeTutorial = !seen("write-tutorial");
  const body = (() => {
    switch (d.type) {
      case "listen":
      case "similar":
      case "combine":
        return <ChoiceDrill d={d} L={L} signedIn={signedIn} onResult={onResult} onNext={onNext} />;
      case "speak":
        return (
          <div className="mt-4">
            <SpeakExercise
              text={d.text}
              roman={d.roman}
              onResult={onResult}
              onNext={onNext}
              extra={(heard) => (!heard.ok && signedIn ? <WhyBox key={heard.text ?? "-"} kind="speak" answer={d.text} picked={heard.text} signedIn L={L} auto /> : null)}
            />
          </div>
        );
      case "write":
        return <WriteDrill letter={d.letter} copy={d.copy} tutorial={writeTutorial} L={L} onResult={onResult} onNext={onNext} />;
      case "match":
        return <MatchDrill items={d.items} L={L} onResult={onResult} onNext={onNext} />;
      case "speed":
        return <SpeedDrill sequence={d.sequence} pool={d.pool} seconds={d.seconds} L={L} onResult={onResult} onNext={onNext} />;
    }
  })();
  return (
    <>
      {!seen(d.type) && <HowTo type={d.type} L={L} />}
      {body}
    </>
  );
}

/* ---------- first-time tips: how each kind of exercise works (once per device) ---------- */

const SEEN_KEY = "kf_staged_seen";
const seenListeners = new Set<() => void>();
function readSeen(): string {
  try {
    return window.localStorage.getItem(SEEN_KEY) ?? "";
  } catch {
    return "*";
  }
}
function markSeen(kind: string) {
  try {
    const cur = readSeen();
    if (cur !== "*" && !cur.split(",").includes(kind)) window.localStorage.setItem(SEEN_KEY, cur ? `${cur},${kind}` : kind);
  } catch {}
  seenListeners.forEach((l) => l());
}
/** Which tips this device has already shown. On the server everything counts as seen, so nothing flashes in. */
function useSeen() {
  const raw = useSyncExternalStore(
    (l) => {
      seenListeners.add(l);
      return () => seenListeners.delete(l);
    },
    readSeen,
    () => "*",
  );
  return (kind: string) => raw === "*" || raw.split(",").includes(kind);
}

const HOW_TO: Record<Drill["type"], [string, string]> = {
  listen: ["دکمه‌ی پخش را بزن و گوش کن، گزینه‌ای را که شنیدی انتخاب کن، بعد «بررسی پاسخ».", "Tap play and listen, pick what you heard, then Check."],
  similar: ["گزینه‌ها شبیه هم‌اند؛ با دقت گوش کن (می‌توانی دوباره پخش کنی) و بعد «بررسی پاسخ».", "The choices sound alike: listen closely (replay if you like), then Check."],
  speak: ["دکمه‌ی میکروفون را بزن و حرف را بلند و واضح بگو. اولین بار مرورگر اجازه‌ی میکروفون می‌خواهد.", "Tap the mic and say it clearly. The first time, the browser asks for the microphone."],
  write: ["با انگشت روی کادر بنویس: هر خط را به ترتیب و در جهت درست بکش. اپ ترتیب و جهت خط‌ها را بررسی می‌کند.", "Write in the box with your finger, stroke by stroke in the right order and direction — the app checks both."],
  combine: ["صامت و مصوت را با هم ترکیب کن و هجایی را که می‌سازند انتخاب کن.", "Put the consonant and the vowel together and pick the syllable they make."],
  match: ["اول روی یک دکمه‌ی صدا بزن تا پخش شود، بعد حرفِ همان صدا را بزن. همه را جفت کن.", "Tap a sound to hear it, then tap its letter. Pair them all."],
  speed: ["حروف را به همان ترتیبی که بالا نوشته شده، هرچه سریع‌تر بزن. زمان محدود است.", "Tap the letters in the order shown, as fast as you can. Time is limited."],
};

function HowTo({ type, L }: { type: Drill["type"]; L: L }) {
  return (
    <div role="note" className="mt-3 flex items-start gap-3 rounded-2xl border border-[#c9d8ff] bg-[#f3f6ff] px-3.5 py-3">
      <span className="text-[18px]" aria-hidden="true">
        💡
      </span>
      <p className="flex-1 text-[13px] leading-6 text-[#1f2b66]">
        <b>{L("این تمرین چطور کار می‌کند؟", "How this works")}</b> {L(HOW_TO[type][0], HOW_TO[type][1])}
      </p>
      <button type="button" onClick={() => markSeen(type)} className="shrink-0 rounded-full bg-[#2f6bff] px-3 py-1 text-[12px] font-bold text-white">
        {L("فهمیدم", "Got it")}
      </button>
    </div>
  );
}

/** The bottom row of every exercise: a small round button, the main button, and Skip. */
function Actions({ left, main, onSkip, L }: { left?: ReactNode; main: ReactNode; onSkip?: () => void; L: L }) {
  return (
    <div className="mt-6 flex items-center gap-3">
      <span className="size-14 shrink-0">{left}</span>
      <div className="flex-1">{main}</div>
      <span className="size-14 shrink-0">
        {onSkip && (
          <button type="button" onClick={onSkip} aria-label={L("رد شدن", "Skip")} className="grid size-14 place-items-center rounded-full bg-white text-[#1f2b66] shadow-[0_10px_20px_-12px_rgba(30,40,100,.5)]">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" className="rtl:-scale-x-100" aria-hidden="true">
              <path d="M6 5l10 7-10 7zM18 5v14" />
            </svg>
          </button>
        )}
      </span>
    </div>
  );
}

const mainBtn = "flex h-14 w-full items-center justify-center gap-2 rounded-full text-[16px] font-bold transition active:scale-[.98] disabled:opacity-50";
const blueBtn = `${mainBtn} bg-gradient-to-b from-[#3f7bff] to-[#1d3fbf] text-white shadow-[0_12px_26px_-12px_rgba(31,79,214,.8)]`;

function Verdict({ ok, text }: { ok: boolean; text: string }) {
  return (
    <p role="status" className={`mt-4 rounded-2xl px-4 py-2.5 text-center text-[14px] font-bold ${ok ? "bg-[#dcfce7] text-[#15803d]" : "bg-[#fee2e2] text-[#b91c1c]"}`}>
      {text}
    </p>
  );
}

/** Big round play button between two little sound waves. Plays once on its own when `auto`. */
function PlayBig({ text, auto = true }: { text: string; auto?: boolean }) {
  const [on, setOn] = useState(false);
  const play = () => {
    speakKorean(text);
    setOn(true);
    setTimeout(() => setOn(false), 1100);
  };
  useEffect(() => {
    if (!auto) return;
    const t = setTimeout(play, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const wave = (
    <span className="flex items-center gap-[3px] text-[#5f7dff]" aria-hidden="true">
      {[6, 12, 20, 28, 18, 10, 16, 8].map((h, i) => (
        <span key={i} className={`w-[3px] rounded-full bg-current transition-all ${on ? "animate-pulse" : ""}`} style={{ height: on ? h + 6 : h }} />
      ))}
    </span>
  );
  return (
    <div className="mt-6 flex items-center justify-center gap-4">
      {wave}
      <button type="button" onClick={play} aria-label="play" className="grid size-24 place-items-center rounded-full bg-gradient-to-b from-[#4c86ff] to-[#1f4fd6] text-white shadow-[0_0_0_10px_rgba(47,107,255,.12),0_0_0_20px_rgba(47,107,255,.06),0_16px_30px_-10px_rgba(31,79,214,.9)] transition active:scale-95">
        <svg width="34" height="34" viewBox="0 0 24 24" fill="currentColor" className="ms-1" aria-hidden="true">
          <path d="M7 4.5v15l12-7.5z" />
        </svg>
      </button>
      {wave}
    </div>
  );
}

/** Hear-and-pick, sound-alikes and build-a-syllable: pick, then Check. A time limit (stage 3) answers "wrong" at zero. */
function ChoiceDrill({ d, L, signedIn, onResult, onNext }: { d: Extract<Drill, { type: "listen" | "similar" | "combine" }>; L: L; signedIn: boolean; onResult: (ok: boolean) => void; onNext: () => void }) {
  const answer = d.type === "combine" ? syllable(d.initial, d.vowel) : d.answer;
  const [picked, setPicked] = useState<string | null>(null);
  const [picks, setChecked] = useState<null | boolean>(null);
  const seconds = d.type === "listen" ? d.seconds : undefined;
  const [left, setLeft] = useState(seconds ?? 0);
  // Out of time counts as a wrong answer.
  const timedOut = !!seconds && left <= 0 && picks === null;
  const checked = picks ?? (timedOut ? false : null);
  const reported = useRef(false);

  useEffect(() => {
    if (timedOut && !reported.current) {
      reported.current = true;
      onResult(false);
    }
    if (!seconds || checked !== null) return;
    const t = setTimeout(() => setLeft((x) => x - 1), 1000);
    return () => clearTimeout(t);
  }, [left, seconds, checked, timedOut, onResult]);

  function check() {
    if (!picked || checked !== null) return;
    reported.current = true;
    const ok = picked === answer;
    setChecked(ok);
    onResult(ok);
  }

  const prompt =
    d.type === "combine" ? L("حروف را ترکیب کنید و هجا را بسازید.", "Combine the letters into a syllable.") : d.type === "similar" ? L("صدای پخش‌شده مربوط به کدام حرف است؟", "Which one is the sound you hear?") : L("صدا را گوش دهید و حرف درست را انتخاب کنید.", "Listen and pick the right letter.");

  return (
    <div>
      <p className="mt-4 text-center text-[17px] font-bold text-[#121a3f]">{prompt}</p>
      {seconds ? (
        <div className="mx-auto mt-3 h-2 w-40 overflow-hidden rounded-full bg-[#e4ecff]" aria-label={`${left}s`}>
          <div className={`h-full rounded-full transition-all duration-1000 ${left <= 3 ? "bg-[#f0607e]" : "bg-[#2f6bff]"}`} style={{ width: `${(left / seconds) * 100}%` }} />
        </div>
      ) : null}
      {d.type === "combine" ? (
        <div className="mt-6 flex items-center justify-center gap-2.5" dir="ltr" lang="ko">
          <BigTile>{d.initial}</BigTile>
          <span className="text-[26px] font-bold text-[#2f6bff]">+</span>
          <BigTile>{d.vowel}</BigTile>
          <span className="text-[26px] font-bold text-[#2f6bff]">=</span>
          <BigTile hl={checked !== null}>{checked !== null ? answer : "?"}</BigTile>
        </div>
      ) : (
        <PlayBig text={d.say} />
      )}

      <div className="mt-6 grid grid-cols-2 gap-3" dir="ltr">
        {d.options.map((o) => {
          const right = checked !== null && o === answer;
          const wrong = checked === false && o === picked;
          return (
            <button
              key={o}
              type="button"
              lang="ko"
              disabled={checked !== null}
              onClick={() => setPicked(o)}
              className={`relative grid h-24 place-items-center rounded-[22px] border text-[44px] font-black text-[#0f1640] shadow-[0_10px_24px_-16px_rgba(30,40,100,.6)] transition active:scale-[.97] ${right ? "border-[#4ade80] bg-[#ecfdf3]" : wrong ? "border-[#f87171] bg-[#fef2f2]" : picked === o ? "border-[#2f6bff] bg-[#eaf1ff] ring-2 ring-[#2f6bff]/30" : "border-white bg-gradient-to-b from-white to-[#f1f4fd]"}`}
            >
              {o}
              {right && (
                <span className="absolute -top-2 -right-2 grid size-7 place-items-center rounded-full bg-[#22c55e] text-white">
                  <CheckIcon width={14} height={14} />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {checked !== null && <Verdict ok={checked} text={checked ? L("آفرین! درست است.", "Correct!") : L(`پاسخ درست: ${answer}`, `Answer: ${answer}`)} />}
      {checked !== null && d.type === "listen" && d.example && (
        <div className="mt-3 rounded-2xl border border-white bg-white/80 px-4 py-3 text-start shadow-sm">
          {d.example.word && (
            <p className="flex items-center gap-2 text-[14px] text-[#1f2b66]">
              <span className="text-ink-soft">{L("مثال:", "Example:")}</span>
              <button type="button" onClick={() => speakKorean(d.example!.word)} lang="ko" className="rounded-lg bg-[#eaf1ff] px-2 py-0.5 text-[20px] font-black text-[#1f4fd6]">
                🔊 {d.example.word}
              </button>
              {d.example.fa && <span>= {d.example.fa}</span>}
            </p>
          )}
          {d.example.tip && <p className="mt-1.5 text-[13px] leading-6 text-ink-soft">💡 {d.example.tip}</p>}
        </div>
      )}
      {checked === false && picked && <WhyBox kind={d.type} answer={answer} picked={picked} signedIn={signedIn} L={L} />}

      <Actions
        L={L}
        left={
          d.type !== "combine" ? (
            <button type="button" onClick={() => speakKorean(d.say)} aria-label={L("پخش دوباره", "Play again")} className="grid size-14 place-items-center rounded-full bg-white text-[#1f2b66] shadow-[0_10px_20px_-12px_rgba(30,40,100,.5)]">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5" />
              </svg>
            </button>
          ) : null
        }
        main={
          checked === null ? (
            <button type="button" disabled={!picked} onClick={check} className={blueBtn}>
              <CheckIcon width={18} height={18} /> {L("بررسی پاسخ", "Check")}
            </button>
          ) : (
            <button type="button" onClick={onNext} className={blueBtn}>
              {L("ادامه", "Continue")}
            </button>
          )
        }
        onSkip={
          checked === null
            ? () => {
                onResult(false);
                onNext();
              }
            : undefined
        }
      />
    </div>
  );
}

function BigTile({ children, hl = false }: { children: ReactNode; hl?: boolean }) {
  return <span className={`grid size-[68px] place-items-center rounded-2xl border text-[34px] font-black shadow-[0_10px_20px_-14px_rgba(30,40,100,.6)] ${hl ? "border-[#4ade80] bg-[#ecfdf3] text-[#15803d]" : "border-white bg-white text-[#0f1640]"}`}>{children}</span>;
}

/**
 * Writing, never on a tracing guide: in stage 1 the letter is shown to copy, later only its sound is given. The very
 * first writing exercise a learner meets is the one exception — a walk-through on the guide, to learn how drawing
 * works in the app. Three wrong strokes offer the guide (and then it doesn't count as right).
 */
function WriteDrill({ letter, copy, tutorial, L, onResult, onNext }: { letter: string; copy: boolean; tutorial: boolean; L: L; onResult: (ok: boolean) => void; onNext: () => void }) {
  const info = LETTERS[letter];
  const [misses, setMisses] = useState(0);
  const [done, setDone] = useState(false);
  const [asked, setShowGuide] = useState(false);
  const showGuide = tutorial || asked;
  const [round, setRound] = useState(0);
  if (!info) return null;
  const good = tutorial || (!showGuide && misses <= 1);
  const finish = () => {
    setDone(true);
    onResult(good);
  };
  // The walk-through is used up once the learner moves on.
  const proceed = () => {
    if (tutorial) markSeen("write-tutorial");
    onNext();
  };
  return (
    <div>
      <p className="mt-4 text-center text-[17px] font-bold text-[#121a3f]">
        {tutorial
          ? L("آشنایی با نوشتن: این بار خط‌ها را روی راهنما بکش.", "Getting started: trace the strokes on the guide this once.")
          : copy
            ? L("این حرف را بدون راهنما بنویسید.", "Write this letter, without a guide.")
            : L("حرفی را که می‌شنوید بدون راهنما بنویسید.", "Write the letter you hear, without a guide.")}
      </p>
      <div className="mt-3 flex items-center justify-center gap-3">
        {copy && !tutorial && (
          <span lang="ko" className="grid size-14 place-items-center rounded-2xl border border-white bg-white text-[32px] font-black text-[#0f1640] shadow-sm">
            {letter}
          </span>
        )}
        <button type="button" onClick={() => speakKorean(info.say)} aria-label={L("پخش صدا", "Play")} className="grid size-12 place-items-center rounded-full bg-gradient-to-b from-[#4c86ff] to-[#1f4fd6] text-white">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M7 4.5v15l12-7.5z" />
          </svg>
        </button>
        {!copy && (
          <span className="text-[14px] text-ink-soft">
            {L("صدای", "Sound")}: <b dir="ltr">[{info.roman}]</b> · {info.fa}
          </span>
        )}
      </div>
      <div className="mt-4">
        <StrokeWriter key={`${round}-${showGuide}`} strokes={info.strokes} letter={letter} guide={showGuide} guideLabel={L("راهنمای نوشتن", "Writing guide")} onDone={finish} onMiss={() => setMisses((m) => m + 1)} />
      </div>
      {tutorial && !done && <p className="mt-3 text-center text-[13px] leading-6 text-ink-soft">{L("نقطه‌ی سبز شروع خط است و فلش جهتش را نشان می‌دهد. از تمرین بعد، بدون راهنما و از حافظه می‌نویسی.", "The green dot is where a stroke starts and the arrow its direction. From the next one on, you write from memory.")}</p>}
      {!done && misses > 0 && !showGuide && <p className="mt-3 text-center text-[13px] text-[#b45309]">{L(`ترتیب یا جهت این خط درست نبود (${misses} بار). دوباره بکش.`, `That stroke's order or direction was off (${misses}). Try again.`)}</p>}
      {done && <Verdict ok={good} text={tutorial ? L("آفرین! حالا طرز نوشتن در اپ را بلدی.", "Nice — now you know how writing works.") : good ? L("عالی نوشتی!", "Well written!") : L("درست شد، ولی با کمک راهنما.", "Done, with the guide's help.")} />}
      <Actions
        L={L}
        left={
          <button type="button" onClick={() => { setRound((r) => r + 1); setDone(false); }} aria-label={L("پاک کردن", "Clear")} className="grid size-14 place-items-center rounded-full bg-white text-[#1f2b66] shadow-[0_10px_20px_-12px_rgba(30,40,100,.5)]">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 12a8 8 0 1 0 2.3-5.6L4 9M4 4v5h5" />
            </svg>
          </button>
        }
        main={
          done ? (
            <button type="button" onClick={proceed} className={blueBtn}>
              {L("ادامه", "Continue")}
            </button>
          ) : !showGuide && misses >= 3 ? (
            <button type="button" onClick={() => setShowGuide(true)} className={`${mainBtn} border border-[#c9d8ff] bg-white text-[#1f4fd6]`}>
              {L("نمایش راهنما", "Show the guide")}
            </button>
          ) : (
            <span className={`${mainBtn} bg-[#e4ecff] text-[#5a6aa8]`}>{showGuide ? L("خط‌ها را به ترتیب بکش", "Draw the strokes in order") : L("از حافظه بنویس", "Write from memory")}</span>
          )
        }
        onSkip={
          done
            ? undefined
            : () => {
                onResult(false);
                onNext();
              }
        }
      />
    </div>
  );
}

const PAIR_COLORS = ["#2f6bff", "#7c5cf0", "#14b8b0", "#f0607e", "#f59e0b"];

/** Match each sound (left) to its syllable (right): tap a sound — it plays — then its syllable. */
function MatchDrill({ items, L, onResult, onNext }: { items: string[]; L: L; onResult: (ok: boolean) => void; onNext: () => void }) {
  const sounds = items;
  const letters = useMemo(() => [...items].sort((a, b) => (a < b ? -1 : 1)), [items]);
  const [sel, setSel] = useState<number | null>(null);
  const [pairs, setPairs] = useState<Record<number, string>>({});
  const [miss, setMiss] = useState(0);
  const [flash, setFlash] = useState<string | null>(null);
  const finished = Object.keys(pairs).length === items.length;
  const reported = useRef(false);

  useEffect(() => {
    if (finished && !reported.current) {
      reported.current = true;
      onResult(miss === 0);
    }
  }, [finished, miss, onResult]);

  function tapLetter(l: string) {
    if (sel === null || Object.values(pairs).includes(l)) return;
    if (sounds[sel] === l) {
      setPairs((p) => ({ ...p, [sel]: l }));
      setSel(null);
    } else {
      setMiss((m) => m + 1);
      setFlash(l);
      setTimeout(() => setFlash(null), 500);
    }
  }
  const colorOf = (i: number) => PAIR_COLORS[i % PAIR_COLORS.length];
  const pairOfLetter = (l: string) => Object.entries(pairs).find(([, v]) => v === l)?.[0];

  return (
    <div>
      <p className="mt-4 text-center text-[17px] font-bold text-[#121a3f]">{L("به هر صدا، حرف مربوط را وصل کنید.", "Connect each sound to its letter.")}</p>
      <div className="mt-5 grid grid-cols-2 gap-x-10 gap-y-3" dir="ltr">
        {sounds.map((s, i) => {
          const l = letters[i];
          const pi = pairOfLetter(l);
          return (
            <div key={s} className="contents">
              <button
                type="button"
                onClick={() => {
                  if (pairs[i]) return;
                  setSel(i);
                  speakKorean(s);
                }}
                aria-label={L(`صدای ${i + 1}`, `Sound ${i + 1}`)}
                className={`flex h-14 items-center justify-center gap-2 rounded-2xl border-2 bg-white text-[#2f6bff] shadow-sm transition ${sel === i ? "border-[#2f6bff] ring-4 ring-[#2f6bff]/15" : "border-transparent"}`}
                style={pairs[i] ? { borderColor: colorOf(i), color: colorOf(i) } : undefined}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M4 9v6h4l5 4V5L8 9zM16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="1.6" fill="currentColor" />
                </svg>
                {pairs[i] && <CheckIcon width={16} height={16} />}
              </button>
              <button
                type="button"
                lang="ko"
                onClick={() => tapLetter(l)}
                className={`h-14 rounded-2xl border-2 bg-white text-[28px] font-black text-[#0f1640] shadow-sm transition ${flash === l ? "border-[#f87171] bg-[#fef2f2]" : "border-transparent"}`}
                style={pi !== undefined ? { borderColor: colorOf(Number(pi)), color: colorOf(Number(pi)) } : undefined}
              >
                {l}
              </button>
            </div>
          );
        })}
      </div>
      {finished && <Verdict ok={miss === 0} text={miss === 0 ? L("همه درست وصل شدند!", "All matched!") : L(`تمام شد، با ${miss} اشتباه.`, `Done, with ${miss} slip(s).`)} />}
      <Actions
        L={L}
        main={
          <button type="button" disabled={!finished} onClick={onNext} className={blueBtn}>
            {finished ? L("ادامه", "Continue") : L("صدا را بزن، بعد حرفش را", "Tap a sound, then its letter")}
          </button>
        }
        onSkip={
          finished
            ? undefined
            : () => {
                onResult(false);
                onNext();
              }
        }
      />
    </div>
  );
}

/** Tap the syllables in the order shown, before the time runs out. */
function SpeedDrill({ sequence, pool, seconds, L, onResult, onNext }: { sequence: string[]; pool: string[]; seconds: number; L: L; onResult: (ok: boolean) => void; onNext: () => void }) {
  const [at, setAt] = useState(0);
  const [left, setLeft] = useState(seconds);
  const [miss, setMiss] = useState(0);
  const [flash, setFlash] = useState<string | null>(null);
  const over = at >= sequence.length || left <= 0;
  const reported = useRef(false);

  useEffect(() => {
    if (over) {
      if (!reported.current) {
        reported.current = true;
        onResult(at >= sequence.length && miss <= 1);
      }
      return;
    }
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left, over, at, sequence.length, miss, onResult]);

  function tap(s: string) {
    if (over) return;
    if (s === sequence[at]) setAt(at + 1);
    else {
      setMiss((m) => m + 1);
      setFlash(s);
      setTimeout(() => setFlash(null), 400);
    }
  }
  const won = at >= sequence.length;
  return (
    <div>
      <p className="mt-4 text-center text-[17px] font-bold text-[#121a3f]">{L("در سریع‌ترین زمان، حروف را به ترتیب وارد کنید.", "Tap the letters in order, as fast as you can.")}</p>
      <div className="mx-auto mt-3 grid size-[76px] place-items-center rounded-full bg-white shadow-sm">
        <Ring value={left / seconds} size={64} stroke={6} color={left <= 5 ? "#f0607e" : "#2f6bff"}>
          <span className="text-[16px] font-black text-[#121a3f]" dir="ltr">
            {left}
          </span>
        </Ring>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2 rounded-2xl bg-white px-3 py-3 shadow-sm" dir="ltr" lang="ko">
        {sequence.map((s, i) => (
          <span key={i} className="flex items-center gap-2">
            {i > 0 && <span className="text-ink-faint">→</span>}
            <span className={`text-[26px] font-black ${i < at ? "text-[#16a34a]" : i === at ? "text-[#2f6bff]" : "text-[#0f1640]"}`}>{s}</span>
          </span>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap justify-center gap-2" dir="ltr">
        {pool.map((s) => (
          <button key={s} type="button" lang="ko" onClick={() => tap(s)} disabled={over} className={`size-16 rounded-2xl border-2 bg-white text-[28px] font-black text-[#0f1640] shadow-sm transition active:scale-95 ${flash === s ? "border-[#f87171] bg-[#fef2f2]" : "border-transparent"}`}>
            {s}
          </button>
        ))}
      </div>
      {over && <Verdict ok={won && miss <= 1} text={won ? (miss <= 1 ? L(`عالی! در ${seconds - left} ثانیه.`, `Great! ${seconds - left}s.`) : L(`تمام شد، با ${miss} اشتباه.`, `Done, with ${miss} slips.`)) : L("وقت تمام شد.", "Time's up.")} />}
      <Actions
        L={L}
        main={
          <button type="button" disabled={!over} onClick={onNext} className={blueBtn}>
            {over ? L("ادامه", "Continue") : L("سریع بزن!", "Go!")}
          </button>
        }
      />
    </div>
  );
}

/**
 * "Why?" after a mistake: the AI teacher explains the difference (written once per mistake pair and shared, so most
 * learners get it instantly). `auto` loads it straight away (speaking); otherwise a button asks for it.
 */
function WhyBox({ kind, answer, picked, signedIn, L, auto = false }: { kind: "listen" | "similar" | "combine" | "speak"; answer: string; picked: string | null; signedIn: boolean; L: L; auto?: boolean }) {
  const { locale } = useI18n();
  const [state, setState] = useState<{ busy: boolean; text: string | null; error: string | null }>({ busy: false, text: null, error: null });
  const started = useRef(false);
  const load = useCallback(async () => {
    if (started.current) return;
    started.current = true;
    setState({ busy: true, text: null, error: null });
    const r = await explainMistake({ kind, answer, picked, locale }).catch(() => ({ ok: false as const, error: "unavailable" as const }));
    setState(
      r.ok
        ? { busy: false, text: r.text, error: null }
        : { busy: false, text: null, error: r.error === "limit" ? L("سهمیه‌ی توضیح هوش مصنوعی امروز تمام شده؛ فردا دوباره.", "Today's AI help is used up; back tomorrow.") : r.error === "auth" ? L("برای توضیح هوش مصنوعی وارد حساب شو.", "Sign in for AI help.") : L("الان توضیح در دسترس نیست.", "Help isn't available right now.") },
    );
  }, [kind, answer, picked, locale, L]);
  useEffect(() => {
    if (auto && signedIn) void load();
  }, [auto, signedIn, load]);
  if (!signedIn && !auto) return null;
  if (!state.busy && !state.text && !state.error)
    return (
      <button type="button" onClick={load} className="mx-auto mt-3 flex items-center gap-2 rounded-full border border-[#c9d8ff] bg-white px-4 py-2 text-[14px] font-bold text-[#1f4fd6] shadow-sm">
        <span aria-hidden="true">✨</span> {L("چرا؟ توضیح بده", "Why? Explain")}
      </button>
    );
  return (
    <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-[#d9ccff] bg-gradient-to-br from-[#f4efff] to-[#eef3ff] px-3.5 py-3 text-start">
      <span className="text-[18px]" aria-hidden="true">
        ✨
      </span>
      <p className="flex-1 text-[13.5px] leading-7 text-[#1f2b66]">{state.busy ? L("معلم هوش مصنوعی دارد توضیح می‌نویسد…", "The AI teacher is writing…") : (state.text ?? state.error)}</p>
    </div>
  );
}

/* ---------- the end of a stage ---------- */

/** The AI teacher's note at the end of a stage (and tomorrow's review in the planner, when there's a plan). */
function StageReport({ stage, score, pass, items, L }: { stage: Stage; score: number; pass: number; items: { item: string; wrong: boolean }[]; L: L }) {
  const { locale } = useI18n();
  const [r, setR] = useState<{ text: string; weak: string[]; planner: boolean } | "busy" | "none">("busy");
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    stageReport({ stage, score, pass, items, locale })
      .then((x) => setR(x.ok ? { text: x.text, weak: x.weak, planner: x.planner } : "none"))
      .catch(() => setR("none"));
  }, [stage, score, pass, items, locale]);
  if (r === "none") return null;
  return (
    <div className="mt-5 w-full rounded-2xl border border-[#d9ccff] bg-gradient-to-br from-[#f4efff] to-[#eef3ff] px-4 py-3.5 text-start">
      <p className="flex items-center gap-2 text-[14px] font-black text-[#1f2b66]">
        <span aria-hidden="true">✨</span> {L("یادداشت معلم هوش مصنوعی", "Your AI teacher's note")}
      </p>
      {r === "busy" ? (
        <p className="mt-2 text-[13px] text-ink-soft">{L("در حال بررسی نتیجه‌ات…", "Looking at your results…")}</p>
      ) : (
        <>
          <p className="mt-2 text-[13.5px] leading-7 text-[#1f2b66]">{r.text}</p>
          {r.weak.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="text-[12px] text-ink-soft">{L("برای مرور:", "To review:")}</span>
              {r.weak.map((w) => (
                <span key={w} lang="ko" className="rounded-lg bg-white px-2 py-0.5 text-[16px] font-black text-[#f0607e] shadow-sm">
                  {w}
                </span>
              ))}
            </div>
          )}
          {r.planner && <p className="mt-2 text-[12px] font-semibold text-[#16876e]">📅 {L("یک مرور ۱۰ دقیقه‌ای برای فردا به برنامه‌ریزت اضافه شد.", "A 10-minute review was added to tomorrow in your planner.")}</p>}
        </>
      )}
    </div>
  );
}

function Finish({ nextHref, score, items, pass, stage, base, saved, signedIn, L, nf, onRetry }: { nextHref: string | null; score: number; items: { item: string; wrong: boolean }[]; pass: number; stage: Stage; base: string; saved: boolean | null; signedIn: boolean; L: L; nf: (n: number) => string; onRetry: () => void }) {
  const ok = score >= pass;
  const info = STAGE_INFO[stage - 1];
  return (
    <section className="mt-5 flex flex-col items-center rounded-[30px] border border-white/90 bg-white/60 px-5 py-7 text-center shadow-[0_20px_50px_-30px_rgba(47,107,255,.55)]">
      <Ring value={score / 100} size={150} stroke={12} color={ok ? "#22c55e" : "#f59e0b"}>
        <span className="flex flex-col items-center">
          <span className="text-[36px] font-black text-[#121a3f]" dir="ltr">
            {nf(score)}%
          </span>
          <span className="text-[12px] text-ink-soft">{L("نمره", "Score")}</span>
        </span>
      </Ring>
      <h2 className="mt-4 text-[20px] font-black text-[#121a3f]">
        {ok ? (stage === 3 ? L("تبریک! این درس را کامل کردی 🎉", "Congratulations — lesson complete! 🎉") : L(`مرحله‌ی ${nf(stage)} را قبول شدی!`, `Stage ${stage} passed!`)) : L("کمی دیگر تمرین کن", "A little more practice")}
      </h2>
      <p className="mt-1 text-[14px] leading-7 text-ink-soft">
        {ok
          ? stage < 3
            ? L(`مرحله‌ی ${nf(stage + 1)} (${STAGE_INFO[stage].fa[0]}) باز شد.`, `Stage ${stage + 1} (${STAGE_INFO[stage].en[0]}) is open.`)
            : L("درس بعدی باز شد.", "The next lesson is open.")
          : L(`برای باز شدن مرحله‌ی بعد نمره‌ی ${nf(pass)}٪ لازم است. سؤال‌ها هر بار تازه ساخته می‌شوند و حروفی که اشتباه کردی بیشتر می‌آیند.`, `${pass}% opens the next stage. Each run is new, and the letters you missed come up more.`)}
      </p>
      {signedIn && <StageReport stage={stage} score={score} pass={pass} items={items} L={L} />}
      {signedIn && saved === false && <p className="mt-2 text-[12px] text-[#b45309]">{L("نتیجه ذخیره نشد.", "The result wasn't saved.")}</p>}
      {!signedIn && <p className="mt-2 text-[12px] text-ink-soft">{L("برای ذخیره‌ی پیشرفت وارد حساب شو.", "Sign in to save your progress.")}</p>}
      <div className="mt-6 grid w-full gap-3">
        {ok && stage === 3 && nextHref && (
          <Link href={nextHref} className={blueBtn}>
            {L("رفتن به درس بعد", "Go to the next lesson")}
          </Link>
        )}
        {ok && stage < 3 && (
          <Link href={`${base}${base.includes("?") ? "&" : "?"}stage=${stage + 1}`} className={blueBtn}>
            {L(`رفتن به مرحله‌ی ${nf(stage + 1)}`, `Go to stage ${stage + 1}`)}
          </Link>
        )}
        <button type="button" onClick={onRetry} className={`${mainBtn} border border-[#c9d8ff] bg-white text-[#1f4fd6]`}>
          {L("تمرین دوباره (سؤال‌های تازه)", "Again (new questions)")}
        </button>
        <Link href={base} className={`${mainBtn} text-ink-soft`} style={{ color: info.ring }}>
          {L("بازگشت به مراحل", "Back to the stages")}
        </Link>
      </div>
    </section>
  );
}
