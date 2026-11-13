"use client";

import { AiCoach } from "@/components/ai-practice/AiCoach";
import { useSpeechHeard } from "@/components/ai-practice/useSpeechHeard";
import { useEffect, useRef, useState } from "react";
import { CARD, CheckG, ChatG, Empty, LessonPicker, MicG, PlayG, PracticeBanner, PracticeHeader, PrevNext, ProgressCard, PURPLE, ReplayG, SpeakerG, speakKorean, DemoNote } from "@/components/ai-practice/kit";
import { useI18n } from "@/lib/i18n/client";
import { formatNumber } from "@/lib/i18n/config";
import { saveModeProgress } from "@/lib/ai-modes/actions";
import type { SpeakData } from "@/lib/ai-modes/types";

const COPY = {
  fa: { title: "Speaking", subtitle: "تمرین صحبت‌کردن", bannerTitle: "تمرین صحبت‌کردن", bannerBody: "به موقعیت فکر کنید، با صدای بلند جواب بدهید و بعد با نمونه مقایسه کنید.", of: "{n} از {total}", topic: "موضوع {n}", say: "با صدای بلند به کره‌ای بگو", hint: "میکروفون را بزن و جواب بده", recording: "در حال ضبط… برای پایان دوباره بزن", replay: "شنیدن صدای من", show: "نمایش جواب نمونه", sample: "جواب نمونه", listen: "شنیدن نمونه", done: "انجام دادم", doneOn: "انجام شد", next: "موقعیت بعدی", prev: "قبلی", empty: "هنوز موضوعی منتشر نشده. به‌زودی سر بزن.", notReady: "جدول‌های این بخش هنوز ساخته نشده‌اند.", micDenied: "دسترسی به میکروفون داده نشد.", noVoice: "مرورگر صدای کره‌ای ندارد.", steps: ["بگو", "مقایسه", "تمام"], back: "بازگشت به هوش مصنوعی" },
  en: { title: "Speaking", subtitle: "Practise speaking", bannerTitle: "Speaking practice", bannerBody: "Think about the situation, answer out loud, then compare with the model answer.", of: "{n} of {total}", topic: "Topic {n}", say: "Say this in Korean, out loud", hint: "Tap the microphone and answer", recording: "Recording… tap again to stop", replay: "Hear my voice", show: "Show model answer", sample: "Model answer", listen: "Hear the model", done: "I did it", doneOn: "Done", next: "Next situation", prev: "Previous", empty: "No topic published yet. Check back soon.", notReady: "This section's tables aren't set up yet.", micDenied: "Microphone access was denied.", noVoice: "This browser has no Korean voice.", steps: ["Say", "Compare", "Done"], back: "Back to AI Hub" },
} as const;

/** `embedded`: inside a lesson conversation, which has its own header, lesson picker and banner. */
export function SpeakingView({ data, embedded = false }: { data: SpeakData; embedded?: boolean }) {
  const { locale } = useI18n();
  const c = locale === "en" ? COPY.en : COPY.fa;
  const topic = data.topic;
  const prompts = topic?.prompts ?? [];
  const [index, setIndex] = useState(0);
  const [recs, setRecs] = useState<Record<string, string>>({});
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const [done, setDone] = useState<Record<string, boolean>>(() => Object.fromEntries(Object.entries(data.done).map(([k, v]) => [k, v.done])));
  const [recording, setRecording] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const sr = useSpeechHeard();
  const chunks = useRef<Blob[]>([]);
  const nf = (n: number) => formatNumber(n, locale);

  const p = prompts[Math.min(index, Math.max(0, prompts.length - 1))];
  useEffect(() => () => recorder.current?.stop(), []);

  async function toggleRecord() {
    if (!p) return;
    if (recording) {
      recorder.current?.stop();
      sr.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunks.current = [];
      rec.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      const id = p.id;
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecs((r) => ({ ...r, [id]: URL.createObjectURL(new Blob(chunks.current, { type: rec.mimeType || "audio/webm" })) }));
      };
      rec.start();
      sr.start();
      recorder.current = rec;
      setRecording(true);
      setNotice(null);
    } catch {
      setNotice(c.micDenied);
    }
  }
  function move(i: number) {
    sr.reset();
    if (recording) {
      recorder.current?.stop();
      setRecording(false);
    }
    window.speechSynthesis?.cancel();
    setNotice(null);
    setIndex(Math.max(0, Math.min(prompts.length - 1, i)));
  }
  function markDone() {
    if (!p) return;
    setDone((d) => ({ ...d, [p.id]: true }));
    if (data.signedIn && !data.demo) void saveModeProgress("speak", p.id, true, null);
  }

  if (!data.ready || !topic || prompts.length === 0)
    return (
      <div className="mx-auto flex w-full max-w-md flex-col gap-4 pb-10">
        <Empty text={data.ready ? c.empty : c.notReady} />
      </div>
    );
  const label = locale === "en" ? topic.title : topic.title_fa || topic.title;
  const has = !!recs[p.id];
  const reveal = !!shown[p.id];
  const isDone = !!done[p.id];
  const doneCount = prompts.filter((x) => done[x.id]).length;
  const stepOn = [has, reveal, isDone];

  return (
    <div className={`mx-auto flex w-full max-w-md flex-col gap-4 ${embedded ? "" : "pb-10"}`}>
      {!embedded && (
        <>
          <PracticeHeader title={c.title} subtitle={c.subtitle} Icon={MicG} back="/ai-hub/speak" backLabel={c.back} />
          <LessonPicker items={data.topics.map((t) => ({ id: t.id, label: locale === "en" ? t.title : t.title_fa || t.title }))} activeId={topic.id} base="/ai-hub/speak/lesson" />
          {data.demo && <DemoNote locale={locale} />}
          <PracticeBanner title={c.bannerTitle} body={c.bannerBody} image={topic.banner_url} Icon={ChatG} />
        </>
      )}
      <ProgressCard left={c.of.replace("{n}", nf(index + 1)).replace("{total}", nf(prompts.length))} right={`${c.topic.replace("{n}", nf(topic.topic_no))} : ${label}`} fraction={doneCount / prompts.length} />

      <section className={`flex flex-col items-center gap-3 px-5 py-6 text-center ${CARD} rounded-[26px]`}>
        <p className="text-[12.5px] font-semibold text-[#8b4dff]">{c.say}</p>
        <p className="font-display text-[21px] leading-9 font-extrabold text-[#1e1b4b]" dir="auto">
          {p.prompt_fa}
        </p>
        {p.prompt_ko && (
          <p lang="ko" dir="ltr" className="text-[16px] text-[#6b6a80]">
            {p.prompt_ko}
          </p>
        )}
      </section>

      <section className="flex flex-col items-center gap-3">
        <div className="grid w-full grid-cols-3 items-center gap-3">
          <button type="button" onClick={() => has && new Audio(recs[p.id]).play().catch(() => {})} disabled={!has} className={`flex flex-col items-center gap-1.5 rounded-[22px] bg-white py-4 text-[13px] font-semibold text-[#1e1b4b] ring-1 ring-[#efeaf8] shadow-[0_10px_22px_-14px_rgba(76,45,160,0.4)] active:scale-95 disabled:opacity-40`}>
            <span className="text-[#8b4dff]">
              <ReplayG size={22} />
            </span>
            {c.replay}
          </button>
          <div className="flex justify-center">
            <button type="button" onClick={toggleRecord} aria-pressed={recording} aria-label={recording ? c.recording : c.hint} className={`grid size-24 place-items-center rounded-full text-white shadow-[0_0_0_10px_rgba(155,92,255,0.12),0_16px_30px_-10px_rgba(106,47,214,0.75)] transition active:scale-95 ${recording ? "animate-pulse" : ""}`} style={{ background: PURPLE }}>
              <MicG size={36} />
            </button>
          </div>
          <button type="button" onClick={() => setShown((s) => ({ ...s, [p.id]: true }))} className="flex flex-col items-center gap-1.5 rounded-[22px] bg-white py-4 text-[13px] font-semibold text-[#1e1b4b] ring-1 ring-[#efeaf8] shadow-[0_10px_22px_-14px_rgba(76,45,160,0.4)] active:scale-95">
            <span className="grid size-7 place-items-center rounded-full bg-[#f3eefc] text-[#8b4dff]">
              <PlayG size={14} />
            </span>
            {c.show}
          </button>
        </div>
        <p className="text-[13.5px] font-semibold text-[#6b6a80]">{recording ? c.recording : c.hint}</p>
        {notice && <p className="text-[12.5px] text-[#dc2626]">{notice}</p>}
      </section>

      <AiCoach key={p.id} context="speak" target={p.sample_ko} situation={p.prompt_fa} heard={sr.text} speechSupported={sr.supported} signedIn={data.signedIn} hasRecording={has} />

      {reveal && (
        <section className={`flex flex-col items-center gap-2.5 p-5 text-center ${CARD} bg-[#f6f1ff]`}>
          <p className="text-[12.5px] font-bold text-[#8b4dff]">{c.sample}</p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label={c.listen}
              onClick={() => !speakKorean(p.sample_ko) && setNotice(c.noVoice)}
              className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-[#6a2fd6] shadow"
            >
              <SpeakerG size={20} />
            </button>
            <p lang="ko" dir="ltr" className="font-display text-[21px] leading-tight font-extrabold text-[#1e1b4b]">
              {p.sample_ko}
            </p>
          </div>
          {p.romanization && (
            <p dir="ltr" className="text-[13.5px] text-[#6b6a80]">
              [ {p.romanization} ]
            </p>
          )}
          {p.sample_fa && <p className="rounded-full bg-white px-4 py-1.5 text-[14px] font-semibold text-[#4b2fa0]">{p.sample_fa}</p>}
        </section>
      )}

      <button type="button" onClick={markDone} disabled={isDone} className={`flex h-12 items-center justify-center gap-2 rounded-full text-[15px] font-bold ${isDone ? "bg-[#dcfce7] text-[#15803d]" : "bg-white text-[#1e1b4b] ring-1 ring-[#efeaf8]"}`}>
        {isDone && <CheckG size={18} />}
        {isDone ? c.doneOn : c.done}
      </button>

      <section className={`grid grid-cols-3 gap-1 px-3 py-4 ${CARD}`}>
        {c.steps.map((label, i) => (
          <div key={label} className="flex flex-col items-center gap-1.5 text-[12.5px] font-semibold text-[#1e1b4b]">
            <span className={`grid size-6 place-items-center rounded-full ${stepOn[i] ? "bg-[#22c55e] text-white" : "border-2 border-[#d6d0e8] bg-white"}`}>{stepOn[i] && <CheckG size={13} />}</span>
            {label}
          </div>
        ))}
      </section>

      <PrevNext onPrev={() => move(index - 1)} onNext={() => move(index + 1)} prevDisabled={index === 0} nextDisabled={index >= prompts.length - 1} prev={c.prev} next={c.next} />
    </div>
  );
}
