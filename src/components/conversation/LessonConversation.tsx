"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { LessonPicker, speakKorean } from "@/components/ai-practice/kit";
import { SpeakingView } from "@/components/speaking/SpeakingView";
import { useI18n } from "@/lib/i18n/client";
import type {
  DialogueLine,
  KoFa,
  SpeakData,
  Speaker,
} from "@/lib/ai-modes/types";
import { mediaFallback } from "@/components/media/mediaFallback";

type Tab = "dialogue" | "words" | "phrases" | "practice";
const DEFAULT_FACES = ["/avatars/portrait-04.png", "/avatars/portrait-19.png"];

/**
 * Conversation → lesson practice, laid out like the reference: the lesson title and a 4-step tracker, the lesson's
 * video (or, without one, the dialogue read aloud), tabs for the dialogue, key words, useful phrases and spoken
 * practice, and a big "practise the conversation (speaking)" button.
 */
export function LessonConversation({ data }: { data: SpeakData }) {
  const { locale } = useI18n();
  const fa = locale !== "en";
  const topic = data.topic;
  const [tab, setTab] = useState<Tab>("dialogue");
  const [seen, setSeen] = useState<Set<Tab>>(() => new Set<Tab>(["dialogue"]));
  const [playing, setPlaying] = useState<number | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const stop = useRef(false);
  const nf = new Intl.NumberFormat(fa ? "fa-IR" : "en-US");

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  if (!topic) {
    return (
      <div className="-mx-4 -mt-6 -mb-32 min-h-dvh bg-[#f6f3fd] px-4 pt-6">
        <Top
          title={fa ? "تمرین مکالمه" : "Lesson conversation"}
          subtitle=""
          fa={fa}
        />
        <p className="mt-10 text-center text-[15px] text-[#6b6a80]">
          {fa
            ? "هنوز درسی منتشر نشده. به‌زودی سر بزن."
            : "No lesson published yet. Check back soon."}
        </p>
      </div>
    );
  }

  const dialogue: DialogueLine[] = topic.dialogue ?? [];
  const keywords: KoFa[] = topic.keywords ?? [];
  const phrases: KoFa[] = topic.phrases ?? [];
  const speakers: Speaker[] = [0, 1].map((i) => ({
    name: topic.speakers?.[i]?.name || (i ? "B" : "A"),
    image_url: topic.speakers?.[i]?.image_url || DEFAULT_FACES[i],
  }));
  const label = fa ? topic.title_fa || topic.title : topic.title;
  const tabs: { id: Tab; label: string; icon: ReactNode; count: number }[] = [
    {
      id: "dialogue",
      label: fa ? "مکالمه" : "Dialogue",
      icon: <DialogueIcon />,
      count: dialogue.length,
    },
    {
      id: "words",
      label: fa ? "کلیدواژه‌ها" : "Key words",
      icon: <WordsIcon />,
      count: keywords.length,
    },
    {
      id: "phrases",
      label: fa ? "عبارات کاربردی" : "Phrases",
      icon: <QuoteIcon />,
      count: phrases.length,
    },
    {
      id: "practice",
      label: fa ? "تمرین" : "Practice",
      icon: <PadIcon />,
      count: topic.prompts.length,
    },
  ];
  const step = tabs.findIndex((t) => t.id === tab);

  function open(next: Tab) {
    window.speechSynthesis?.cancel();
    stop.current = true;
    setPlaying(null);
    setTab(next);
    setSeen((s) => new Set(s).add(next));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Without a video, the play button reads the whole dialogue aloud, line by line.
  function playDialogue(from = 0) {
    const synth = window.speechSynthesis;
    if (!synth || !dialogue.length) return;
    if (playing !== null) {
      stop.current = true;
      synth.cancel();
      return setPlaying(null);
    }
    stop.current = false;
    const say = (i: number) => {
      if (stop.current || i >= dialogue.length) return setPlaying(null);
      setPlaying(i);
      const u = new SpeechSynthesisUtterance(dialogue[i].ko);
      u.lang = "ko-KR";
      u.rate = 0.9;
      const voices = synth
        .getVoices()
        .filter((v) => v.lang.toLowerCase().startsWith("ko"));
      if (voices.length) u.voice = voices[dialogue[i].who % voices.length];
      u.onend = () => setTimeout(() => say(i + 1), 350);
      u.onerror = () => setPlaying(null);
      synth.speak(u);
    };
    synth.cancel();
    say(from);
  }

  return (
    <div className="-mx-4 -mt-6 -mb-32 min-h-dvh bg-[#f6f3fd] pb-32">
      {/* Purple head: title, lesson and the step tracker */}
      <div className="rounded-b-[30px] bg-[linear-gradient(180deg,#6a35e0_0%,#8f63f5_70%,#a98af7_100%)] px-4 pt-5 pb-5">
        <Top
          title={
            fa
              ? `تمرین مکالمه درس ${nf.format(topic.topic_no)}`
              : `Lesson ${topic.topic_no} conversation`
          }
          subtitle={
            fa
              ? `درس ${nf.format(topic.topic_no)}: ${topic.subtitle_fa || label}`
              : `Lesson ${topic.topic_no}: ${label}`
          }
          fa={fa}
          action={
            <button
              type="button"
              aria-label={fa ? "درس‌ها" : "Lessons"}
              aria-expanded={pickerOpen}
              onClick={() => setPickerOpen((o) => !o)}
              className={GLASS}
            >
              <BookIcon />
            </button>
          }
        />
        {pickerOpen && (
          <div className="mt-3">
            <LessonPicker
              items={data.topics.map((t) => ({
                id: t.id,
                label: `${nf.format(t.topic_no)}. ${fa ? t.title_fa || t.title : t.title}`,
              }))}
              activeId={topic.id}
              base="/ai-hub/speak/lesson"
            />
            {data.topics.length < 2 && (
              <p className="text-center text-[13px] text-white/85">
                {fa
                  ? "فعلاً همین یک درس منتشر شده."
                  : "Only this lesson is published so far."}
              </p>
            )}
          </div>
        )}
        <ol
          dir={fa ? "rtl" : "ltr"}
          className="mx-auto mt-4 flex max-w-md items-center rounded-full bg-white/95 px-5 py-2.5 shadow-[0_12px_26px_-14px_rgba(40,10,90,0.6)]"
          aria-label={fa ? "مراحل" : "Steps"}
        >
          {tabs.map((t, i) => {
            const done = seen.has(t.id) && i !== step;
            const current = i === step;
            return (
              <li
                key={t.id}
                className={`flex items-center ${i < tabs.length - 1 ? "flex-1" : ""}`}
              >
                <button
                  type="button"
                  onClick={() => open(t.id)}
                  aria-label={t.label}
                  aria-current={current ? "step" : undefined}
                  className={`grid size-8 shrink-0 place-items-center rounded-full text-[14px] font-bold transition ${current ? "bg-[#7c4dff] text-white ring-4 ring-[#e3d8ff]" : done ? "bg-[#9b6bff] text-white" : "bg-[#efeaf8] text-[#8a86a3]"}`}
                >
                  {done ? <TickIcon /> : nf.format(i + 1)}
                </button>
                {i < tabs.length - 1 && (
                  <span
                    className={`mx-1.5 h-1 flex-1 rounded-full ${seen.has(tabs[i + 1].id) || i < step ? "bg-[#9b6bff]" : "bg-[#efeaf8]"}`}
                  />
                )}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="mx-auto flex max-w-2xl flex-col gap-4 px-4 pt-4">
        {data.demo && (
          <p className="rounded-2xl bg-[#fff7e6] px-4 py-2.5 text-center text-[13px] leading-6 text-[#7a4b00] ring-1 ring-[#fde7b0]">
            {fa
              ? "محتوای نمونه: بعد از افزودن درس در پنل ادمین (تمرین با AI → Conversation lessons)، محتوای واقعی اینجا نمایش داده می‌شود."
              : "Sample content: add lessons in the admin panel to replace it."}
          </p>
        )}

        {/* Video, or the dialogue read aloud */}
        <section className="relative aspect-video overflow-hidden rounded-[24px] bg-[#2a1760] shadow-[0_18px_34px_-20px_rgba(60,30,140,0.7)]">
          {topic.video_url ? (
            <video
              src={topic.video_url}
              onError={mediaFallback}
              poster={topic.poster_url ?? topic.banner_url ?? undefined}
              controls
              playsInline
              controlsList="nodownload noplaybackrate"
              disablePictureInPicture
              onContextMenu={(e) => e.preventDefault()}
              className="size-full object-cover"
            />
          ) : (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={
                  topic.poster_url ||
                  topic.banner_url ||
                  "/vocab/seoul-blossom.webp"
                }
                alt=""
                aria-hidden="true"
                className="absolute inset-0 size-full object-cover"
              />
              <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(30,15,80,0)_40%,rgba(30,15,80,0.65)_100%)]" />
              <div
                dir="ltr"
                className="absolute inset-x-0 bottom-3 flex justify-between px-4"
              >
                {speakers.map((s, i) => (
                  <span
                    key={i}
                    className="flex items-center gap-2 rounded-full bg-white/85 py-1 ps-1 pe-3 text-[13px] font-bold text-[#1e1b4b] backdrop-blur"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={s.image_url ?? DEFAULT_FACES[i]}
                      alt=""
                      className="size-7 rounded-full object-cover"
                    />
                    <span lang="ko">{s.name}</span>
                  </span>
                ))}
              </div>
              {dialogue.length > 0 && (
                <button
                  type="button"
                  onClick={() => playDialogue()}
                  aria-label={
                    playing !== null
                      ? fa
                        ? "توقف"
                        : "Stop"
                      : fa
                        ? "پخش مکالمه"
                        : "Play the dialogue"
                  }
                  className="absolute top-1/2 left-1/2 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/35 text-white ring-1 ring-white/60 backdrop-blur-md transition active:scale-95"
                >
                  {playing !== null ? <PauseIcon /> : <PlayIcon size={28} />}
                </button>
              )}
            </>
          )}
        </section>

        {/* Tabs */}
        <div
          role="tablist"
          className="grid grid-cols-4 gap-1 rounded-[22px] bg-white p-1.5 shadow-[0_12px_26px_-18px_rgba(76,45,160,0.45)] ring-1 ring-[#efeaf8]"
        >
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => open(t.id)}
              className={`flex flex-col items-center gap-1 rounded-[18px] px-1 py-2.5 text-[12.5px] font-bold transition ${tab === t.id ? "bg-[linear-gradient(160deg,#a57bff,#6a35e0)] text-white shadow-[0_10px_20px_-10px_rgba(106,53,224,0.8)]" : "text-[#4b4866]"}`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        {tab === "dialogue" &&
          (dialogue.length ? (
            <ul className="flex flex-col gap-3">
              {dialogue.map((line, i) => {
                const right = line.who === 1;
                const sp = speakers[line.who] ?? speakers[0];
                return (
                  <li
                    key={i}
                    dir="ltr"
                    className={`flex items-start gap-2 ${right ? "flex-row-reverse" : ""}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={sp.image_url ?? DEFAULT_FACES[line.who]}
                      alt={sp.name}
                      className="size-12 shrink-0 rounded-full object-cover ring-2 ring-white shadow-[0_6px_14px_-8px_rgba(76,45,160,0.6)]"
                    />
                    <div
                      className={`flex max-w-[80%] items-start gap-3 rounded-[22px] px-4 py-3 ring-1 transition ${playing === i ? "bg-[#e3d8ff] ring-[#b9a1fb]" : right ? "bg-white ring-[#efeaf8]" : "bg-[#efe9fd] ring-[#e2d9f8]"} ${right ? "rounded-tr-md" : "rounded-tl-md"}`}
                    >
                      <button
                        type="button"
                        onClick={() => speakKorean(line.ko)}
                        aria-label={fa ? "شنیدن" : "Listen"}
                        className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-[#7c4dff] text-white shadow-[0_6px_12px_-6px_rgba(106,53,224,0.8)] transition active:scale-90"
                      >
                        <PlayIcon size={13} />
                      </button>
                      <div className="min-w-0">
                        <p
                          lang="ko"
                          className="text-[17px] leading-7 font-bold text-[#1e1b4b]"
                        >
                          {line.ko}
                        </p>
                        {line.fa && (
                          <p
                            dir="rtl"
                            className="mt-0.5 text-[14px] leading-6 text-[#6b6a80]"
                          >
                            {line.fa}
                          </p>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty fa={fa} />
          ))}

        {(tab === "words" || tab === "phrases") &&
          ((tab === "words" ? keywords : phrases).length ? (
            <ul
              className={
                tab === "words"
                  ? "grid grid-cols-2 gap-2.5"
                  : "flex flex-col gap-2.5"
              }
            >
              {(tab === "words" ? keywords : phrases).map((w, i) => (
                <li
                  key={i}
                  dir="ltr"
                  className="flex items-center gap-3 rounded-[20px] bg-white px-4 py-3 shadow-[0_10px_22px_-18px_rgba(76,45,160,0.5)] ring-1 ring-[#efeaf8]"
                >
                  <button
                    type="button"
                    onClick={() => speakKorean(w.ko.replace(/_+/g, ""))}
                    aria-label={fa ? "شنیدن" : "Listen"}
                    className="grid size-9 shrink-0 place-items-center rounded-full bg-[#f3eefc] text-[#7c4dff] transition active:scale-90"
                  >
                    <SpeakerIcon />
                  </button>
                  <div className="min-w-0 flex-1">
                    <p
                      lang="ko"
                      className="text-[16.5px] leading-7 font-bold text-[#1e1b4b]"
                    >
                      {w.ko}
                    </p>
                    {w.fa && (
                      <p
                        dir="rtl"
                        className="text-[13.5px] leading-6 text-[#6b6a80]"
                      >
                        {w.fa}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Empty fa={fa} />
          ))}

        {tab === "practice" &&
          (topic.prompts.length ? (
            <SpeakingView data={data} embedded />
          ) : (
            <Empty fa={fa} />
          ))}
      </div>

      {/* Big action: go practise speaking, or (from the practice tab) talk about this lesson with the AI */}
      <div className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-2xl bg-gradient-to-t from-[#f6f3fd] from-60% to-transparent px-4 pt-6 pb-[max(env(safe-area-inset-bottom),0.9rem)]">
        {tab === "practice" ? (
          <Link
            href={`/ai-hub/speak/free?talk=${encodeURIComponent(`${topic.title} — practise this lesson's dialogue${keywords.length ? ` and these words: ${keywords.map((k) => k.ko).join(", ")}` : ""}`)}`}
            className={CTA}
          >
            <ChatIcon />
            <span className="flex-1 text-center">
              {fa
                ? "گفت‌وگو با AI درباره‌ی این درس"
                : "Talk about it with the AI"}
            </span>
            <Arrow />
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => open("practice")}
            className={CTA}
          >
            <MicIcon />
            <span className="flex-1 text-center">
              {fa ? "تمرین مکالمه" : "Practise speaking"}{" "}
              <span className="text-[13px] font-semibold text-white/80">
                {fa ? "(با گفتار)" : "(out loud)"}
              </span>
            </span>
            <Arrow />
          </button>
        )}
      </div>
    </div>
  );
}

const GLASS =
  "grid size-11 shrink-0 place-items-center rounded-full bg-white/18 text-white ring-1 ring-white/30 backdrop-blur-md transition active:scale-95";
const CTA =
  "flex h-16 w-full items-center gap-3 rounded-full bg-[linear-gradient(135deg,#9b6bff,#6a35e0)] px-6 text-[17px] font-extrabold text-white shadow-[0_18px_34px_-14px_rgba(106,53,224,0.9)] transition active:scale-[0.98]";

function Top({
  title,
  subtitle,
  fa,
  action,
}: {
  title: string;
  subtitle: string;
  fa: boolean;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <Link
        href="/ai-hub/speak"
        aria-label={fa ? "بازگشت" : "Back"}
        className={GLASS}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d={fa ? "m9 5 7 7-7 7" : "m15 5-7 7 7 7"} />
        </svg>
      </Link>
      <div className="min-w-0 flex-1 text-center text-white">
        <h1 className="truncate font-display text-[20px] leading-tight font-extrabold">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 truncate text-[13.5px] text-white/85">
            {subtitle}
          </p>
        )}
      </div>
      {action ?? <span className="size-11 shrink-0" aria-hidden="true" />}
    </div>
  );
}

function Empty({ fa }: { fa: boolean }) {
  return (
    <p className="rounded-[20px] bg-white px-4 py-8 text-center text-[14px] text-[#6b6a80] ring-1 ring-[#efeaf8]">
      {fa
        ? "این بخش برای این درس هنوز اضافه نشده."
        : "Not added for this lesson yet."}
    </p>
  );
}

const sv = {
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.9,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};
const DialogueIcon = () => (
  <svg {...sv}>
    <path d="M4 5h11a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H9l-3.5 3v-3H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" />
    <path d="M17 9h3a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-1v3l-3.5-3H12" />
  </svg>
);
const WordsIcon = () => (
  <svg {...sv}>
    <circle cx="6" cy="12" r="2.5" />
    <circle cx="18" cy="6" r="2.5" />
    <circle cx="18" cy="18" r="2.5" />
    <path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6" />
  </svg>
);
const QuoteIcon = () => (
  <svg {...sv}>
    <path d="M10 7H6a2 2 0 0 0-2 2v3h4v4H5M20 7h-4a2 2 0 0 0-2 2v3h4v4h-3" />
  </svg>
);
const PadIcon = () => (
  <svg {...sv}>
    <rect x="2.5" y="7" width="19" height="11" rx="5" />
    <path d="M7 11v3M5.5 12.5h3M15 12h.01M17.5 13.5h.01" />
  </svg>
);
const BookIcon = () => (
  <svg {...sv}>
    <path d="M3 5.5C5.5 4.5 9 4.5 12 6.5c3-2 6.5-2 9-1v13c-2.5-1-6-1-9 .5-3-1.5-6.5-1.5-9-.5z" />
    <path d="M12 6.5v13" />
  </svg>
);
const TickIcon = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="3"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);
const PlayIcon = ({ size = 16 }: { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M7 4.5v15l13-7.5z" />
  </svg>
);
const PauseIcon = () => (
  <svg
    width="26"
    height="26"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <rect x="6" y="5" width="4" height="14" rx="1.2" />
    <rect x="14" y="5" width="4" height="14" rx="1.2" />
  </svg>
);
const SpeakerIcon = () => (
  <svg {...sv} width={19} height={19}>
    <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
    <path d="M16 9a4 4 0 0 1 0 6" />
  </svg>
);
const MicIcon = () => (
  <svg {...sv} width={26} height={26}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
  </svg>
);
const ChatIcon = () => (
  <svg {...sv} width={24} height={24}>
    <path d="M5 4.5h14A2.5 2.5 0 0 1 21.5 7v8a2.5 2.5 0 0 1-2.5 2.5h-7l-4.5 3.5v-3.5H5A2.5 2.5 0 0 1 2.5 15V7A2.5 2.5 0 0 1 5 4.5z" />
  </svg>
);
const Arrow = () => (
  <span className="rtl:rotate-180" aria-hidden="true">
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  </span>
);
