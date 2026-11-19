"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

const noSubscribe = () => () => {};
import { CheckIcon, MicIcon } from "@/components/icons";
import { fmt, formatNumber } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { savePracticeProgress } from "@/lib/practice/actions";
import { canRecognize, recognizeKorean, saveLocal, speakKorean } from "@/lib/practice/client";
import { LETTERS } from "@/lib/practice/hangul";
import { EXERCISE_TYPES, answerOf, stableShuffle, type Exercise, type ExerciseType } from "@/lib/practice/exercises";
import { StrokeWriter } from "./StrokeWriter";
import { TypeIcon } from "./TypeIcon";
import { BackArrow, PillButton, PillLink, PracticeScreen, Ring, SoundIcon, Waveform, glass, glassActive, roundButton } from "./ui";

const HEARTS = 3;
type Outcome = { firstTry: boolean };

/**
 * Plays a lesson card's exercises one after another: a progress bar and hearts on top, the exercise, then feedback
 * and Next. A wrong choice costs a heart (writing and speaking don't); out of hearts, the run starts over. Progress is
 * saved after every exercise (to the account when signed in, and in this browser), and the run ends on a score
 * screen; finishing marks the lesson card done.
 */
export function Player({
  lessonId,
  courseSlug,
  exercises,
  label,
  startStep,
  stored,
  backHref,
  nextHref,
}: {
  lessonId: string;
  courseSlug: string;
  exercises: Exercise[];
  /** Names the card on the score screen, e.g. "Lesson 2". */
  label: string;
  startStep: number;
  stored: boolean;
  backHref: string;
  nextHref: string | null;
}) {
  const { m, locale } = useI18n();
  const t = m.practice;
  const total = exercises.length;
  const lessonKey = lessonId;
  const [index, setIndex] = useState(Math.min(startStep, total - 1));
  const [hearts, setHearts] = useState(HEARTS);
  const [outcomes, setOutcomes] = useState<Record<number, Outcome>>({});
  const [answered, setAnswered] = useState(false);
  const [finished, setFinished] = useState(false);
  const [run, setRun] = useState(0);
  const savedRemote = useRef(stored);
  const nf = (n: number) => formatNumber(n, locale);
  const ex = exercises[index];

  function save(step: number, score: number | null) {
    saveLocal(lessonKey, { step: score === null ? step : 0, best: score, done: score !== null });
    // The finish always goes to the server (it marks the lesson done); steps only while the account stores them.
    if (savedRemote.current || score !== null) savePracticeProgress(lessonId, courseSlug, step, score).then((r) => (savedRemote.current = r.ok));
  }

  function record(correct: boolean, costsHeart = true) {
    setOutcomes((o) => (index in o ? o : { ...o, [index]: { firstTry: correct } }));
    if (!correct && costsHeart) setHearts((h) => h - 1);
    if (correct) setAnswered(true);
  }

  function next() {
    if (index + 1 >= total) {
      const firstTry = Object.values({ ...outcomes }).filter((o) => o.firstTry).length;
      save(total, Math.round((firstTry / total) * 100));
      setFinished(true);
      return;
    }
    save(index + 1, null);
    setIndex(index + 1);
    setAnswered(false);
  }

  function restart() {
    setIndex(0);
    setHearts(HEARTS);
    setOutcomes({});
    setAnswered(false);
    setFinished(false);
    setRun((r) => r + 1);
  }

  if (finished) {
    const score = Math.round((Object.values(outcomes).filter((o) => o.firstTry).length / total) * 100);
    return <Complete exercises={exercises} label={label} score={score} outcomes={outcomes} stored={stored} backHref={backHref} nextHref={nextHref} />;
  }

  return (
    <PracticeScreen bare>
      <header className="flex items-center justify-between gap-3">
        <Link href={backHref} aria-label={t.back} className={roundButton}>
          <BackArrow />
        </Link>
        <div className="flex flex-1 flex-col items-center gap-1.5">
          <span className="text-[13px] font-bold text-ink-soft">{fmt(t.of, { n: nf(index + 1), total: nf(total) })}</span>
          <span className="h-1.5 w-full max-w-[150px] overflow-hidden rounded-full bg-(--mu-d)">
            <span className="block h-full rounded-full bg-gradient-to-r from-[var(--mu-c)] to-white transition-all" style={{ width: `${((index + (answered ? 1 : 0)) / total) * 100}%` }} />
          </span>
        </div>
        <span className="flex w-11 justify-end gap-0.5" aria-label={`${nf(hearts)} ♥`}>
          {Array.from({ length: HEARTS }, (_, i) => (
            <span key={i} className={`text-[15px] ${i < hearts ? "text-[var(--mu-a)] drop-shadow-[0_0_6px_var(--mu-a)]" : "text-ink-faint"}`}>
              ♥
            </span>
          ))}
        </span>
      </header>

      {hearts <= 0 ? (
        <div className={`${glass} mt-16 px-6 py-10 text-center`}>
          <p className="text-[42px]">💔</p>
          <p className="mt-3 text-[16px] font-bold">{t.outOfHearts}</p>
          <PillButton className="mt-6" onClick={restart}>
            {t.restart}
          </PillButton>
        </div>
      ) : (
        <ExerciseView key={`${run}-${index}`} ex={ex} seed={`${lessonKey}-${index}`} answered={answered} onResult={record} onNext={next} />
      )}
    </PracticeScreen>
  );
}

/* ---------- one exercise ---------- */

function ExerciseView({ ex, seed, answered, onResult, onNext }: { ex: Exercise; seed: string; answered: boolean; onResult: (correct: boolean, costsHeart?: boolean) => void; onNext: () => void }) {
  const { m, locale } = useI18n();
  const t = m.practice;
  const [picked, setPicked] = useState<string | null>(null);
  const [wrong, setWrong] = useState<string | null>(null);

  function pick(option: string, answer: string) {
    if (answered) return;
    setPicked(option);
    if (option === answer) {
      setWrong(null);
      onResult(true);
    } else {
      setWrong(option);
      onResult(false);
    }
  }

  const answer = answerOf(ex);
  const options = "options" in ex ? stableShuffle(ex.options, seed) : [];

  let body: ReactNode = null;
  let prompt = "";
  switch (ex.type) {
    case "listen":
      prompt = t.prompts.listen;
      body = (
        <>
          <SoundButton text={ex.say} autoPlay big />
          <ChoiceGrid options={options} answer={answer!} picked={picked} wrong={wrong} answered={answered} onPick={(o) => pick(o, answer!)} big />
        </>
      );
      break;
    case "combine":
      prompt = t.prompts.combine;
      body = (
        <>
          <div className="mt-2 flex items-center justify-center gap-2.5" dir="ltr" lang="ko">
            <Tile>{ex.initial}</Tile>
            <span className="text-[26px] font-bold text-ink-soft">+</span>
            <Tile>{ex.vowel}</Tile>
            <span className="text-[26px] font-bold text-ink-soft">=</span>
            <Tile highlight={answered}>{answered ? answer : "?"}</Tile>
          </div>
          <ChoiceGrid options={options} answer={answer!} picked={picked} wrong={wrong} answered={answered} onPick={(o) => pick(o, answer!)} big />
        </>
      );
      break;
    case "meaning":
      prompt = t.prompts.meaning;
      body = (
        <>
          <div className={`${glass} relative mx-auto mt-2 grid h-40 w-56 place-items-center`}>
            <span lang="ko" className="text-[78px] leading-none font-black">
              {ex.text}
            </span>
            <span className="absolute top-3 end-3">
              <SoundButton text={ex.text} small />
            </span>
          </div>
          <ChoiceList options={options} answer={answer!} picked={picked} wrong={wrong} answered={answered} onPick={(o) => pick(o, answer!)} />
        </>
      );
      break;
    case "quiz":
      prompt = locale === "en" ? ex.question.en : ex.question.fa;
      body = <ChoiceList options={options} answer={answer!} picked={picked} wrong={wrong} answered={answered} onPick={(o) => pick(o, answer!)} />;
      break;
    case "write": {
      prompt = t.prompts.write;
      const letter = LETTERS[ex.letter];
      body = <StrokeWriter strokes={letter.strokes} letter={ex.letter} guideLabel={t.writeGuide} onDone={() => onResult(true)} onMiss={() => onResult(false, false)} />;
      break;
    }
    case "speak":
      // The speaking exercise titles itself: the prompt, then the result.
      body = <SpeakExercise text={ex.text} roman={ex.roman} onResult={(ok) => onResult(ok, false)} onNext={onNext} />;
      break;
  }

  return (
    <div className="mt-8">
      {prompt && <h1 className="text-center text-[22px] leading-9 font-black">{prompt}</h1>}
      <div className={prompt ? "mt-6" : ""}>{body}</div>
      {ex.type !== "speak" && (
        <div className="mt-6 space-y-3">
          {answered && <Feedback ok text={ex.type === "write" ? t.writeDone : t.correct} />}
          {!answered && wrong && <Feedback ok={false} text={fmt(t.wrong, { answer: answer ?? "" })} />}
          <PillButton disabled={!answered && !(wrong && ex.type !== "write")} onClick={onNext}>
            {t.next}
          </PillButton>
        </div>
      )}
    </div>
  );
}

export function Feedback({ ok, text }: { ok: boolean; text: string }) {
  return (
    <div role="status" className={`flex items-center justify-between rounded-full border px-5 py-3.5 ${ok ? "border-[#4ade80] bg-[#dcfce7]" : "border-[#f87171]/40 bg-[#7f1d1d]/35"}`}>
      <span className={`text-[16px] font-bold ${ok ? "text-[#15803d]" : "text-[#dc2626]"}`}>{text}</span>
      <span className={`grid size-9 place-items-center rounded-full ${ok ? "bg-gradient-to-b from-[#4ade80] to-[#16a34a]" : "bg-gradient-to-b from-[#f87171] to-[#dc2626]"}`}>
        {ok ? <CheckIcon width={18} height={18} /> : <span className="text-lg font-bold">×</span>}
      </span>
    </div>
  );
}

export function Tile({ children, highlight = false }: { children: ReactNode; highlight?: boolean }) {
  return <span className={`grid size-[64px] place-items-center text-[32px] font-black ${highlight ? glassActive : glass} rounded-2xl ${children === "?" ? "text-[var(--mu-c)]" : ""}`}>{children}</span>;
}

function optionClass(option: string, answer: string, picked: string | null, wrong: string | null, answered: boolean) {
  if (answered && option === answer) return `${glassActive} !border-[var(--mu-d)]`;
  if (wrong === option) return "rounded-3xl border border-[#f87171] bg-[#fee2e2]";
  return `${glass} ${picked === option ? "!border-(--mu-a)" : ""}`;
}

function ChoiceGrid({ options, answer, picked, wrong, answered, onPick, big = false }: { options: string[]; answer: string; picked: string | null; wrong: string | null; answered: boolean; onPick: (o: string) => void; big?: boolean }) {
  return (
    <div className="mt-6 grid grid-cols-2 gap-3" dir="ltr">
      {options.map((o) => (
        <button key={o} type="button" lang="ko" onClick={() => onPick(o)} className={`relative grid h-28 place-items-center transition active:scale-[0.97] ${big ? "text-[46px]" : "text-[30px]"} font-black ${optionClass(o, answer, picked, wrong, answered)}`}>
          {o}
          {answered && o === answer && (
            <span className="absolute -top-2 -end-2 grid size-7 place-items-center rounded-full bg-gradient-to-b from-[#4ade80] to-[#16a34a]">
              <CheckIcon width={14} height={14} />
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

function ChoiceList({ options, answer, picked, wrong, answered, onPick }: { options: string[]; answer: string; picked: string | null; wrong: string | null; answered: boolean; onPick: (o: string) => void }) {
  return (
    <div className="mt-6 flex flex-col gap-3">
      {options.map((o) => (
        <button key={o} type="button" onClick={() => onPick(o)} className={`relative flex h-14 items-center justify-center !rounded-full px-5 text-[18px] font-bold transition active:scale-[0.98] ${optionClass(o, answer, picked, wrong, answered)}`}>
          {o}
          {answered && o === answer && (
            <span className="absolute end-3 grid size-8 place-items-center rounded-full bg-gradient-to-b from-[#4ade80] to-[#16a34a]">
              <CheckIcon width={16} height={16} />
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

/** Plays Korean text through the device's voice; tells the learner when the device has none. */
export function SoundButton({ text, autoPlay = false, big = false, small = false }: { text: string; autoPlay?: boolean; big?: boolean; small?: boolean }) {
  const { m } = useI18n();
  const [playing, setPlaying] = useState(false);
  const [noVoice, setNoVoice] = useState(false);

  function play() {
    const ok = speakKorean(text);
    setNoVoice(!ok);
    if (!ok) return;
    setPlaying(true);
    setTimeout(() => setPlaying(false), 1200);
  }

  useEffect(() => {
    if (!autoPlay) return;
    const timer = setTimeout(play, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (small)
    return (
      <button type="button" onClick={play} aria-label={m.practice.playSound} className="grid size-11 place-items-center rounded-full bg-gradient-to-b from-[var(--mu-b)] to-[#6a3bd0] shadow-[0_0_14px_rgba(170,120,255,0.7)]">
        <SoundIcon size={20} />
      </button>
    );
  return (
    <div className="flex flex-col items-center">
      <button
        type="button"
        onClick={play}
        aria-label={m.practice.playSound}
        className={`grid ${big ? "size-28" : "size-20"} place-items-center rounded-full border border-(--mu-d) bg-gradient-to-b from-[var(--mu-b)] to-[var(--mu-t)] shadow-[0_0_34px_rgba(170,120,255,0.75)] transition active:scale-95`}
      >
        <Waveform active={playing} className="text-(--mu-a)" />
      </button>
      {noVoice && <p className="mt-3 max-w-xs text-center text-[13px] text-amber-200">{m.practice.noVoice}</p>}
    </div>
  );
}

/* ---------- speaking ---------- */

type Heard = { ok: boolean; text: string | null; score: number | null };

const normalize = (s: string) => s.replace(/[\s.,!?~'"-]/g, "");

/**
 * Say-it exercise: the syllable with its romanization and a sample to listen to, a big mic button, then the
 * result screen (what was heard, a score when the engine gives one, a tip). Without speech recognition in the
 * browser, the learner listens, repeats and moves on.
 */
export function SpeakExercise({ text, roman, onResult, onNext, extra }: { text: string; roman: string; onResult: (ok: boolean) => void; onNext: () => void; /** Shown under the result (the smart practice's AI feedback on a miss). */ extra?: (heard: { ok: boolean; text: string | null }) => ReactNode }) {
  const { m, locale } = useI18n();
  const t = m.practice;
  // Browser-only, read after hydration (the server can't know), so the first render matches.
  const supported = useSyncExternalStore(noSubscribe, canRecognize, () => false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [heard, setHeard] = useState<Heard | null>(null);
  const nf = (n: number) => formatNumber(n, locale);

  async function listen() {
    setError(null);
    setListening(true);
    try {
      const { transcripts, confidence } = await recognizeKorean().done;
      const ok = transcripts.some((tr) => normalize(tr).includes(text));
      // The engine's confidence, when it reports one, is the score; a miss shows what was heard instead.
      setHeard({ ok, text: transcripts[0] ?? null, score: ok && confidence ? Math.round(confidence * 100) : null });
      onResult(ok);
    } catch (e) {
      const code = (e as Error).message;
      setError(code === "not-allowed" || code === "service-not-allowed" ? t.micDenied : t.notHeard);
    } finally {
      setListening(false);
    }
  }

  if (heard) {
    return (
      <div>
        <h1 className="mb-6 text-center text-[22px] font-black">{t.resultTitle}</h1>
        <div className={`${glass} flex flex-col items-center px-5 py-6`}>
          <Ring value={heard.ok ? (heard.score ?? 100) / 100 : 0.15} size={150} stroke={11} color={heard.ok ? "#4ade80" : "#f87171"}>
            <span className="flex flex-col items-center">
              {heard.score !== null ? (
                <span className="text-[38px] font-black" dir="ltr">
                  {nf(heard.score)}%
                </span>
              ) : (
                <span className="text-[44px] font-black">{heard.ok ? "✓" : "✗"}</span>
              )}
              <span className="text-[12px] text-ink-soft">{heard.score !== null ? t.scoreLabel : heard.ok ? t.matched : t.mismatch}</span>
            </span>
          </Ring>
          <div className="mt-5 grid w-full grid-cols-2 gap-3 text-center">
            <span className="rounded-2xl bg-(--mu-e) py-3">
              <span className="block text-[12px] text-ink-soft">{t.prompts.speak}</span>
              <span lang="ko" className="mt-1 block text-[26px] font-black">
                {text}
              </span>
            </span>
            <span className="rounded-2xl bg-(--mu-e) py-3">
              <span className="block text-[12px] text-ink-soft">{t.heard}</span>
              <span lang="ko" className={`mt-1 block text-[26px] font-black ${heard.ok ? "" : "text-[#dc2626]"}`}>
                {heard.text || "—"}
              </span>
            </span>
          </div>
          <div className="mt-4 flex w-full items-start gap-3 rounded-2xl bg-(--mu-e) px-4 py-3">
            <span className="text-[22px]">💡</span>
            <span>
              <span className="block text-[14px] font-bold">{t.tipTitle}</span>
              <span className="block text-[13px] leading-6 text-ink-soft">{heard.ok ? t.tipGood : t.tipBad}</span>
            </span>
          </div>
          {extra?.(heard)}
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <PillButton ghost onClick={() => setHeard(null)}>
            ↻ {t.repeat}
          </PillButton>
          <PillButton onClick={onNext}>{t.next}</PillButton>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center">
      <h1 className="mb-6 text-center text-[22px] leading-9 font-black">{t.prompts.speak}</h1>
      <div className={`${glass} relative grid h-44 w-56 place-items-center`}>
        <span lang="ko" className="text-[80px] leading-none font-black">
          {text}
        </span>
        <span className="absolute bottom-3 text-[17px] font-bold tracking-widest text-ink-soft" dir="ltr">
          [{roman}]
        </span>
        <span className="absolute top-3 start-3">
          <SoundButton text={text} small />
        </span>
      </div>

      {supported ? (
        <>
          <div className="mt-12 flex items-center gap-5 text-[var(--mu-c)]">
            <Waveform active={listening} />
            <button
              type="button"
              onClick={listen}
              disabled={listening}
              aria-label={t.tapToRecord}
              className={`grid size-32 place-items-center rounded-full border border-(--mu-d) bg-gradient-to-b from-[var(--mu-b)] to-[var(--mu-t)] text-white shadow-[0_0_40px_rgba(170,120,255,0.8)] transition ${listening ? "scale-105 animate-pulse" : "active:scale-95"}`}
            >
              <MicIcon width={46} height={46} />
            </button>
            <Waveform active={listening} />
          </div>
          <p className="mt-6 text-center text-[14px] text-ink-soft">{listening ? t.listening : t.tapToRecord}</p>
          {error && <p className="mt-3 text-center text-[13px] text-amber-200">{error}</p>}
        </>
      ) : (
        <>
          <p className="mt-10 max-w-xs text-center text-[14px] leading-7 text-ink-soft">{t.noRecognition}</p>
          <PillButton
            className="mt-6"
            onClick={() => {
              onResult(true);
              onNext();
            }}
          >
            {t.selfCheck}
          </PillButton>
        </>
      )}
    </div>
  );
}

/* ---------- the end of the run ---------- */

function Complete({
  exercises,
  label,
  score,
  outcomes,
  stored,
  backHref,
  nextHref,
}: {
  exercises: Exercise[];
  label: string;
  score: number;
  outcomes: Record<number, Outcome>;
  stored: boolean;
  backHref: string;
  nextHref: string | null;
}) {
  const { m, locale } = useI18n();
  const t = m.practice;
  const nf = (n: number) => formatNumber(n, locale);
  const stars = score >= 90 ? 3 : score >= 60 ? 2 : 1;
  const types = EXERCISE_TYPES.filter((type) => exercises.some((e) => e.type === type));
  const firstTry = (type: ExerciseType) => exercises.every((e, i) => e.type !== type || outcomes[i]?.firstTry);

  return (
    <PracticeScreen bare>
      <div className="relative mt-2 flex flex-col items-center text-center">
        {/* confetti */}
        {[
          ["8%", "6%", "#ff6fdb", 12],
          ["88%", "10%", "#7c3aed", 10],
          ["16%", "38%", "#60a5fa", 9],
          ["84%", "34%", "#facc15", 11],
          ["4%", "60%", "#f472b6", 8],
          ["94%", "58%", "#a78bfa", 12],
        ].map(([left, top, color, size], i) => (
          <span key={i} aria-hidden="true" className="absolute rotate-45 rounded-sm" style={{ left: left as string, top: top as string, width: size as number, height: size as number, background: color as string }} />
        ))}
        <Image src="/practice/trophy.webp" alt="" width={320} height={320} unoptimized className="size-40" />
        <h1 className="mt-1 text-[26px] font-black">{fmt(t.completeTitle, { name: label })}</h1>
        <div className="mt-3 flex gap-2" aria-label={`${nf(stars)}/3`}>
          {[0, 1, 2].map((i) => (
            <svg key={i} width="40" height="40" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" fill={i < stars ? "#facc15" : "rgba(255,255,255,0.18)"} stroke={i < stars ? "#fde68a" : "none"} />
            </svg>
          ))}
        </div>
        <p className="mt-3 text-[13px] text-ink-soft">{t.finalScore}</p>
        <p className="text-[28px] font-black" dir="ltr">
          {nf(score)}%
        </p>
      </div>

      <section className={`${glass} mt-6 px-4 py-4`}>
        <h2 className="text-center text-[15px] font-bold">{t.yourProgress}</h2>
        <ul className="mt-3 divide-y divide-white/10">
          {types.map((type) => (
            <li key={type} className="flex items-center justify-between py-2.5">
              <span className="flex items-center gap-3">
                <TypeIcon type={type} size={24} />
                <span className="text-[15px]">{t.types[type]}</span>
              </span>
              <span className={`grid size-7 place-items-center rounded-full ${firstTry(type) ? "bg-gradient-to-b from-[#4ade80] to-[#16a34a]" : "bg-gradient-to-b from-[#fbbf24] to-[#d97706]"}`}>
                <CheckIcon width={14} height={14} />
              </span>
            </li>
          ))}
        </ul>
      </section>

      {!stored && <p className="mt-4 text-center text-[12px] text-ink-soft">{t.guestNote}</p>}

      <div className="mt-6 space-y-3">
        {nextHref ? <PillLink href={nextHref}>{t.nextLesson}</PillLink> : null}
        <PillLink ghost href={backHref}>
          {t.backToLesson}
        </PillLink>
      </div>
    </PracticeScreen>
  );
}
