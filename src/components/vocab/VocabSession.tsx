"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { speakKorean } from "@/components/ai-practice/kit";
import { useAiReady } from "@/components/ai-practice/useAiReady";
import { saveReviewResult, setVocabStar } from "@/lib/vocab/actions";
import type { ReviewWord, SessionData } from "@/lib/vocab/types";
import { fa, GLASS, GRAD, I, INK, PrimaryBtn, Ring, RoundBtn, Say, SessionBar, SOFT, TILE, VocabScreen, WordPicture } from "./ui";
import { WritingPad } from "./WritingPad";
import { VIcon, VSound, useVocabLanguage } from "./ApprovedVocabUI";

type Kind = "flash" | "meaning" | "listen" | "recall" | "write" | "collocation" | "build" | "transform" | "create" | "self";
type Card = { kind: Kind; w: ReviewWord; last: boolean };
type Pool = SessionData["pool"];
type Feedback = { score: number; summary: string; corrected: string; issues: { said: string; should: string; tip: string }[]; next: string };

const TITLE: Record<Kind, string> = {
  flash: "مرور لغات",
  meaning: "انتخاب معنی",
  listen: "تمرین شنیداری",
  recall: "یادآوری لغت",
  write: "نوشتن کلمه",
  collocation: "کالوکیشن‌ها",
  build: "تمرین جمله‌سازی",
  transform: "کامل کردن جمله",
  create: "جمله‌ی خودت",
  self: "چقدر بلدی؟",
};
const SELF = ["فقط می‌شناسمش", "معنی‌اش را بلدم", "در جمله استفاده می‌کنم", "در مکالمه استفاده می‌کنم"];
const norm = (s: string) => s.replace(/[\s.,!?·~"'()[\]-]/g, "");

function seeded(seed: string) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) / 4294967296);
}
function shuffle<T>(a: T[], seed: string): T[] {
  const r = seeded(seed);
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
function choices(answer: string, others: string[], seed: string, n = 4) {
  return shuffle([answer, ...shuffle([...new Set(others.filter((x) => x && x !== answer))], seed).slice(0, n - 1)], seed + "!");
}

/** Which exercises a word gets: new words are introduced and written; known words are recalled and used in sentences. */
function plan(w: ReviewWord, ai: boolean): Kind[] {
  const c = w.content;
  const hasBuild = c.examples.some((e) => e.ko.trim().split(/\s+/).length >= 2);
  const usage: Kind[] = [...(c.collocations.length ? (["collocation"] as Kind[]) : []), ...(hasBuild ? (["build"] as Kind[]) : []), ...(c.transform.sentence_ko && c.transform.options.length > 1 ? (["transform"] as Kind[]) : [])];
  if (w.isNew) return ["flash", "meaning", "listen", "write", ...(hasBuild ? (["build"] as Kind[]) : usage.slice(0, 1)), "self"];
  return ["flash", w.box % 2 ? "listen" : "meaning", "recall", ...(usage.length ? [usage[w.box % usage.length]] : []), ...(ai && w.box >= 2 ? (["create"] as Kind[]) : []), "self"];
}

export function VocabSession({ data }: { data: SessionData }) {
  const router = useRouter();
  const ai = useAiReady() === true;
  const cards = useMemo<Card[]>(() => data.words.flatMap((w) => plan(w, ai).map((kind, i, all) => ({ kind, w, last: i === all.length - 1 }))), [data.words, ai]);
  const [at, setAt] = useState(0);
  const [score, setScore] = useState<Record<string, { c: number; x: number }>>({});
  const [stars, setStars] = useState<Record<string, boolean>>(() => Object.fromEntries(data.words.map((w) => [w.id, w.starred])));
  const close = () => router.push("/vocab");

  if (!data.signedIn) return <Empty text="برای مرور لغات وارد حساب شو." />;
  if (data.words.length === 0) return <Empty text={data.mode === "saved" ? "هنوز لغتی ذخیره نکرده‌ای. روی ستاره‌ی هر لغت بزن." : data.mode === "hard" ? "فعلاً لغت دشواری نداری. آفرین!" : "امروز مروری نمانده. هر لغت سر وقتش برمی‌گردد."} />;

  const card = cards[at];
  if (!card) {
    const c = Object.values(score).reduce((s, v) => s + v.c, 0);
    const x = Object.values(score).reduce((s, v) => s + v.x, 0);
    return <Finish words={data.words} correct={c} wrong={x} ai={ai} />;
  }
  const w = card.w;
  const mark = (ok: boolean) => setScore((s) => ({ ...s, [w.id]: { c: (s[w.id]?.c ?? 0) + (ok ? 1 : 0), x: (s[w.id]?.x ?? 0) + (ok ? 0 : 1) } }));
  const next = (ok?: boolean) => {
    if (ok !== undefined) mark(ok);
    setAt(at + 1);
  };
  const star = () => {
    const on = !stars[w.id];
    setStars((s) => ({ ...s, [w.id]: on }));
    void setVocabStar(w.id, on);
  };
  const others = data.pool.filter((p) => p.ko !== w.ko);

  return (
    <VocabScreen>
      <SessionBar title={TITLE[card.kind]} n={at + 1} total={cards.length} onClose={close} />
      <div key={at} className="flex flex-col gap-3">
        {card.kind === "flash" && <Flash w={w} starred={!!stars[w.id]} onStar={star} onPrev={at > 0 ? () => setAt(at - 1) : undefined} onNext={() => next()} />}
        {card.kind === "meaning" && <Meaning w={w} pool={others} onDone={next} />}
        {card.kind === "listen" && <Listen w={w} pool={others} onDone={next} />}
        {card.kind === "recall" && <Recall w={w} onDone={next} />}
        {card.kind === "write" && <Write w={w} onNext={() => next()} />}
        {card.kind === "collocation" && <Collocation w={w} pool={others} onDone={next} />}
        {card.kind === "build" && <Build w={w} starred={!!stars[w.id]} onStar={star} onPrev={() => setAt(Math.max(0, at - 1))} onDone={next} />}
        {card.kind === "transform" && <Transform w={w} onDone={next} />}
        {card.kind === "create" && <Create w={w} onNext={() => next()} />}
        {card.kind === "self" && (
          <Self
            w={w}
            score={score[w.id] ?? { c: 0, x: 0 }}
            onPick={(lvl) => {
              const s = score[w.id] ?? { c: 0, x: 0 };
              void saveReviewResult(w.id, s.c, s.x, lvl);
              next();
            }}
          />
        )}
      </div>
    </VocabScreen>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <VocabScreen>
      <div className="flex items-center"><RoundBtn href="/vocab" label="بازگشت"><I.back size={20} /></RoundBtn></div>
      <section className={`flex flex-col items-center gap-3 p-8 text-center ${GLASS}`}>
        <span className={`grid size-14 place-items-center rounded-full text-white ${GRAD}`}><I.check size={28} /></span>
        <p className={`text-[15px] leading-7 ${INK}`}>{text}</p>
        <Link href="/vocab" className={`rounded-full px-6 py-2.5 text-[14px] font-bold text-white ${GRAD}`}>بازگشت به مرور لغات</Link>
      </section>
    </VocabScreen>
  );
}

/* ---------- exercises ---------- */

function Flash({ w, starred, onStar, onPrev, onNext }: { w: ReviewWord; starred: boolean; onStar: () => void; onPrev?: () => void; onNext: () => void }) {
  const c=w.content; const [back,setBack]=useState(w.isNew); const {t}=useVocabLanguage();
  return <>
    <article className="vr-card vr-flash">
      <div className="vr-flashbar"><span className="vr-tag">{c.level||t("واژه","Word")}</span><button type="button" className="vr-circle" aria-label={t("ذخیره","Save")} aria-pressed={starred} onClick={onStar} style={{color:starred?"#d4a25f":"#a080c9"}}><VIcon name="star"/></button></div>
      <div><div className="vr-bigword"><b lang="ko">{w.ko}</b><VSound word={w.ko}/></div>{c.pronunciation&&<span className="vr-pron" lang="ko">{c.pronunciation}</span>}</div>
      {c.image_url&&<WordPicture src={c.image_url} className="aspect-video w-full"/>}
      {back?<><div className="vr-heromeaning"><span lang="ko">{c.pos}</span><strong dir="auto">{c.fa}</strong></div>{c.forms.length>0&&<div className="vr-tokens">{c.forms.map((f,i)=><span key={i} className="vr-token">{f.label}: <b lang="ko">{f.ko}</b></span>)}</div>}</>:<p className="vr-instruction">{t("معنی را به خاطر بیاور، بعد کارت را برگردان.","Recall the meaning, then flip the card.")}</p>}
    </article>
    <div className="vr-flash-control"><button type="button" className="vr-circle" aria-label={t("قبلی","Previous")} disabled={!onPrev} onClick={onPrev}><VIcon name="back"/></button><button type="button" className="vr-flip" aria-label={t("برگرداندن کارت","Flip card")} onClick={()=>setBack(!back)}><VIcon name="flip"/></button><button type="button" className="vr-circle" aria-label={t("بعدی","Next")} onClick={onNext}><VIcon name="next"/></button></div>
  </>;
}

function Options({ answer, options, korean, onDone }: { answer: string; options: string[]; korean?: boolean; grid?: boolean; onDone: (ok: boolean) => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <>
      <div className="vr-options">
        {options.map((o) => {
          const right = picked !== null && o === answer;
          const wrong = picked === o && o !== answer;
          return (
            <button
              key={o}
              type="button"
              disabled={picked !== null}
              onClick={() => setPicked(o)}
              lang={korean ? "ko" : undefined}
              className={right ? "correct" : wrong ? "wrong" : ""}
            >
              {o}

            </button>
          );
        })}
      </div>
      {picked !== null && (
        <>
          <p className="vr-feedback">{picked === answer ? "درست است!" : `پاسخ درست: ${answer}`}</p>
          <PrimaryBtn onClick={() => onDone(picked === answer)}>ادامه <I.next size={18} /></PrimaryBtn>
        </>
      )}
    </>
  );
}

function Meaning({ w, pool, onDone }: { w: ReviewWord; pool: Pool; onDone: (ok: boolean) => void }) {
  const opts=useMemo(()=>choices(w.content.fa,pool.map(p=>p.fa),w.id+"m"),[w,pool]); const {t}=useVocabLanguage();
  return <section className="vr-card vr-q"><div className="vr-bigword"><b lang="ko">{w.ko}</b><VSound word={w.ko}/></div><h3>{t("معنی درست را انتخاب کن","Choose the correct meaning")}</h3><Options answer={w.content.fa} options={opts} onDone={onDone}/></section>;
}
function Listen({ w,pool,onDone }: {w:ReviewWord;pool:Pool;onDone:(ok:boolean)=>void}) {
  const opts=useMemo(()=>choices(w.ko,pool.map(p=>p.ko),w.id+"l"),[w,pool]);const {t}=useVocabLanguage();
  return <section className="vr-card vr-q"><div className="vr-flash-control" style={{margin:"10px 0 14px"}}><VSound word={w.ko}/></div><h3>{t("صدای پخش‌شده مربوط به کدام واژه است؟","Which word did you hear?")}</h3><Options answer={w.ko} options={opts} korean onDone={onDone}/></section>;
}

function Recall({ w, onDone }: { w: ReviewWord; onDone: (ok: boolean) => void }) {
  const [text, setText] = useState("");
  const [ok, setOk] = useState<boolean | null>(null);
  const check = () => setOk(norm(text) === norm(w.ko));
  return (
    <section className={`flex flex-col gap-4 p-5 ${GLASS}`}>
      <p className={`text-center text-[14px] ${SOFT}`}>این لغت را به کره‌ای بنویس</p>
      <p className={`text-center text-[26px] font-extrabold ${INK}`}>{w.content.fa}</p>
      <input value={text} onChange={(e) => setText(e.target.value)} disabled={ok !== null} lang="ko" dir="ltr" placeholder="한국어로…" className="h-14 rounded-full bg-white px-5 text-center text-[22px] ring-1 ring-[#e6e1f7] outline-none focus:ring-2 focus:ring-[#8b5cf6]" onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && text.trim() && check()} />
      {ok === null ? (
        <>
          <PrimaryBtn onClick={check} disabled={!text.trim()}>بررسی</PrimaryBtn>
          <button type="button" onClick={() => setOk(false)} className={`text-[14px] ${SOFT}`}>یادم نیست</button>
        </>
      ) : (
        <>
          <div className={`flex items-center justify-center gap-3 rounded-full px-4 py-3 ${ok ? "bg-[#dcfce7] text-[#15803d]" : "bg-[#fdecec] text-[#c0392b]"}`} dir="ltr">
            <span lang="ko" className="text-[22px] font-bold">{w.ko}</span>
            <Say text={w.ko} size={34} />
          </div>
          <PrimaryBtn onClick={() => onDone(ok)}>ادامه <I.next size={18} /></PrimaryBtn>
        </>
      )}
    </section>
  );
}

function Write({ w, onNext }: { w: ReviewWord; onNext: () => void }) {
  return (
    <section className={`flex flex-col gap-4 p-5 ${GLASS}`}>
      <div className="flex items-center justify-center gap-3" dir="ltr">
        <p lang="ko" className={`font-display text-[44px] font-black ${INK}`}>{w.ko}</p>
        <Say text={w.ko} />
      </div>
      <p className={`-mt-2 text-center text-[16px] ${INK}`}>{w.content.fa}</p>
      <WritingPad word={w.ko} />
      <PrimaryBtn onClick={onNext}>نوشتم، بعدی <I.next size={18} /></PrimaryBtn>
    </section>
  );
}

function Collocation({ w, pool, onDone }: { w: ReviewWord; pool: Pool; onDone: (ok: boolean) => void }) {
  const c = w.content.collocations[w.box % w.content.collocations.length];
  const opts = useMemo(() => choices(c.ko, [...pool.flatMap((p) => p.collocations), ...w.content.collocations.map((x) => x.ko)], w.id + "c"), [c, pool, w]);
  return (
    <section className={`flex flex-col gap-4 p-5 ${GLASS}`}>
      <p className={`text-center text-[14px] ${SOFT}`}>کدام ترکیب این معنی را می‌دهد؟</p>
      <p className={`text-center text-[22px] font-extrabold ${INK}`}>{c.fa}</p>
      <Options answer={c.ko} options={opts} korean onDone={onDone} />
    </section>
  );
}

function Transform({ w, onDone }: { w: ReviewWord; onDone: (ok: boolean) => void }) {
  const t = w.content.transform;
  const opts = useMemo(() => shuffle(t.options, w.id + "t"), [t, w]);
  return (
    <section className={`flex flex-col gap-4 p-5 ${GLASS}`}>
      <p className={`text-center text-[14px] ${SOFT}`}>جای خالی را کامل کن</p>
      <div className="flex items-center justify-center gap-3" dir="ltr">
        <p lang="ko" className={`text-[24px] font-extrabold ${INK}`}>{t.sentence_ko}</p>
      </div>
      {t.sentence_fa && <p className={`text-center text-[14px] ${SOFT}`}>{t.sentence_fa}</p>}
      <Options answer={t.answer} options={opts} korean grid onDone={onDone} />
    </section>
  );
}

/** Put the words of an example sentence in order (reference "تمرین جمله‌سازی"). */
function Build({ w, starred, onStar, onPrev, onDone }: { w: ReviewWord; starred: boolean; onStar: () => void; onPrev: () => void; onDone: (ok: boolean) => void }) {
  const ex = w.content.examples.find((e) => e.ko.trim().split(/\s+/).length >= 2) ?? w.content.examples[0];
  const tokens = useMemo(() => {
    const t = ex.ko.trim().replace(/([.?!])$/, " $1").split(/\s+/);
    return t.map((x, i) => ({ id: i, x }));
  }, [ex]);
  const tiles = useMemo(() => shuffle(tokens, w.id + "b"), [tokens, w]);
  const [chosen, setChosen] = useState<number[]>([]);
  const [showFa, setShowFa] = useState(true);
  const built = chosen.map((i) => tokens[i].x);
  const done = chosen.length === tokens.length;
  const ok = done && norm(built.join("")) === norm(ex.ko);
  const shown = built.join(" ").replace(/ ([.?!])$/, "$1");
  return (
    <>
      <section className={`flex flex-col gap-4 p-5 ${GLASS}`}>
        <p className={`flex items-center gap-2 text-[14px] ${INK}`}><span className="text-[#8b5cf6]"><I.pencil size={18} /></span> با کلمات داده‌شده یک جمله صحیح بسازید.</p>
        <div className="flex flex-wrap justify-center gap-2" dir="ltr">
          {tiles.map((t) => {
            const used = chosen.includes(t.id);
            return (
              <button key={t.id} type="button" disabled={used || done} onClick={() => setChosen([...chosen, t.id])} lang="ko" className={`min-w-14 rounded-[16px] px-4 py-3 text-[19px] font-semibold transition active:scale-95 ${used ? "opacity-30" : `bg-white ${INK} shadow-[0_8px_18px_-12px_rgba(76,52,170,0.6)] ring-1 ring-[#ece8fb]`}`}>
                {t.x}
              </button>
            );
          })}
        </div>
        <button type="button" onClick={() => !done && setChosen(chosen.slice(0, -1))} className={`flex min-h-16 items-center gap-3 rounded-[20px] border-2 border-dashed px-4 py-3 ${done ? (ok ? "border-[#86efac] bg-[#f0fdf4]" : "border-[#fca5a5] bg-[#fef2f2]") : "border-[#ddd6fe] bg-white/60"}`} dir="ltr">
          <span lang="ko" className={`flex-1 text-start text-[22px] font-bold ${INK}`}>{shown || " "}</span>
          {done && <span className={`grid size-8 place-items-center rounded-full text-white ${ok ? "bg-[#22c55e]" : "bg-[#ef4444]"}`}>{ok ? <I.check size={18} /> : <I.wrong size={18} />}</span>}
        </button>
        {done && !ok && <p className="text-center text-[14px] text-[#c0392b]" dir="ltr" lang="ko">{ex.ko}</p>}
        {showFa && ex.fa && <p className={`text-[14px] ${SOFT}`}>{ex.fa}</p>}
        <div className="flex justify-center gap-6">
          <button type="button" aria-label="شنیدن" onClick={() => speakKorean(ex.ko)} className={`grid size-12 place-items-center rounded-full bg-white text-[#1e1b4b] ring-1 ring-[#ece8fb]`}><I.speaker size={20} /></button>
          <button type="button" aria-label="ترجمه" aria-pressed={showFa} onClick={() => setShowFa(!showFa)} className="grid size-12 place-items-center rounded-full bg-white text-[13px] font-bold text-[#1e1b4b] ring-1 ring-[#ece8fb]">文A</button>
          <button type="button" aria-label="ذخیره" aria-pressed={starred} onClick={onStar} className={`grid size-12 place-items-center rounded-full bg-white ring-1 ring-[#ece8fb] ${starred ? "text-[#6d28d9]" : "text-[#1e1b4b]"}`}><I.bookmark size={20} filled={starred} /></button>
        </div>
      </section>
      {done && (
        <section className={`flex flex-col gap-2 p-4 ${TILE} bg-[#f3f0ff]`}>
          <p className={`flex items-center gap-2 text-[15px] font-bold ${INK}`}><span className="text-[#f59e0b]"><I.bulb size={20} /></span> نکته</p>
          <p className="text-[15px]" dir="ltr" lang="ko">{tokens.map((t) => t.x).filter((x) => !/^[.?!]$/.test(x)).join(" + ")}</p>
          {w.content.notes_fa && <p className={`text-[13px] leading-6 ${SOFT}`}>{w.content.notes_fa}</p>}
        </section>
      )}
      <div className="flex items-center gap-3">
        <RoundBtn tone="light" onClick={onPrev} label="قبلی"><I.back size={20} /></RoundBtn>
        <PrimaryBtn onClick={() => onDone(ok)} disabled={!done}>سؤال بعدی <I.next size={18} /></PrimaryBtn>
      </div>
    </>
  );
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
      if (!res.ok) setErr(res.status === 429 ? "سهمیه‌ی امروز تمام شد." : "الان بررسی نشد؛ بعداً دوباره امتحان کن.");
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
    <div className="flex flex-col gap-2 rounded-[20px] bg-[#f6f3ff] p-4 text-[14px]">
      <p className="text-[22px] font-extrabold text-[#6d28d9]">{fa(fb.score)}<span className={`text-[12px] font-semibold ${SOFT}`}> / ۱۰۰</span></p>
      {fb.summary && <p className={INK}>{fb.summary}</p>}
      {fb.corrected && <p className={`text-[13px] ${SOFT}`}>صحیح: <b lang="ko" dir="ltr" className={INK}>{fb.corrected}</b></p>}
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
    <section className={`flex flex-col gap-4 p-5 ${GLASS}`}>
      <p className={`text-[16px] font-bold leading-7 ${INK}`}>{task}</p>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} lang="ko" dir="ltr" placeholder="한국어로 문장을 써 보세요…" className="rounded-[20px] bg-white p-4 text-[18px] ring-1 ring-[#e6e1f7] outline-none focus:ring-2 focus:ring-[#8b5cf6]" />
      {coach.fb && <FeedbackView fb={coach.fb} />}
      {coach.err && <p className="text-[13px] text-[#dc2626]">{coach.err}</p>}
      {!coach.fb && <PrimaryBtn onClick={() => coach.check(w.ko, text, task)} disabled={!text.trim() || coach.busy}>{coach.busy ? "در حال بررسی…" : "بررسی با AI"}</PrimaryBtn>}
      <button type="button" onClick={onNext} className="text-[14px] font-semibold text-[#6d28d9]">{coach.fb ? "ادامه" : "رد شدن"}</button>
    </section>
  );
}

function Self({ w, score, onPick }: { w: ReviewWord; score: { c: number; x: number }; onPick: (n: number) => void }) {
  return (
    <section className={`flex flex-col gap-3 p-5 ${GLASS}`}>
      <div className="flex items-center justify-center gap-3" dir="ltr">
        <p lang="ko" className={`font-display text-[34px] font-black ${INK}`}>{w.ko}</p>
        <Say text={w.ko} size={36} />
      </div>
      <p className={`text-center text-[13px] ${SOFT}`}>در این مرور: {fa(score.c)} درست · {fa(score.x)} نادرست</p>
      {SELF.map((label, i) => (
        <button key={i} type="button" onClick={() => onPick(i)} className={`rounded-full bg-white/90 px-5 py-4 text-[16px] font-bold ring-1 ring-[#ece8fb] transition active:scale-[0.98] ${INK}`}>
          {label}
        </button>
      ))}
      <p className="text-center text-[12px] text-[#a6a3b8]">برای تنظیم زمان مرور بعدی است، نه آزمون.</p>
    </section>
  );
}

/* ---------- end ---------- */

function Medal() {
  return (
    <svg width="96" height="110" viewBox="0 0 96 110" aria-hidden="true">
      <path d="M30 62 20 104l18-9 10 15 6-44zM66 62l10 42-18-9-10 15-6-44z" fill="#7c3aed" />
      <circle cx="48" cy="44" r="38" fill="#fbbf24" />
      <circle cx="48" cy="44" r="30" fill="#fcd34d" stroke="#f59e0b" strokeWidth="3" />
      <path d="m34 45 10 10 19-21" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Finish({ words, correct, wrong, ai }: { words: ReviewWord[]; correct: number; wrong: number; ai: boolean }) {
  const total = correct + wrong;
  const pct = total ? Math.round((correct / total) * 100) : 100;
  const list = words.map((w) => w.ko).join("، ");
  const [text, setText] = useState("");
  const coach = useCoach();
  const task = `یک متن کوتاه (۴ تا ۶ جمله) درباره‌ی روزت بنویس و ${words.length > 1 ? `دست‌کم ${fa(Math.min(3, words.length))} تا از این لغت‌ها را` : "این لغت را"} به کار ببر: ${list}`;
  return (
    <VocabScreen>
      <div className="flex items-center"><RoundBtn href="/vocab" label="بستن"><I.close size={20} /></RoundBtn></div>
      <section className="relative flex flex-col items-center gap-2 text-center">
        {["#f472b6", "#a78bfa", "#fbbf24", "#60a5fa"].map((c, i) => (
          <span key={i} className="absolute h-3 w-1.5 rounded-full" style={{ background: c, top: `${10 + i * 14}%`, [i % 2 ? "left" : "right"]: `${12 + i * 5}%`, transform: `rotate(${i * 40 - 30}deg)` }} />
        ))}
        <Medal />
        <p className="vr-result-title font-display font-bold">مرور تکمیل شد!</p>
      </section>
      <section className={`flex items-center gap-4 p-5 ${GLASS}`}>
        <div className="min-w-0 flex-1">
          <p className={`text-[19px] font-extrabold ${INK}`}>نتیجه مرور</p>
          <p className={`text-[14px] ${SOFT}`}>{fa(correct)} از {fa(total)} پاسخ درست</p>
        </div>
        <Ring pct={pct} size={92} stroke={10} color="#22c55e">
          <span className={`text-[20px] font-extrabold ${INK}`}>{fa(pct)}٪</span>
        </Ring>
      </section>
      <section className={`grid grid-cols-3 p-4 [&>*+*]:border-s [&>*+*]:border-[#ece8fb] ${GLASS}`}>
        <Stat icon={<span className="text-[#8b5cf6]"><I.target size={28} /></span>} n={words.length} label="کل لغات" />
        <Stat icon={<span className="grid size-7 place-items-center rounded-full bg-[#22c55e] text-white"><I.check size={16} /></span>} n={correct} label="پاسخ درست" />
        <Stat icon={<span className="grid size-7 place-items-center rounded-full bg-[#ef4444] text-white"><I.wrong size={16} /></span>} n={wrong} label="پاسخ نادرست" />
      </section>
      <div className="grid grid-cols-2 gap-3">
        <Link href="/vocab" className={`flex h-14 items-center justify-center gap-2 rounded-full text-[15px] font-bold text-white ${GRAD}`}>ادامه یادگیری <I.next size={18} /></Link>
        <Link href="/vocab/review?mode=hard" className={`flex h-14 items-center justify-center gap-2 rounded-full bg-white text-[15px] font-bold ring-1 ring-[#ddd6fe] ${INK}`}><I.flip size={18} /> مرور لغات دشوار</Link>
      </div>

      {ai && (
        <>
          <section className={`flex flex-col gap-3 p-5 ${GLASS}`}>
            <p className={`flex items-center gap-2 text-[16px] font-bold ${INK}`}><span className="text-[#8b5cf6]"><I.pencil size={20} /></span> نوشتن (اختیاری)</p>
            <p className={`text-[14px] leading-7 ${SOFT}`}>{task}</p>
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} lang="ko" dir="ltr" className="rounded-[20px] bg-white p-4 text-[17px] ring-1 ring-[#e6e1f7] outline-none" />
            {coach.fb && <FeedbackView fb={coach.fb} />}
            {coach.err && <p className="text-[13px] text-[#dc2626]">{coach.err}</p>}
            {!coach.fb && <PrimaryBtn onClick={() => coach.check(list, text, task)} disabled={!text.trim() || coach.busy}>{coach.busy ? "در حال بررسی…" : "بررسی با AI"}</PrimaryBtn>}
          </section>
          <section className={`flex flex-col gap-3 p-5 ${GLASS}`}>
            <p className={`flex items-center gap-2 text-[16px] font-bold ${INK}`}><span className="text-[#8b5cf6]"><I.chat size={20} /></span> مأموریت مکالمه (اختیاری)</p>
            <p className={`text-[14px] leading-7 ${SOFT}`}>با AI گفتگو کن و سعی کن این لغت‌ها را به کار ببری: <span lang="ko">{list}</span></p>
            <Link href={`/ai-hub/speak/free?talk=${encodeURIComponent(`Daily life — practise these words: ${words.map((w) => w.ko).join(", ")}`)}`} className={`flex h-14 items-center justify-center rounded-full text-[16px] font-bold text-white ${GRAD}`}>شروع مکالمه</Link>
          </section>
        </>
      )}
    </VocabScreen>
  );
}

function Stat({ icon, n, label }: { icon: React.ReactNode; n: number; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      {icon}
      <span className={`text-[22px] font-extrabold ${INK}`}>{fa(n)}</span>
      <span className={`text-[12px] ${SOFT}`}>{label}</span>
    </div>
  );
}
