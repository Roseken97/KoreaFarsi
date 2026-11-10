"use client";

import { useCallback, useRef, useState } from "react";
import { BulbG, CARD, CheckG, CrossG, Empty, HeadG, LessonPicker, PlayG, PracticeBanner, PracticeHeader, PrevNext, ProgressCard, PURPLE, DemoNote } from "@/components/ai-practice/kit";
import { VideoPlayer } from "@/components/media/VideoPlayer";
import { useI18n } from "@/lib/i18n/client";
import { formatNumber } from "@/lib/i18n/config";
import { getListenVideoUrl, saveModeProgress } from "@/lib/ai-modes/actions";
import type { ListenData } from "@/lib/ai-modes/types";

const COPY = {
  fa: { title: "Listening", subtitle: "تمرین شنیدن و درک مطلب", bannerTitle: "تمرین شنیدن", bannerBody: "کلیپ را ببینید و به سؤال همان بخش جواب دهید.", of: "{n} از {total}", lesson: "درس {n}", play: "پخش این بخش", next: "سؤال بعدی", prev: "سؤال قبلی", finish: "پایان", right: "آفرین! درست بود.", wrong: "این بار نشد. جواب درست مشخص شده.", explain: "توضیح", result: "نتیجه: {score} از {total}", again: "از اول", empty: "هنوز درسی منتشر نشده. به‌زودی سر بزن.", notReady: "جدول‌های این بخش هنوز ساخته نشده‌اند.", signIn: "برای دیدن ویدیو وارد شو.", back: "بازگشت به هوش مصنوعی" },
  en: { title: "Listening", subtitle: "Listen and understand", bannerTitle: "Listening practice", bannerBody: "Watch the clip, then answer the question about that part.", of: "{n} of {total}", lesson: "Lesson {n}", play: "Play this part", next: "Next question", prev: "Previous", finish: "Finish", right: "Well done! That's right.", wrong: "Not this time. The right answer is marked.", explain: "Explanation", result: "Score: {score} of {total}", again: "Start over", empty: "No lesson published yet. Check back soon.", notReady: "This section's tables aren't set up yet.", signIn: "Sign in to watch the video.", back: "Back to AI Hub" },
} as const;

export function ListeningView({ data }: { data: ListenData }) {
  const { locale } = useI18n();
  const c = locale === "en" ? COPY.en : COPY.fa;
  const lesson = data.lesson;
  const qs = lesson?.questions ?? [];
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [finished, setFinished] = useState(false);
  const control = useRef<{ seek: (t: number) => void; play: () => void; pause: () => void } | null>(null);
  const stopAt = useRef<number | null>(null);
  const nf = (n: number) => formatNumber(n, locale);

  const q = qs[Math.min(index, Math.max(0, qs.length - 1))];
  const chosen = q ? picked[q.id] : undefined;
  const answered = chosen !== undefined;
  const score = qs.filter((x) => picked[x.id] === x.answer).length;

  const playPart = useCallback(() => {
    if (!q) return;
    control.current?.seek(q.start);
    control.current?.play();
    stopAt.current = q.end;
  }, [q]);
  const onTime = useCallback((t: number) => {
    if (stopAt.current !== null && t >= stopAt.current) {
      control.current?.pause();
      stopAt.current = null;
    }
  }, []);

  function choose(i: number) {
    if (!q || answered) return;
    const next = { ...picked, [q.id]: i };
    setPicked(next);
    if (data.signedIn && !data.demo) void saveModeProgress("listen", q.id, true, i === q.answer ? 1 : 0);
  }
  function move(i: number) {
    stopAt.current = null;
    control.current?.pause();
    setFinished(false);
    setIndex(Math.max(0, Math.min(qs.length - 1, i)));
  }

  if (!data.ready) return <Empty text={c.notReady} />;
  if (!lesson || qs.length === 0) return <Empty text={c.empty} />;
  const isLast = index >= qs.length - 1;
  const label = locale === "en" ? lesson.title : lesson.title_fa || lesson.title;

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 pb-10">
      <PracticeHeader title={c.title} subtitle={c.subtitle} Icon={HeadG} back="/ai-hub" backLabel={c.back} />
      <LessonPicker items={data.lessons.map((l) => ({ id: l.id, label: locale === "en" ? l.title : l.title_fa || l.title }))} activeId={lesson.id} base="/ai-hub/listen" />
      {data.demo && <DemoNote locale={locale} />}
      <PracticeBanner title={c.bannerTitle} body={c.bannerBody} image={lesson.banner_url} Icon={HeadG} />
      <ProgressCard left={c.of.replace("{n}", nf(index + 1)).replace("{total}", nf(qs.length))} right={`${c.lesson.replace("{n}", nf(lesson.lesson_no))} : ${label}`} fraction={Object.keys(picked).length / qs.length} />

      <section className={`overflow-hidden p-2 ${CARD} rounded-[26px]`}>
        <VideoPlayer
          loadSrc={() => getListenVideoUrl(lesson.id)}
          enabled={data.signedIn && !data.demo}
          poster={lesson.poster_url}
          transcript={[]}
          durationHint={lesson.duration_seconds}
          labels={{ play: "play", cc: "CC", speed: "speed", fullscreen: "fullscreen", unavailable: data.demo ? "—" : data.signedIn ? null : c.signIn }}
          onTime={onTime}
          controlRef={control}
        />
      </section>

      {finished ? (
        <section className={`flex flex-col items-center gap-3 p-6 text-center ${CARD}`}>
          <p className="font-display text-[24px] font-extrabold text-[#1e1b4b]">{c.result.replace("{score}", nf(score)).replace("{total}", nf(qs.length))}</p>
          <button type="button" onClick={() => { setPicked({}); move(0); }} className="h-12 rounded-full px-8 text-[15px] font-bold text-white" style={{ background: PURPLE }}>
            {c.again}
          </button>
        </section>
      ) : (
        <section className={`flex flex-col gap-4 p-5 ${CARD}`}>
          <button type="button" onClick={playPart} className="flex items-center justify-center gap-2 self-center rounded-full bg-[#f3eefc] px-5 py-2.5 text-[14px] font-bold text-[#6a2fd6] active:scale-95">
            <PlayG size={14} />
            {c.play}
          </button>
          <p className="text-center font-display text-[19px] leading-8 font-extrabold text-[#1e1b4b]" dir="auto">
            {q.question_fa}
          </p>
          {q.question_ko && (
            <p lang="ko" dir="ltr" className="text-center text-[15px] text-[#6b6a80]">
              {q.question_ko}
            </p>
          )}
          <ul className="flex flex-col gap-2.5">
            {q.options.map((opt, i) => {
              const right = answered && i === q.answer;
              const wrong = answered && i === chosen && i !== q.answer;
              return (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => choose(i)}
                    disabled={answered}
                    className={`flex w-full items-center gap-3 rounded-[18px] px-4 py-3.5 text-start text-[15px] font-semibold transition active:scale-[0.99] ${right ? "bg-[#dcfce7] text-[#15803d] ring-2 ring-[#4ade80]" : wrong ? "bg-[#fee2e2] text-[#dc2626] ring-2 ring-[#f87171]" : "bg-[#f6f3fd] text-[#1e1b4b] ring-1 ring-[#ece6f9]"}`}
                  >
                    <span className={`grid size-8 shrink-0 place-items-center rounded-full text-[13px] font-bold ${right ? "bg-[#22c55e] text-white" : wrong ? "bg-[#ef4444] text-white" : "bg-white text-[#6a2fd6]"}`}>
                      {right ? <CheckG size={16} /> : wrong ? <CrossG size={16} /> : String.fromCharCode(65 + i)}
                    </span>
                    <span className="min-w-0 flex-1" dir="auto">
                      {opt}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {answered && (
            <div className="flex flex-col gap-2 rounded-[18px] bg-[#f3eefc] p-4 text-[14px] leading-7 text-[#3b2a78]">
              <p className="font-bold">{chosen === q.answer ? c.right : c.wrong}</p>
              {q.explanation_fa && (
                <p className="flex gap-2 text-[#4b4a63]" dir="auto">
                  <span className="mt-1 shrink-0 text-[#8b4dff]">
                    <BulbG size={18} />
                  </span>
                  {q.explanation_fa}
                </p>
              )}
            </div>
          )}
        </section>
      )}

      <PrevNext
        onPrev={() => move(index - 1)}
        onNext={() => (isLast ? setFinished(true) : move(index + 1))}
        prevDisabled={index === 0 || finished}
        nextDisabled={!answered || finished}
        prev={c.prev}
        next={isLast ? c.finish : c.next}
      />
    </div>
  );
}
