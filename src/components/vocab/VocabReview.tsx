"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BookG, CARD, CheckG, ChatG, CrossG, PencilG, PracticeHeader, ProgressCard, PURPLE, SpeakerG, speakKorean } from "@/components/ai-practice/kit";
import { useAiReady } from "@/components/ai-practice/useAiReady";
import { saveReviewResult } from "@/lib/vocab/actions";
import type { ReviewData, ReviewWord } from "@/lib/vocab/types";

/* Persian only for now: the review is built for Persian-speaking learners. */
const SELF = ["فقط می‌شناسمش", "معنی‌اش را بلدم", "در جمله استفاده می‌کنم", "در مکالمه استفاده می‌کنم"];
type Step = "learn" | "meaning" | "recall" | "collocation" | "transform" | "create" | "self";
type Feedback = { score: number; summary: string; corrected: string; issues: { said: string; should: string; tip: string }[]; next: string };

const norm = (s: string) => s.replace(/[\s.,!?·~"'()[\]-]/g, "").trim();
function shuffle<T>(a: T[], seed: string): T[] {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return [...a].sort((x, y) => {
    h = (h * 1103515245 + 12345) >>> 0;
    return ((h >> 8) & 1) - 0.5 || (String(x) < String(y) ? -1 : 1);
  });
}

function stepsOf(w: ReviewWord, ai: boolean): Step[] {
  const c = w.content;
  return [
    ...(w.isNew ? (["learn"] as Step[]) : []),
    "meaning",
    "recall",
    ...(c.collocations.length ? (["collocation"] as Step[]) : []),
    ...(c.transform.sentence_ko && c.transform.options.length > 1 ? (["transform"] as Step[]) : []),
    // The AI-checked sentence appears only while the AI is connected.
    ...(ai ? (["create"] as Step[]) : []),
    "self",
  ];
}

export function VocabReview({ data }: { data: ReviewData }) {
  const words = data.due;
  const [wi, setWi] = useState(0);
  const [si, setSi] = useState(0);
  const [score, setScore] = useState({ correct: 0, wrong: 0 });
  const ai = useAiReady() === true;
  const w = words[wi];
  const steps = useMemo(() => (w ? stepsOf(w, ai) : []), [w, ai]);
  const step = steps[si];

  if (!data.ready) return <Note text="بخش مرور واژگان هنوز آماده نشده است." />;
  if (!data.signedIn) return <Note text="برای مرور واژگان وارد حساب شو." />;
  if (words.length === 0)
    return (
      <Shell>
        <section className={`flex flex-col items-center gap-3 p-8 text-center ${CARD}`}>
          <span className="grid size-14 place-items-center rounded-full text-white" style={{ background: PURPLE }}><CheckG size={28} /></span>
          <p className="font-display text-[20px] font-extrabold text-[#1e1b4b]">{data.learnedCount ? "امروز مروری نمانده!" : "هنوز واژه‌ای برای مرور نداری"}</p>
          <p className="text-[14px] leading-7 text-[#6b6a80]">
            {data.learnedCount ? `${data.learnedCount} واژه در برنامه‌ی مرورت هست. هر واژه سر وقتش دوباره اینجا می‌آید.` : "وقتی درسی را تمام کنی، واژه‌هایش برای مرور اینجا می‌آیند."}
          </p>
          <Link href="/courses" className="rounded-full px-6 py-2.5 text-[14px] font-bold text-white" style={{ background: PURPLE }}>رفتن به دوره‌ها</Link>
        </section>
      </Shell>
    );

  if (!w) return <Finish words={words} ai={ai} />;

  async function nextStep(result?: boolean) {
    const s = result === undefined ? score : { correct: score.correct + (result ? 1 : 0), wrong: score.wrong + (result ? 0 : 1) };
    setScore(s);
    if (si < steps.length - 1) return setSi(si + 1);
  }
  async function finishWord(self: number) {
    void saveReviewResult(w.id, score.correct, score.wrong, self);
    setScore({ correct: 0, wrong: 0 });
    setSi(0);
    setWi(wi + 1);
  }

  return (
    <Shell>
      <ProgressCard left={`واژه ${wi + 1} از ${words.length}`} right={`${data.dueCount} واژه در صف مرور`} fraction={(wi + si / steps.length) / words.length} />
      <div key={`${w.id}-${step}`} className="animate-fade-up">
        {step === "learn" && <Learn w={w} onNext={() => nextStep()} />}
        {step === "meaning" && <Choice title="معنی این واژه چیست؟" prompt={w.ko} korean answer={w.content.fa} options={pick(w.content.fa, data.pool.map((p) => p.fa), w.id)} onDone={nextStep} />}
        {step === "recall" && <Recall w={w} onDone={nextStep} />}
        {step === "collocation" && <Collocation w={w} pool={data.pool.flatMap((p) => p.collocations)} onDone={nextStep} />}
        {step === "transform" && (
          <Choice title="جای خالی را کامل کن" prompt={w.content.transform.sentence_ko} korean hint={w.content.transform.sentence_fa} answer={w.content.transform.answer} options={shuffle(w.content.transform.options, w.id)} optionsKorean onDone={nextStep} />
        )}
        {step === "create" && <Create w={w} onNext={() => nextStep()} />}
        {step === "self" && <Self w={w} score={score} onPick={finishWord} />}
      </div>
    </Shell>
  );
}

function pick(answer: string, pool: string[], seed: string) {
  const wrong = shuffle([...new Set(pool.filter((x) => x && x !== answer))], seed).slice(0, 3);
  return shuffle([answer, ...wrong], seed + "o");
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 pb-12" dir="rtl">
      <PracticeHeader title="مرور واژگان" subtitle="یادآوری، ترکیب، جمله‌سازی" Icon={BookG} back="/home" backLabel="بازگشت" />
      {children}
    </div>
  );
}
function Note({ text }: { text: string }) {
  return (
    <Shell>
      <p className={`p-8 text-center text-[14px] text-[#6b6a80] ${CARD}`}>{text}</p>
    </Shell>
  );
}

function Say({ text }: { text: string }) {
  return (
    <button type="button" aria-label="شنیدن" onClick={() => speakKorean(text)} className="grid size-10 shrink-0 place-items-center rounded-full bg-[#f3eefc] text-[#8b4dff]">
      <SpeakerG size={20} />
    </button>
  );
}
const PrimaryBtn = ({ children, onClick, disabled }: { children: React.ReactNode; onClick: () => void; disabled?: boolean }) => (
  <button type="button" onClick={onClick} disabled={disabled} className="h-12 w-full rounded-full text-[15px] font-bold text-white transition active:scale-[0.98] disabled:opacity-40" style={{ background: PURPLE }}>
    {children}
  </button>
);

/* ---------- steps ---------- */

function Learn({ w, onNext }: { w: ReviewWord; onNext: () => void }) {
  const c = w.content;
  return (
    <section className={`flex flex-col gap-4 p-5 ${CARD}`}>
      <span className="w-fit rounded-full bg-[#fff4d6] px-3 py-1 text-[12px] font-bold text-[#8a6100]">واژه‌ی جدید</span>
      <div className="flex items-center gap-3" dir="ltr">
        <p lang="ko" className="font-display text-[34px] font-extrabold text-[#1e1b4b]">{w.ko}</p>
        <Say text={w.ko} />
        <span className="ms-auto text-[13px] text-[#6b6a80]">{c.pronunciation} {c.romanization && `· ${c.romanization}`}</span>
      </div>
      <p className="text-[18px] font-bold text-[#1e1b4b]">{c.fa} <span className="text-[13px] font-normal text-[#6b6a80]">{c.pos}</span></p>
      {c.forms.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {c.forms.map((f, i) => (
            <span key={i} className="rounded-full bg-[#f3eefc] px-3 py-1 text-[13px]"><span className="text-[#6b6a80]">{f.label}: </span><b lang="ko">{f.ko}</b></span>
          ))}
        </div>
      )}
      {c.examples.length > 0 && (
        <Block title="نمونه">
          {c.examples.map((e, i) => <Pair key={i} ko={e.ko} fa={e.fa} />)}
        </Block>
      )}
      {c.collocations.length > 0 && (
        <Block title="ترکیب‌های پرکاربرد">
          {c.collocations.map((x, i) => <Pair key={i} ko={x.ko} fa={x.fa} />)}
        </Block>
      )}
      {c.notes_fa && <p className="rounded-2xl bg-[#f3f7ff] p-3 text-[13.5px] leading-7">💡 {c.notes_fa}</p>}
      {c.mistake_fa && <p className="rounded-2xl bg-[#fff1f1] p-3 text-[13.5px] leading-7">⚠️ {c.mistake_fa}</p>}
      <PrimaryBtn onClick={onNext}>یاد گرفتم، برویم تمرین</PrimaryBtn>
    </section>
  );
}
function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-[13px] font-bold text-[#6b6a80]">{title}</p>
      {children}
    </div>
  );
}
function Pair({ ko, fa }: { ko: string; fa: string }) {
  return (
    <div className="flex items-start gap-2 rounded-2xl bg-[#faf8ff] p-3">
      <div className="min-w-0 flex-1">
        <p lang="ko" dir="ltr" className="text-start text-[16px] font-semibold text-[#1e1b4b]">{ko}</p>
        <p className="text-[13px] text-[#6b6a80]">{fa}</p>
      </div>
      <Say text={ko} />
    </div>
  );
}

function Choice({ title, prompt, hint, korean, answer, options, optionsKorean, onDone }: { title: string; prompt: string; hint?: string; korean?: boolean; answer: string; options: string[]; optionsKorean?: boolean; onDone: (ok: boolean) => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  const ok = picked === answer;
  return (
    <section className={`flex flex-col gap-4 p-5 ${CARD}`}>
      <p className="text-[14px] font-bold text-[#6b6a80]">{title}</p>
      <div className="flex items-center gap-3" dir="ltr">
        <p lang={korean ? "ko" : undefined} className="min-w-0 flex-1 text-start font-display text-[24px] font-extrabold text-[#1e1b4b]">{prompt}</p>
        {korean && <Say text={prompt.replace(/_+/g, " ")} />}
      </div>
      {hint && <p className="text-[13px] text-[#6b6a80]">{hint}</p>}
      <div className="grid gap-2">
        {options.map((o) => {
          const state = picked === null ? "" : o === answer ? "bg-[#e7f8ef] ring-[#38b27a]" : o === picked ? "bg-[#fdecec] ring-[#e25555]" : "opacity-60";
          return (
            <button key={o} type="button" disabled={picked !== null} onClick={() => setPicked(o)} lang={optionsKorean ? "ko" : undefined} className={`rounded-2xl bg-white px-4 py-3 text-start text-[15px] font-semibold ring-1 ring-[#efeaf8] transition ${state}`}>
              {o}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <>
          <p className={`text-[14px] font-bold ${ok ? "text-[#2a9d68]" : "text-[#d04545]"}`}>{ok ? "درست!" : `جواب درست: ${answer}`}</p>
          <PrimaryBtn onClick={() => onDone(ok)}>ادامه</PrimaryBtn>
        </>
      )}
    </section>
  );
}

function Recall({ w, onDone }: { w: ReviewWord; onDone: (ok: boolean) => void }) {
  const [text, setText] = useState("");
  const [checked, setChecked] = useState<boolean | null>(null);
  return (
    <section className={`flex flex-col gap-4 p-5 ${CARD}`}>
      <p className="text-[14px] font-bold text-[#6b6a80]">به کره‌ای بنویس</p>
      <p className="font-display text-[24px] font-extrabold text-[#1e1b4b]">{w.content.fa}</p>
      <input value={text} onChange={(e) => setText(e.target.value)} disabled={checked !== null} lang="ko" dir="ltr" placeholder="한국어로…" className="h-12 rounded-2xl bg-[#f6f3fd] px-4 text-[18px] outline-none" onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && text.trim() && setChecked(norm(text) === norm(w.ko))} />
      {checked === null ? (
        <div className="flex gap-2">
          <PrimaryBtn onClick={() => setChecked(norm(text) === norm(w.ko))} disabled={!text.trim()}>بررسی</PrimaryBtn>
          <button type="button" onClick={() => setChecked(false)} className="h-12 shrink-0 rounded-full px-4 text-[14px] text-[#6b6a80]">یادم نیست</button>
        </div>
      ) : (
        <>
          <p className={`flex items-center gap-2 text-[15px] font-bold ${checked ? "text-[#2a9d68]" : "text-[#d04545]"}`} dir="ltr">
            {checked ? <CheckG size={18} /> : <CrossG size={18} />} <span lang="ko">{w.ko}</span> <Say text={w.ko} />
          </p>
          <PrimaryBtn onClick={() => onDone(checked)}>ادامه</PrimaryBtn>
        </>
      )}
    </section>
  );
}

function Collocation({ w, pool, onDone }: { w: ReviewWord; pool: string[]; onDone: (ok: boolean) => void }) {
  const c = w.content.collocations[0];
  return <Choice title="کدام ترکیب این معنی را می‌دهد؟" prompt={c.fa} answer={c.ko} options={pick(c.ko, [...pool, ...w.content.collocations.slice(1).map((x) => x.ko)], w.id + "c")} optionsKorean onDone={onDone} />;
}

function useCoach() {
  const [busy, setBusy] = useState(false);
  const [fb, setFb] = useState<Feedback | null>(null);
  const [err, setErr] = useState<string | null>(null);
  async function check(target: string, text: string, situation: string) {
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/coach", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "write", context: "vocab", target, text, situation }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) setErr(res.status === 401 ? "برای بررسی با AI وارد حساب شو." : res.status === 429 ? "سهمیه‌ی امروز تمام شد." : res.status === 503 ? "AI هنوز فعال نشده." : "الان بررسی نشد؛ بعداً دوباره امتحان کن.");
      else setFb(d.feedback as Feedback);
    } catch {
      setErr("الان بررسی نشد؛ بعداً دوباره امتحان کن.");
    } finally {
      setBusy(false);
    }
  }
  return { busy, fb, err, check };
}
function FeedbackView({ fb }: { fb: Feedback }) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-[#faf8ff] p-4 text-[14px]">
      <p className="text-[20px] font-extrabold text-[#6a2fd6]">{fb.score}<span className="text-[12px] font-semibold text-[#6b6a80]"> / 100</span></p>
      {fb.summary && <p>{fb.summary}</p>}
      {fb.corrected && <p className="text-[13px] text-[#6b6a80]">صحیح: <b lang="ko" dir="ltr" className="text-[#1e1b4b]">{fb.corrected}</b></p>}
      {fb.issues.map((x, i) => <p key={i} className="rounded-xl bg-white px-3 py-2 text-[13px]"><span lang="ko" dir="ltr">{x.said} → <b>{x.should}</b></span><br />{x.tip}</p>)}
      {fb.next && <p className="text-[13px]"><b>قدم بعد:</b> {fb.next}</p>}
    </div>
  );
}

function Create({ w, onNext }: { w: ReviewWord; onNext: () => void }) {
  const [text, setText] = useState("");
  const coach = useCoach();
  const task = w.content.create_prompt_fa || `یک جمله با «${w.ko}» بنویس.`;
  return (
    <section className={`flex flex-col gap-4 p-5 ${CARD}`}>
      <p className="flex items-center gap-2 text-[14px] font-bold text-[#6b6a80]"><PencilG size={18} /> جمله‌ی خودت را بساز</p>
      <p className="text-[16px] font-bold text-[#1e1b4b]">{task}</p>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} lang="ko" dir="ltr" placeholder="한국어로 문장을 써 보세요…" className="rounded-2xl bg-[#f6f3fd] p-4 text-[16px] outline-none" />
      {coach.fb && <FeedbackView fb={coach.fb} />}
      {coach.err && <p className="text-[13px] text-[#d04545]">{coach.err}</p>}
      {!coach.fb && <PrimaryBtn onClick={() => coach.check(w.ko, text, task)} disabled={!text.trim() || coach.busy}>{coach.busy ? "در حال بررسی…" : "بررسی با AI"}</PrimaryBtn>}
      <button type="button" onClick={onNext} className="text-[14px] font-semibold text-[#6a2fd6]">{coach.fb ? "ادامه" : "رد شدن از این مرحله"}</button>
    </section>
  );
}

function Self({ w, score, onPick }: { w: ReviewWord; score: { correct: number; wrong: number }; onPick: (n: number) => void }) {
  return (
    <section className={`flex flex-col gap-3 p-5 ${CARD}`}>
      <p className="text-[14px] font-bold text-[#6b6a80]">«<span lang="ko">{w.ko}</span>» را چقدر بلدی؟</p>
      <p className="text-[13px] text-[#6b6a80]">در این مرور: {score.correct} درست · {score.wrong} اشتباه</p>
      {SELF.map((label, i) => (
        <button key={i} type="button" onClick={() => onPick(i)} className="rounded-2xl bg-white px-4 py-3 text-start text-[15px] font-semibold ring-1 ring-[#efeaf8] transition active:scale-[0.98]">
          {label}
        </button>
      ))}
      <p className="text-[12px] text-[#a6a3b8]">این فقط برای تنظیم زمان مرور بعدی است، نه آزمون.</p>
    </section>
  );
}

/* ---------- end of session: writing + speaking mission ---------- */

function Finish({ words, ai }: { words: ReviewWord[]; ai: boolean }) {
  const list = words.map((w) => w.ko).join("، ");
  const [text, setText] = useState("");
  const coach = useCoach();
  const task = `یک متن کوتاه (۴ تا ۶ جمله) درباره‌ی روزت بنویس و ${words.length > 1 ? `دست‌کم ${Math.min(3, words.length).toLocaleString("fa-IR")} تا از این واژه‌ها را` : "این واژه را"} به کار ببر: ${list}`;
  const topic = `Daily life — practise these words: ${words.map((w) => w.ko).join(", ")}`;
  return (
    <Shell>
      <section className={`flex flex-col items-center gap-2 p-6 text-center ${CARD}`}>
        <span className="grid size-14 place-items-center rounded-full text-white" style={{ background: PURPLE }}><CheckG size={28} /></span>
        <p className="font-display text-[20px] font-extrabold text-[#1e1b4b]">مرور امروز تمام شد!</p>
        <p className="text-[14px] text-[#6b6a80]">{words.length} واژه مرور شد. هر کدام سر وقتش دوباره برمی‌گردد.</p>
      </section>

      {ai && (
      <>
      <section className={`flex flex-col gap-3 p-5 ${CARD}`}>
        <p className="flex items-center gap-2 text-[15px] font-bold text-[#1e1b4b]"><PencilG size={18} /> نوشتن (اختیاری)</p>
        <p className="text-[14px] leading-7 text-[#6b6a80]">{task}</p>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} lang="ko" dir="ltr" className="rounded-2xl bg-[#f6f3fd] p-4 text-[16px] outline-none" />
        {coach.fb && <FeedbackView fb={coach.fb} />}
        {coach.err && <p className="text-[13px] text-[#d04545]">{coach.err}</p>}
        {!coach.fb && <PrimaryBtn onClick={() => coach.check(list, text, task)} disabled={!text.trim() || coach.busy}>{coach.busy ? "در حال بررسی…" : "بررسی با AI"}</PrimaryBtn>}
      </section>

      <section className={`flex flex-col gap-3 p-5 ${CARD}`}>
        <p className="flex items-center gap-2 text-[15px] font-bold text-[#1e1b4b]"><ChatG size={18} /> مأموریت مکالمه (اختیاری)</p>
        <p className="text-[14px] leading-7 text-[#6b6a80]">با AI درباره‌ی روزت گفتگو کن و سعی کن این واژه‌ها را به کار ببری: <span lang="ko">{list}</span></p>
        <Link href={`/ai-hub/chat?talk=${encodeURIComponent(topic)}`} className="grid h-12 place-items-center rounded-full text-[15px] font-bold text-white" style={{ background: PURPLE }}>شروع مکالمه</Link>
      </section>
      </>
      )}
    </Shell>
  );
}
