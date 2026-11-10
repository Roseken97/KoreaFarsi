"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { VideoPlayer } from "@/components/media/VideoPlayer";
import { useI18n } from "@/lib/i18n/client";
import { formatNumber } from "@/lib/i18n/config";
import { getShadowVideoUrl, saveShadowProgress } from "@/lib/shadowing/actions";
import type { ShadowData, ShadowLesson, ShadowStep } from "@/lib/shadowing/types";

/* ---------- copy ---------- */

const COPY = {
  fa: { title: "Shadowing", subtitle: "تمرین شنیدن، تکرار و نوشتن", bannerTitle: "تمرین شدوینگ", bannerBody: "به جمله گوش دهید، همزمان تکرار کنید و آن را بنویسید.", of: "{n} از {total}", lesson: "درس {n}", write: "جمله را به کره‌ای بنویسید…", replay: "پخش دوباره", sample: "شنیدن نمونه", repeatHint: "حالا جمله را تکرار کنید", recording: "در حال ضبط… برای پایان دوباره بزنید", listen: "گوش دادن", repeat: "تکرار کردن", writeStep: "نوشتن جمله", next: "تمرین بعدی", prev: "تمرین قبلی", empty: "هنوز درسی منتشر نشده. به‌زودی سر بزن.", notReady: "جدول‌های شدوینگ هنوز ساخته نشده‌اند.", signIn: "برای ذخیره‌ی پیشرفت وارد شو.", micDenied: "دسترسی به میکروفون داده نشد.", back: "بازگشت به هوش مصنوعی" },
  en: { title: "Shadowing", subtitle: "Listen, repeat and write", bannerTitle: "Shadowing practice", bannerBody: "Listen to the sentence, repeat it along with the speaker, then write it.", of: "{n} of {total}", lesson: "Lesson {n}", write: "Write the sentence in Korean…", replay: "Replay", sample: "Play sample", repeatHint: "Now repeat the sentence", recording: "Recording… tap again to stop", listen: "Listen", repeat: "Repeat", writeStep: "Write", next: "Next exercise", prev: "Previous", empty: "No lesson published yet. Check back soon.", notReady: "The shadowing tables aren't set up yet.", signIn: "Sign in to save your progress.", micDenied: "Microphone access was denied.", back: "Back to AI Hub" },
} as const;

/* ---------- icons ---------- */

type P = { size?: number; className?: string };
const Svg = ({ size = 22, className, children }: P & { children: ReactNode }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    {children}
  </svg>
);
const MicG = (p: P) => <Svg {...p}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></Svg>;
const HeadG = (p: P) => <Svg {...p}><path d="M4 14v-2a8 8 0 0 1 16 0v2" /><rect x="3" y="13" width="4" height="6" rx="1.5" /><rect x="17" y="13" width="4" height="6" rx="1.5" /></Svg>;
const BookG = (p: P) => <Svg {...p}><path d="M3.5 5.5C6 4.5 9 4.5 12 6.5c3-2 6-2 8.5-1v13c-2.5-1-5.5-1-8.5.5-3-1.5-6-1.5-8.5-.5z" /><path d="M12 6.5v13" /></Svg>;
const ReplayG = (p: P) => <Svg {...p}><path d="M4 12a8 8 0 1 0 2.4-5.7" /><path d="M4 4v4.5h4.5" /></Svg>;
const PlayG = (p: P) => <Svg {...p}><path d="M8 5.5v13l10-6.5z" fill="currentColor" /></Svg>;
const PencilG = (p: P) => <Svg {...p}><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></Svg>;
const CheckG = (p: P) => <Svg {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></Svg>;
const BackG = (p: P) => <Svg {...p}><path d="m15 5-7 7 7 7" /></Svg>;
const ChevronG = ({ left = false, ...p }: P & { left?: boolean }) => <Svg {...p}><path d={left ? "m15 6-6 6 6 6" : "m9 6 6 6-6 6"} /></Svg>;
const MoreG = (p: P) => <Svg {...p}><circle cx="5.5" cy="12" r="1.3" fill="currentColor" /><circle cx="12" cy="12" r="1.3" fill="currentColor" /><circle cx="18.5" cy="12" r="1.3" fill="currentColor" /></Svg>;
const BookmarkG = (p: P) => <Svg {...p}><path d="M6.5 3.5h11v17l-5.5-4-5.5 4z" /></Svg>;

const ROUND = "grid size-12 shrink-0 place-items-center rounded-full bg-white text-[#1e1b4b] shadow-[0_8px_20px_-12px_rgba(76,45,160,0.45)] transition active:scale-95";
const PURPLE = "linear-gradient(135deg,#9b5cff,#6a2fd6)";

/* ---------- view ---------- */

type Mark = ShadowStep & { text: string; recording: string | null };
const EMPTY_MARK: Mark = { listened: false, repeated: false, written: false, text: "", recording: null };

export function ShadowingView({ data }: { data: ShadowData }) {
  const { locale } = useI18n();
  const c = locale === "en" ? COPY.en : COPY.fa;
  const lesson: ShadowLesson | null = data.lesson;
  const sentences = useMemo(() => lesson?.sentences ?? [], [lesson]);
  const [index, setIndex] = useState(0);
  const [marks, setMarks] = useState<Record<string, Mark>>(() =>
    Object.fromEntries(sentences.map((s) => [s.id, { ...EMPTY_MARK, ...(data.progress[s.id] ?? {}) }])),
  );
  const [recording, setRecording] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const control = useRef<{ seek: (t: number) => void; play: () => void; pause: () => void } | null>(null);
  const stopAt = useRef<number | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const numFmt = (n: number) => formatNumber(n, locale);

  const total = sentences.length;
  const cur = sentences[Math.min(index, Math.max(0, total - 1))];
  const mark = cur ? marks[cur.id] ?? EMPTY_MARK : EMPTY_MARK;
  const done = sentences.filter((s) => marks[s.id]?.written).length;

  const update = useCallback(
    (id: string, patch: Partial<Mark>) => {
      setMarks((m) => {
        const next = { ...(m[id] ?? EMPTY_MARK), ...patch };
        if (data.signedIn) void saveShadowProgress(id, { listened: next.listened, repeated: next.repeated, written: next.written });
        return { ...m, [id]: next };
      });
    },
    [data.signedIn],
  );

  // Play one sentence from the video, and pause at its end.
  const playSentence = useCallback(() => {
    if (!cur) return;
    control.current?.seek(cur.start);
    control.current?.play();
    stopAt.current = cur.end;
  }, [cur]);
  const onTime = useCallback(
    (t: number) => {
      if (stopAt.current !== null && cur && t >= stopAt.current) {
        control.current?.pause();
        stopAt.current = null;
        update(cur.id, { listened: true });
      }
    },
    [cur, update],
  );

  // Recording: start on the first tap, stop on the second; the take is kept for replay.
  async function toggleRecord() {
    if (!cur) return;
    if (recording) {
      recorder.current?.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunks.current = [];
      rec.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      const id = cur.id;
      rec.onstop = () => {
        const url = URL.createObjectURL(new Blob(chunks.current, { type: rec.mimeType || "audio/webm" }));
        stream.getTracks().forEach((t) => t.stop());
        update(id, { recording: url, repeated: true });
      };
      rec.start();
      recorder.current = rec;
      setRecording(true);
      setNotice(null);
    } catch {
      setNotice(c.micDenied);
    }
  }
  function replay() {
    if (!cur) return;
    if (mark.recording) new Audio(mark.recording).play().catch(() => {});
    else playSentence();
  }

  // Move to another sentence: stop what's playing and cancel any recording.
  function go(i: number) {
    if (total === 0) return;
    stopAt.current = null;
    control.current?.pause();
    if (recording) {
      recorder.current?.stop();
      setRecording(false);
    }
    setIndex(Math.max(0, Math.min(total - 1, i)));
  }

  useEffect(() => () => recorder.current?.stop(), []);

  if (!data.ready) return <Empty text={c.notReady} />;
  if (!lesson || total === 0) return <Empty text={c.empty} />;

  const lessonLabel = c.lesson.replace("{n}", numFmt(lesson.lesson_no));
  const sub = locale === "en" ? lesson.title : lesson.subtitle_fa || "";
  const isLast = index >= total - 1;

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 pb-10">
      {/* header */}
      <header className="flex items-center gap-3">
        <Link href="/ai-hub" aria-label={c.back} className={ROUND}>
          <BackG size={22} />
        </Link>
        <div className="min-w-0 flex-1 text-center">
          <p className="flex items-center justify-center gap-2 font-display text-[22px] leading-tight font-extrabold text-[#1e1b4b]">
            <span className="text-[#8b4dff]">
              <MicG size={20} />
            </span>
            {c.title}
          </p>
          <p className="truncate text-[12.5px] text-[#6b6a80]">{c.subtitle}</p>
        </div>
        <button type="button" aria-label="bookmark" className={ROUND}>
          <BookmarkG size={20} />
        </button>
        <button type="button" aria-label="more" className={ROUND}>
          <MoreG size={20} />
        </button>
      </header>

      {/* banner */}
      <section className="relative h-[150px] overflow-hidden rounded-[26px] bg-[linear-gradient(120deg,#f1e9ff,#ffffff)] shadow-[0_18px_36px_-22px_rgba(76,45,160,0.5)]">
        {/* the lesson picture sits on the left (end side in RTL); the text and badge sit on the right */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={lesson.banner_url ?? "/ai-hub/palace.webp"} alt="" className="absolute inset-y-0 end-0 h-full w-[55%] object-cover" />
        <span className="absolute inset-y-0 end-0 w-[55%] bg-[linear-gradient(270deg,transparent_0%,#f4eefc_100%)] rtl:bg-[linear-gradient(90deg,transparent_0%,#f4eefc_100%)]" />
        <div className="relative flex h-full items-center gap-3 ps-4 pe-5">
          <span className="grid size-20 shrink-0 place-items-center rounded-[28px] bg-white/90 text-[#6a2fd6] shadow-lg">
            <HeadG size={36} />
          </span>
          <div className="min-w-0 flex-1 text-start">
            <p className="font-display text-[21px] leading-tight font-extrabold text-[#1e1b4b]">{c.bannerTitle}</p>
            <p className="mt-1.5 text-[12.5px] leading-5 text-[#4b4a63]">{c.bannerBody}</p>
          </div>
        </div>
      </section>

      {/* progress + lesson */}
      <section className="flex items-center gap-3 rounded-[22px] bg-white px-4 py-3 shadow-[0_10px_24px_-16px_rgba(76,45,160,0.35)] ring-1 ring-[#efeaf8]">
        <span className="shrink-0 text-[13px] font-bold text-[#1e1b4b]">{c.of.replace("{n}", numFmt(index + 1)).replace("{total}", numFmt(total))}</span>
        <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-[#ece6f9]" dir="ltr">
          <span className="absolute inset-y-0 left-0 rounded-full bg-[linear-gradient(90deg,#9b5cff,#6a2fd6)]" style={{ width: `${(done / total) * 100}%` }} />
        </div>
        <span className="flex shrink-0 items-center gap-1.5 text-[13px] font-bold text-[#1e1b4b]">
          {lessonLabel}
          {sub ? <span className="font-medium text-[#6b6a80]">: {sub}</span> : null}
          <span className="text-[#8b4dff]">
            <BookG size={18} />
          </span>
        </span>
      </section>

      {/* video */}
      <section className="overflow-hidden rounded-[26px] bg-white p-2 shadow-[0_14px_30px_-18px_rgba(76,45,160,0.4)] ring-1 ring-[#efeaf8]">
        <VideoPlayer
          loadSrc={() => getShadowVideoUrl(lesson.id)}
          enabled={data.signedIn}
          poster={lesson.poster_url}
          transcript={[]}
          durationHint={lesson.duration_seconds}
          labels={{ play: "play", cc: "CC", speed: "speed", fullscreen: "fullscreen", unavailable: data.signedIn ? null : c.signIn }}
          onTime={onTime}
          controlRef={control}
        />
      </section>

      {/* sentence */}
      <section className="flex flex-col items-center gap-3 rounded-[26px] bg-white px-4 py-5 shadow-[0_14px_30px_-18px_rgba(76,45,160,0.35)] ring-1 ring-[#efeaf8]">
        <div className="flex w-full items-center justify-between gap-2">
          <button type="button" aria-label={c.prev} onClick={() => go(index - 1)} disabled={index === 0} className={`${ROUND} size-11 disabled:opacity-35`}>
            <ChevronG size={20} />
          </button>
          <div className="flex min-w-0 flex-1 items-center justify-center">
            <p lang="ko" dir="ltr" className="min-w-0 truncate text-center font-display text-[21px] leading-tight font-extrabold text-[#1e1b4b]">
              {cur.ko}
            </p>
          </div>
          <button type="button" aria-label={c.next} onClick={() => go(index + 1)} disabled={isLast} className={`${ROUND} size-11 disabled:opacity-35`}>
            <ChevronG left size={20} />
          </button>
        </div>
        {cur.romanization && (
          <p dir="ltr" className="text-[13.5px] text-[#6b6a80]">
            [ {cur.romanization} ]
          </p>
        )}
        {cur.fa && <p className="rounded-full bg-[#f3eefc] px-4 py-1.5 text-[14px] font-semibold text-[#4b2fa0]">{cur.fa}</p>}
      </section>

      {/* writing */}
      <label className="flex items-center gap-3 rounded-[22px] bg-white px-4 py-3 shadow-[0_10px_24px_-16px_rgba(76,45,160,0.3)] ring-1 ring-[#efeaf8]">
        <span className="text-[#8b4dff]">
          <PencilG size={20} />
        </span>
        <input
          key={cur.id}
          defaultValue={mark.text}
          onBlur={(e) => {
            const text = e.target.value.trim();
            update(cur.id, { text, written: text.length > 0 });
          }}
          placeholder={c.write}
          dir="auto"
          className="min-w-0 flex-1 bg-transparent text-[15px] text-[#1e1b4b] outline-none placeholder:text-[#a6a3b8]"
        />
      </label>

      {/* actions: replay | record | sample */}
      <section className="flex flex-col items-center gap-3 pt-2">
        <div className="grid w-full grid-cols-3 items-center gap-3">
          <button type="button" onClick={replay} className="flex flex-col items-center justify-center gap-1.5 rounded-[22px] bg-white py-4 text-[13px] font-semibold text-[#1e1b4b] shadow-[0_10px_22px_-14px_rgba(76,45,160,0.4)] ring-1 ring-[#efeaf8] active:scale-95">
            <span className="text-[#8b4dff]">
              <ReplayG size={22} />
            </span>
            {c.replay}
          </button>
          <div className="flex justify-center">
            <button
              type="button"
              onClick={toggleRecord}
              aria-pressed={recording}
              aria-label={recording ? c.recording : c.repeat}
              className={`grid size-24 place-items-center rounded-full text-white shadow-[0_0_0_10px_rgba(155,92,255,0.12),0_16px_30px_-10px_rgba(106,47,214,0.75)] transition active:scale-95 ${recording ? "animate-pulse" : ""}`}
              style={{ background: PURPLE }}
            >
              <MicG size={36} />
            </button>
          </div>
          <button type="button" onClick={playSentence} className="flex flex-col items-center justify-center gap-1.5 rounded-[22px] bg-white py-4 text-[13px] font-semibold text-[#1e1b4b] shadow-[0_10px_22px_-14px_rgba(76,45,160,0.4)] ring-1 ring-[#efeaf8] active:scale-95">
            <span className="grid size-7 place-items-center rounded-full bg-[#f3eefc] text-[#8b4dff]">
              <PlayG size={14} />
            </span>
            {c.sample}
          </button>
        </div>
        <p className="text-[13.5px] font-semibold text-[#6b6a80]">{recording ? c.recording : c.repeatHint}</p>
        {notice && <p className="text-[12.5px] text-[#dc2626]">{notice}</p>}
      </section>

      {/* steps */}
      <section className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-1 rounded-[22px] bg-white px-3 py-4 shadow-[0_10px_24px_-16px_rgba(76,45,160,0.3)] ring-1 ring-[#efeaf8]">
        <Step Icon={HeadG} label={c.listen} on={mark.listened} />
        <ChevronG size={16} className="text-[#b9b4cc]" />
        <Step Icon={MicG} label={c.repeat} on={mark.repeated} />
        <ChevronG size={16} className="text-[#b9b4cc]" />
        <Step Icon={PencilG} label={c.writeStep} on={mark.written} />
      </section>

      {/* previous / next */}
      <div className="grid grid-cols-[1fr_1.6fr] gap-3">
        <button type="button" onClick={() => go(index - 1)} disabled={index === 0} className="flex h-14 items-center justify-center gap-2 rounded-full bg-white text-[15px] font-bold text-[#1e1b4b] shadow-[0_10px_22px_-14px_rgba(76,45,160,0.4)] ring-1 ring-[#efeaf8] disabled:opacity-40">
          <ChevronG left size={18} />
          {c.prev}
        </button>
        <button
          type="button"
          onClick={() => {
            update(cur.id, { written: mark.written || mark.text.length > 0, listened: true });
            go(index + 1);
          }}
          disabled={isLast}
          className="flex h-14 items-center justify-center gap-2 rounded-full text-[15px] font-bold text-white shadow-[0_14px_26px_-10px_rgba(106,47,214,0.8)] disabled:opacity-40"
          style={{ background: PURPLE }}
        >
          {c.next}
          <ChevronG size={18} />
        </button>
      </div>
    </div>
  );
}

function Step({ Icon, label, on }: { Icon: (p: P) => ReactNode; label: string; on: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1.5 text-[12.5px] font-semibold text-[#1e1b4b]">
      <span className="relative text-[#8b4dff]">
        <Icon size={24} />
        <span className={`absolute -end-2 -bottom-1 grid size-4 place-items-center rounded-full ${on ? "bg-[#22c55e] text-white" : "border-2 border-[#d6d0e8] bg-white"}`}>
          {on && <CheckG size={10} />}
        </span>
      </span>
      {label}
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="mx-auto mt-10 max-w-md rounded-[26px] bg-white p-8 text-center text-sm text-[#6b6a80] shadow-[0_10px_24px_-16px_rgba(76,45,160,0.3)]">{text}</p>;
}
