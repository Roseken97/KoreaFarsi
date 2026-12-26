"use client";

import Link from "next/link";
import { AiModeSwitch, AiBack } from "@/components/ai-hub/ApprovedAiUi";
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

  function open(next: Tab) {
    window.speechSynthesis?.cancel();
    stop.current = true;
    setPlaying(null);
    setTab(next);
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
    <div className="mini-cv cv-lesson-page">
      <div className="cv-top"><AiBack href="/ai-hub/speak" fa={fa}/><div className="cv-title">{fa?"تمرین مکالمه درس":"Lesson conversation"}<small lang="ko" dir="ltr">수업 대화</small></div><button type="button" className="cv-icon" aria-label={fa?"درس‌ها":"Lessons"} aria-expanded={pickerOpen} onClick={()=>setPickerOpen(v=>!v)}><BookIcon/></button></div>
      {pickerOpen&&<div className="cv-intro-card"><LessonPicker items={data.topics.map(t=>({id:t.id,label:`${nf.format(t.topic_no)}. ${fa?t.title_fa||t.title:t.title}`}))} activeId={topic.id} base="/ai-hub/speak/lesson"/></div>}
      <div className="flex flex-col gap-3">
        {data.demo && (
          <p className="rounded-2xl bg-[#fff7e6] px-4 py-2.5 text-center text-[13px] leading-6 text-[#7a4b00] ring-1 ring-[#fde7b0]">
            {fa
              ? "محتوای نمونه: بعد از افزودن درس در پنل ادمین (تمرین با AI → Conversation lessons)، محتوای واقعی اینجا نمایش داده می‌شود."
              : "Sample content: add lessons in the admin panel to replace it."}
          </p>
        )}

        {/* Video, or the dialogue read aloud */}
        <section className="cv-lesson-cover relative !p-0 overflow-hidden" style={{height:topic.video_url?"auto":118,aspectRatio:topic.video_url?"16/9":undefined}}>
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
          className="cv-lesson-tabs"
        >
          {tabs.map((t, i) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => open(t.id)}
              className="cv-lesson-tab"
            >
              <span>{i+1}</span><span>{t.label}</span>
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
                    className={`cv-msg ${right?"cv-msg-user":"cv-msg-bot"}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={sp.image_url ?? DEFAULT_FACES[line.who]}
                      alt={sp.name}
                      className="cv-avatar object-cover"
                    />
                    <div
                      className={`cv-bubble ${right?"cv-user-bubble":"cv-bot-bubble"} flex gap-2`} style={playing===i?{outline:"2px solid #b9a1fb"}:undefined}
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
                          className="cv-ko"
                        >
                          {line.ko}
                        </p>
                        {line.fa && (
                          <p
                            dir="rtl"
                            className="cv-trans"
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
                  className="cv-word-card"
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
      <div className="cv-composer-wrap">
        {tab === "practice" ? (
          <Link
            href={`/ai-hub/speak/free?talk=${encodeURIComponent(`${topic.title} — practise this lesson's dialogue${keywords.length ? ` and these words: ${keywords.map((k) => k.ko).join(", ")}` : ""}`)}`}
            className="cv-primary"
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
            className="cv-primary"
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
      <AiModeSwitch mode="talk" fa={fa}/>
    </div>
  );
}

const GLASS =
  "grid size-11 shrink-0 place-items-center rounded-full bg-white/18 text-white ring-1 ring-white/30 backdrop-blur-md transition active:scale-95";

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
