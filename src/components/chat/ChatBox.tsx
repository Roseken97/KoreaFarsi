"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { PencilIcon, SparkleIcon } from "@/components/icons";
import {
  BackI,
  BookI,
  ChatBubbleI,
  CopyI,
  DoubleCheckI,
  LayersI,
  MenuI,
  MicI,
  PlaneI,
  PlusI,
  RefreshI,
  ShareI,
  SlidersI,
  SpeakerI,
  ThumbDownI,
  ThumbUpI,
} from "./chat-icons";
import { STREAM_ERROR_MARKER } from "@/lib/chat-agent/protocol";
import { fmt, formatNumber } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { RichText } from "./RichText";
import { FREE_TOPIC, TALK_TOPICS } from "./talk-topics";

type Message = {
  role: "user" | "assistant";
  content: string;
  error?: boolean;
  at?: number;
};
type Status = {
  configured: boolean;
  remaining: number | null;
  limit: number | null;
  freeRemaining: number | null;
  tokenBalance: number | null;
  dailyPublicChatRemaining?: number;
  miniTrial?: { available: boolean; requiresLogin: boolean; endsAt: string | null; remaining: { publicChat: number; conversation: number; writing53: number; writing54: number } | null };
};

export type ChatMode = "ask" | "talk" | "grammar" | "writing";
type Level = "beginner" | "elementary" | "intermediate" | "advanced";
const storageKey = (mode: ChatMode, topic: string) =>
  mode === "ask" ? "kf:chat:v1" : mode === "talk" ? `kf:chat:talk:v2:${topic.slice(0, 80)}` : `kf:chat:${mode}:v1`;
const LEVEL_KEY = "kf:chat:talk-level";
const LEVELS: { id: Level; fa: string; en: string }[] = [
  { id: "beginner", fa: "مبتدی", en: "Beginner" },
  { id: "elementary", fa: "مقدماتی", en: "Elementary" },
  { id: "intermediate", fa: "متوسط", en: "Intermediate" },
  { id: "advanced", fa: "پیشرفته", en: "Advanced" },
];
/** Korean openers offered before a free conversation starts. */
const STARTERS = [
  "안녕하세요!",
  "오늘 날씨가 정말 좋아요!",
  "주말에 뭐 했어요?",
];
const MAX_CHARS = 1000;
/** Message timestamps (only ever called from event handlers). */
const stamp = () => new Date().getTime();

function loadHistory(key: string): Message[] {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(key) ?? "[]");
    return Array.isArray(parsed)
      ? parsed.filter((x) => typeof x?.content === "string")
      : [];
  } catch {
    return [];
  }
}

/** Markdown-free text for reading an answer aloud or sharing it. */
const plain = (s: string) =>
  s
    .replace(/\*\*/g, "")
    .replace(/^\s*#{1,6}\s+/gm, "")
    .replace(/^\s*[-*•]\s+/gm, "• ");

/**
 * A conversation reply is laid out in tagged lines (see talkPrompt): "[me] …" translates the learner's message,
 * "✏️ …" corrects it, then the Korean reply, then "[tr] …" its translation.
 */
function parseTalk(text: string) {
  let me: string | null = null;
  let tr: string | null = null;
  const fix: string[] = [];
  const ko: string[] = [];
  for (const raw of text.split("\n")) {
    const l = raw.trim();
    if (!l || /^\[(m|me|t|tr)?$/i.test(l)) continue; // a tag still streaming in
    if (/^\[me\]/i.test(l)) me = l.replace(/^\[me\]\s*/i, "");
    else if (/^\[tr\]/i.test(l)) tr = l.replace(/^\[tr\]\s*/i, "");
    else if (l.startsWith("✏️")) fix.push(l.replace(/^✏️\s*/, ""));
    else ko.push(l);
  }
  return { me, tr, fix, ko: ko.join("\n") };
}

function speak(text: string, lang: string, onEnd?: () => void): boolean {
  const synth =
    typeof window !== "undefined" ? window.speechSynthesis : undefined;
  if (!synth) return false;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  u.rate = lang === "ko-KR" ? 0.9 : 1;
  u.onend = () => onEnd?.();
  u.onerror = () => onEnd?.();
  synth.cancel();
  synth.speak(u);
  return true;
}

// Browser speech-to-text (Chrome/Safari/Edge); typed loosely because it isn't in the DOM typings everywhere.
type Recognizer = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  onresult:
    | ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void)
    | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};
function makeRecognizer(): Recognizer | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => Recognizer;
    webkitSpeechRecognition?: new () => Recognizer;
  };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return Ctor ? new Ctor() : null;
}

/**
 * The KoreaFarsi AI chat.
 *
 * "ask" (AI Hub → Chat) answers questions from KoreaFarsi's own sources: a Seoul-blossom banner, lavender question
 * bubbles with time and ticks, white answer cards (checklist, note box) with like / dislike / copy / share / read-aloud.
 *
 * "talk" (AI Hub → Conversation) is a spoken-style conversation in Korean: a tall banner with the robot and an intro
 * card, the learner's messages with their picture and a translation, the robot's Korean replies with a speaker
 * button and a translation, corrections when needed, and a level setting. `topic` is FREE_TOPIC for free talk, a
 * situation for situational practice, "" to let the learner pick, or a vocabulary-review link's topic.
 */
export function ChatBox({
  mode,
  title,
  subtitle,
  backHref = "/ai-hub",
  topic: initialTopic = "",
  userAvatar = null,
  userInitial = "",
}: {
  mode: ChatMode;
  title?: string;
  subtitle?: string;
  backHref?: string;
  topic?: string;
  userAvatar?: string | null;
  userInitial?: string;
}) {
  const { m, locale } = useI18n();
  const t = m.chat;
  const fa = locale !== "en";
  const talk = mode === "talk";
  const [messages, setMessages] = useState<Message[]>([]);
  // Nothing is saved until this tab's conversation has been read back, so an early empty state can't overwrite it.
  const [loaded, setLoaded] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [trialLimit, setTrialLimit] = useState(false);
  const [dailyChatLimit, setDailyChatLimit] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [level, setLevel] = useState<Level>("beginner");
  const [topic, setTopic] = useState(initialTopic);
  const [writingQuestion, setWritingQuestion] = useState<"53" | "54">("53");
  const [feedback, setFeedback] = useState<
    Record<number, "up" | "down" | null>
  >({});
  const [canDictate, setCanDictate] = useState(false);
  const [listening, setListening] = useState(false);
  const recRef = useRef<Recognizer | null>(null);
  const speechLang = talk ? "ko-KR" : fa ? "fa-IR" : "en-US";
  const key = storageKey(mode, topic);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    // Restore this tab's conversation for this topic (sessionStorage is browser-only).
    setCanDictate(Boolean(makeRecognizer()));
    if (talk) {
      try {
        const saved = localStorage.getItem(LEVEL_KEY);
        if (LEVELS.some((l) => l.id === saved)) setLevel(saved as Level);
      } catch {}
    }
    setMessages(topic || !talk ? loadHistory(key) : []);
    setFeedback({});
    setLoaded(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [key, talk, topic]);

  useEffect(() => {
    if (!loaded || !talk) return;
    try {
      localStorage.setItem(LEVEL_KEY, level);
    } catch {}
  }, [level, loaded, talk]);

  useEffect(() => {
    if (!loaded) return;
    let cancelled = false;
    fetch(`/api/chat?mode=${mode}`, { cache: "no-store" })
      .then((r) => r.json())
      .then(
        (d) =>
          !cancelled &&
          setStatus({
            configured: Boolean(d.configured),
            remaining: d.remaining ?? null,
            limit: d.limit ?? null,
            freeRemaining: d.freeRemaining ?? null,
            tokenBalance: d.tokenBalance ?? null,
            dailyPublicChatRemaining: d.dailyPublicChatRemaining ?? undefined,
            miniTrial: d.miniTrial ?? undefined,
          }),
      )
      .catch(
        () =>
          !cancelled &&
          setStatus({ configured: false, remaining: null, limit: null, freeRemaining: null, tokenBalance: null }),
      );
    return () => {
      cancelled = true;
    };
  }, [mode, loaded]);

  useEffect(() => {
    if (!loaded || (talk && !topic)) return;
    try {
      sessionStorage.setItem(
        key,
        JSON.stringify(messages.filter((x) => !x.error).slice(-30)),
      );
    } catch {}
    if (messages.length)
      bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loaded, key, talk, topic]);

  useEffect(() => () => recRef.current?.stop(), []);

  const limitReached = status?.remaining === 0;
  const disabled = busy || !status?.configured || limitReached;
  const maxChars = mode === "writing" ? (writingQuestion === "54" ? 800 : 400) : MAX_CHARS;
  const time = new Intl.DateTimeFormat(fa ? "fa-IR" : "en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  async function ask(question: string) {
    const onTopic = topic;
    const q = question.trim();
    if (!q || disabled || (talk && !onTopic)) return;
    if (q.length > maxChars)
      return setNotice(fmt(t.tooLong, { n: formatNumber(maxChars, locale) }));

    recRef.current?.stop();
    setNotice(null);
    setTrialLimit(false);
    setDailyChatLimit(false);
    setInput("");
    const history = messages
      .filter((x) => !x.error)
      .map(({ role, content }) => ({ role, content }));
    const now = stamp();
    setMessages((prev) => [
      ...prev,
      { role: "user", content: q, at: now },
      { role: "assistant", content: "", at: now },
    ]);
    setBusy(true);

    const setLast = (patch: Partial<Message>) =>
      setMessages((prev) =>
        prev.map((msg, i) =>
          i === prev.length - 1 ? { ...msg, ...patch } : msg,
        ),
      );

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q,
          history,
          mode,
          level,
          topic: onTopic,
          requestId: crypto.randomUUID(),
          writingQuestion: mode === "writing" ? writingQuestion : undefined,
        }),
      });

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        if (res.status === 429) {
          if (data.trialExhausted) setTrialLimit(true);
          if (data.dailyLimit) setDailyChatLimit(true);
          setStatus((s) =>
            s ? { ...s, remaining: 0, limit: data.limit ?? s.limit } : s,
          );
          setMessages((prev) => prev.slice(0, -2));
          return;
        }
        if (res.status === 503)
          setStatus((s) => (s ? { ...s, configured: false } : s));
        setLast({ content: t.error, error: true });
        return;
      }

      const remaining = Number(res.headers.get("X-Chat-Remaining"));
      if (!Number.isNaN(remaining))
        setStatus((s) => (s ? { ...s, remaining } : s));

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let text = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
        const failed = text.includes(STREAM_ERROR_MARKER);
        const clean = text.replace(STREAM_ERROR_MARKER, "");
        setLast(
          failed && !clean.trim()
            ? { content: t.error, error: true }
            : { content: clean, at: stamp() },
        );
      }
    } catch {
      setLast({ content: t.error, error: true });
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    ask(input);
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    // Enter sends, Shift+Enter adds a line. Ignore Enter while an IME is composing.
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      ask(input);
    }
  }

  function newChat() {
    setMenuOpen(false);
    if (busy) return;
    try {
      sessionStorage.removeItem(key);
    } catch {}
    setMessages([]);
    setNotice(null);
    setFeedback({});
  }

  function dictate() {
    if (listening) return recRef.current?.stop();
    const rec = makeRecognizer();
    if (!rec) return;
    const base = input ? input.trimEnd() + " " : "";
    rec.lang = speechLang;
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (e) => {
      let said = "";
      for (let i = 0; i < e.results.length; i++)
        said += e.results[i][0].transcript;
      setInput((base + said).slice(0, MAX_CHARS));
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  }

  const chips = [
    { Icon: ChatBubbleI, label: t.suggestions[0] },
    { Icon: BookI, label: t.suggestions[1] },
    { Icon: LayersI, label: t.suggestions[2] },
    { Icon: BookI, label: t.suggestions[3] },
    { Icon: LayersI, label: t.suggestions[4] },
    { Icon: ChatBubbleI, label: t.suggestions[5] },
  ].filter((c) => c.label);
  const online = status?.configured && !limitReached;
  const inputOff = !status?.configured || limitReached || (talk && !topic);
  const known = TALK_TOPICS.find((x) => x.en === topic);
  const levelName = (LEVELS.find((l) => l.id === level) ?? LEVELS[0])[
    fa ? "fa" : "en"
  ];
  const lastIndex = messages.length - 1;

  const menu = (
    <div className="relative">
      <button
        type="button"
        aria-label={talk ? (fa ? "تنظیمات" : "Settings") : fa ? "منو" : "Menu"}
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((o) => !o)}
        className={talk || mode === "ask" ? GLASS : "grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-white text-ink shadow-soft"}
      >
        {talk ? <SlidersI size={22} /> : <MenuI size={22} />}
      </button>
      {menuOpen && (
        <div className="absolute end-0 top-12 z-30 w-60 overflow-hidden rounded-2xl bg-white py-1 text-[14px] font-semibold text-[#1e1b4b] shadow-[0_18px_40px_-16px_rgba(60,30,120,0.5)] ring-1 ring-[#ece9f6]">
          {talk && (
            <div className="border-b border-[#f1eef8] px-4 py-3">
              <p className="mb-2 text-[12.5px] text-[#6b6a80]">
                {fa ? "سطح مکالمه" : "Conversation level"}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {LEVELS.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setLevel(l.id)}
                    className={`rounded-full px-3 py-1.5 text-[13px] ${level === l.id ? "bg-[#7c4dff] text-white" : "bg-[#f3eefc] text-[#1e1b4b]"}`}
                  >
                    {fa ? l.fa : l.en}
                  </button>
                ))}
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={newChat}
            disabled={busy}
            className="flex w-full items-center gap-2.5 px-4 py-3 text-start hover:bg-[#f6f3fd] disabled:opacity-50"
          >
            <RefreshI size={18} /> {t.newChat}
          </button>
          <Link
            href={talk ? "/ai-hub/speak" : "/ai-hub"}
            className="flex w-full items-center gap-2.5 px-4 py-3 hover:bg-[#f6f3fd]"
          >
            <SparkleIcon width={18} height={18} />{" "}
            {talk
              ? fa
                ? "همه‌ی بخش‌های مکالمه"
                : "All conversation modes"
              : fa
                ? "همه‌ی بخش‌های AI"
                : "All AI modes"}
          </Link>
        </div>
      )}
    </div>
  );

  const back = (
    <Link href={backHref} aria-label={fa ? "بازگشت" : "Back"} className={talk || mode === "ask" ? GLASS : "grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-white text-ink shadow-soft"}>
      <span className="rtl:rotate-180">
        <BackI size={22} />
      </span>
    </Link>
  );

  return (
    // Full-bleed under the shell's padding so the banner reaches the screen edges.
    <div className={`-mb-32 flex min-h-dvh flex-col ${talk || mode === "ask" ? "bg-[#f6f3fd]" : "bg-white"} ${mode === "ask" ? "-mt-2 overflow-hidden rounded-[26px]" : "-mx-4 -mt-6"}`}>
      {talk ? (
        /* Conversation banner: blossoms over Seoul with the robot, the title and subtitle, settings and an online pill */
        <header className="relative h-[290px] shrink-0 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/vocab/seoul-blossom.webp"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 size-full object-cover object-[50%_35%]"
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(84,48,180,0.92)_0%,rgba(120,80,215,0.55)_38%,rgba(246,243,253,0)_78%,#f6f3fd_100%)]" />
          <div className="relative flex items-start gap-3 px-4 pt-5">
            {back}
            <div className="min-w-0 flex-1 text-center text-white">
              <h1 className="truncate font-display text-[21px] leading-tight font-extrabold">
                {title ?? (fa ? "مکالمه آزاد" : "Free talk")}
              </h1>
              <p className="mt-0.5 text-[13px] text-white/85" dir="ltr">
                {subtitle ?? "Free Talk with AI"}
              </p>
            </div>
            {menu}
          </div>
          <span className="absolute end-4 top-[86px] flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-[12px] font-semibold text-[#1e1b4b] backdrop-blur">
            <span
              className={`size-2 rounded-full ${online ? "bg-[#22c55e]" : "bg-[#a6a3b8]"}`}
            />
            {online ? (fa ? "آنلاین" : "Online") : fa ? "آفلاین" : "Offline"}
          </span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/vocab/robot.webp"
            alt=""
            aria-hidden="true"
            className="absolute bottom-0 left-1/2 h-[200px] w-auto -translate-x-1/2 drop-shadow-[0_18px_24px_rgba(60,30,140,0.35)]"
          />
        </header>
      ) : (
        /* Chat banner: Namsan tower and blossoms under a purple wash, with the robot, the chat's name and its state */
        <header className={`relative shrink-0 overflow-hidden ${mode === "ask" || mode === "writing" || mode === "grammar" ? "h-[78px]" : "h-[136px]"} ${mode === "writing" || mode === "grammar" ? "bg-white" : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/vocab/seoul-blossom.webp"
            alt=""
            aria-hidden="true"
            className={`absolute inset-0 size-full object-cover object-[50%_30%] ${mode === "writing" || mode === "grammar" ? "hidden" : ""}`}
          />
          <div className={`absolute inset-0 bg-[linear-gradient(100deg,rgba(76,40,170,0.95)_0%,rgba(110,70,210,0.82)_45%,rgba(150,110,230,0.35)_100%)] rtl:bg-[linear-gradient(260deg,rgba(76,40,170,0.95)_0%,rgba(110,70,210,0.82)_45%,rgba(150,110,230,0.35)_100%)] ${mode === "writing" || mode === "grammar" ? "hidden" : ""}`} />
          <div className="relative flex items-center gap-3 px-4 pt-5">
            {back}
            <div className={`min-w-0 flex-1 ${mode === "writing" || mode === "grammar" ? "text-ink" : "text-white"}`}>
              <h1 className="truncate text-center font-display text-[16px] leading-tight font-extrabold">
                {title ?? "KoreaFarsi AI Chat"}
              </h1>
              <p className={`mt-0.5 flex items-center justify-center gap-1.5 text-[11px] ${mode === "writing" || mode === "grammar" ? "text-ink-soft" : "text-white/85"}`}>
                {mode === "ask" ? (fa ? "چت عمومی" : "General chat") : <>
                {mode === "writing" || mode === "grammar" ? (mode === "writing" ? fa ? "رایتینگ" : "Writing" : fa ? "گرامر" : "Grammar") : <>
                <span
                  className={`size-2.5 rounded-full ${online ? "bg-[#4ade80]" : "bg-white/50"}`}
                />
                {online
                  ? fa
                    ? "آنلاین"
                    : "Online"
                  : fa
                    ? "آفلاین"
                    : "Offline"}</>}</>}
              </p>
              {subtitle && mode !== "writing" && mode !== "grammar" && <p className="mt-0.5 text-[12px] text-white/85">{subtitle}</p>}
            </div>
            {mode === "ask" ? <Link href="/ai-hub/profile" aria-label={fa ? "پروفایل دستیار" : "Assistant profile"} className="shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"><CompanionAvatar size={40} ring /></Link> : <div className="flex items-center gap-2">{mode === "writing" || mode === "grammar" ? <Link href="/ai-hub/profile" aria-label={fa ? "پروفایل دستیار" : "Assistant profile"}><CompanionAvatar size={38} /></Link> : null}{menu}</div>}
          </div>
        </header>
      )}

      {/* The sheet the conversation sits on */}
      <div
        className={`relative flex flex-1 flex-col px-4 ${talk ? "-mt-12" : mode === "ask" ? "-mt-1 rounded-t-[22px] bg-[#f8f6fc] pt-5" : mode === "writing" || mode === "grammar" ? "bg-white pt-3" : "-mt-7 rounded-t-[30px] bg-[#f6f3fd] pt-5"}`}
      >
        <div className="flex flex-1 flex-col gap-5" aria-live="polite">
          {talk && (
            <TalkIntro
              fa={fa}
              title={
                topic === FREE_TOPIC
                  ? fa
                    ? "مکالمه آزاد"
                    : "Free talk"
                  : !topic
                    ? fa
                      ? "مکالمه موقعیتی"
                      : "Situational talk"
                    : known
                      ? fa
                        ? known.fa
                        : known.en
                      : fa
                        ? "مکالمه‌ی موضوعی"
                        : "Topic conversation"
              }
              body={
                !topic
                  ? fa
                    ? "یک موقعیت واقعی انتخاب کن؛ ربات نقش طرف مقابل را بازی می‌کند و اشتباه‌هایت را آرام اصلاح می‌کند."
                    : "Pick a real-life situation; the robot plays the other person and gently corrects you."
                  : topic === FREE_TOPIC
                    ? fa
                      ? "با هوش مصنوعی به کره‌ای صحبت کن. هر موضوعی که دوست داری!"
                      : "Talk with the AI in Korean, about anything you like!"
                    : known
                      ? fa
                        ? `نقش‌آفرینی در موقعیت واقعی · سطح ${levelName}`
                        : `Role-play a real situation · ${levelName}`
                      : fa
                        ? `تمرین با واژه‌های مرورشده · سطح ${levelName}`
                        : `Practise your reviewed words · ${levelName}`
              }
            />
          )}

          {talk && !topic && (
            <div className="rounded-[26px] bg-white p-4 shadow-[0_12px_30px_-18px_rgba(76,45,160,0.45)] ring-1 ring-[#efeaf8]">
              <p className="mb-2 text-[14px] font-bold text-[#1e1b4b]">
                {fa ? "سطح شما" : "Your level"}
              </p>
              <div className="mb-4 flex flex-wrap gap-2">
                {LEVELS.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setLevel(l.id)}
                    className={`rounded-full px-4 py-2 text-[14px] font-semibold transition ${level === l.id ? "bg-[linear-gradient(135deg,#9b6bff,#6a35e0)] text-white" : "bg-[#f3eefc] text-[#1e1b4b]"}`}
                  >
                    {fa ? l.fa : l.en}
                  </button>
                ))}
              </div>
              <p className="mb-2 text-[14px] font-bold text-[#1e1b4b]">
                {fa ? "یک موقعیت انتخاب کن" : "Pick a situation"}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {TALK_TOPICS.map((tp) => (
                  <button
                    key={tp.en}
                    type="button"
                    onClick={() => setTopic(tp.en)}
                    className="flex items-center gap-2 rounded-2xl bg-[#f8f6fe] px-3 py-3 text-start text-[14px] font-semibold text-[#1e1b4b] ring-1 ring-[#ece6fb] transition active:scale-95"
                  >
                    <span className="text-[22px]" aria-hidden="true">
                      {tp.emoji}
                    </span>
                    {fa ? tp.fa : tp.en}
                  </button>
                ))}
              </div>
            </div>
          )}

          {talk && topic && messages.length === 0 && online && (
            <div className="flex flex-col items-center gap-2">
              <p className="text-[13px] font-semibold text-[#6b6a80]">
                {fa
                  ? "با یکی از این‌ها شروع کن یا خودت بنویس:"
                  : "Start with one of these, or write your own:"}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {STARTERS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    lang="ko"
                    onClick={() => ask(s)}
                    className="rounded-full bg-white px-4 py-2.5 text-[15px] font-semibold text-[#1e1b4b] shadow-[0_6px_14px_-8px_rgba(60,30,120,0.35)] ring-1 ring-[#ece9f6] transition active:scale-95"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {mode === "ask" && messages.length === 0 && (
            <section className="flex min-h-[min(60dvh,520px)] flex-col items-center justify-center text-center">
              <div className="relative"><CompanionAvatar size={82} /><SparkleIcon width={17} height={17} className="absolute -start-5 top-1 text-[#e2a958]" /></div>
              <p lang="ko" dir="ltr" className="mt-5 text-[12px] font-semibold text-violet">안녕하세요!</p>
              <h2 className="mt-2 font-display text-2xl font-extrabold text-ink">{fa ? "سلام!" : "Hello!"}</h2>
              <p className="mt-2 max-w-xs text-[13px] leading-6 text-ink-soft">{fa ? "من دستیار اختصاصی کوریافارسی‌ام. چه کمکی می‌تونم بهت بکنم؟" : "I’m KoreaFarsi’s dedicated assistant. How can I help?"}</p>
              <p className="mt-5 text-[11px] text-ink-soft">{fa ? "برای شروع، بپرس یا انتخاب کن" : "Ask a question or choose a topic"}</p>
              <div className="mt-2 flex max-w-[330px] flex-wrap justify-center gap-2">
                {chips.map(({ Icon, label }, index) => <button key={label} type="button" onClick={() => ask(label)} disabled={!online} className={`inline-flex items-center gap-1 rounded-full border border-violet/10 px-2.5 py-1.5 text-[10px] font-semibold text-ink-soft transition hover:bg-white disabled:opacity-60 ${["bg-violet/10", "bg-teal/10", "bg-blush-soft"][index % 3]}`}><Icon size={13} />{label}</button>)}
              </div>
            </section>
          )}
          {(mode === "writing" || mode === "grammar") && messages.length === 0 && <section className="rounded-[22px] border border-[#f5e1e9] bg-[linear-gradient(120deg,#fff,#fff1f5)] p-4 shadow-soft">
            <div className="flex items-center gap-3">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-[#c8788a] shadow-soft"><PencilIcon width={26} height={26} /></span>
              <div><h2 className="text-[15px] font-bold text-ink">{mode === "writing" ? fa ? "با خیال راحت بنویس" : "Write with confidence" : fa ? "گرامر رو با دستیار یاد بگیر" : "Learn grammar with your assistant"}</h2><p className="mt-1 text-[11px] leading-5 text-ink-soft">{subtitle}</p></div>
            </div>
          </section>}

          {messages.map((msg, i) => {
            const streaming = busy && i === lastIndex;
            if (talk) {
              if (msg.role === "user") {
                const next = messages[i + 1];
                const me =
                  next && next.role === "assistant" && !next.error
                    ? parseTalk(next.content).me
                    : null;
                return (
                  <TalkUser
                    key={i}
                    text={msg.content}
                    translation={me}
                    at={msg.at ? time.format(msg.at) : null}
                    avatar={userAvatar}
                    initial={userInitial}
                    label={t.you}
                  />
                );
              }
              if (msg.error || !msg.content)
                return (
                  <TalkRobot key={i} label={t.assistant}>
                    {msg.error ? (
                      <p className="text-danger">{msg.content}</p>
                    ) : (
                      <TypingDots label={t.typing} />
                    )}
                  </TalkRobot>
                );
              const r = parseTalk(msg.content);
              return (
                <TalkRobot
                  key={i}
                  label={t.assistant}
                  at={msg.at && !streaming ? time.format(msg.at) : null}
                >
                  {r.fix.map((f, k) => (
                    <p
                      key={k}
                      dir="auto"
                      className="mb-2 rounded-2xl bg-[#fff7e6] px-3 py-2 text-[13.5px] leading-6 text-[#7a4b00] ring-1 ring-[#fde7b0]"
                    >
                      ✏️ {f}
                    </p>
                  ))}
                  {r.ko ? (
                    <div className="flex items-start gap-2" dir="ltr">
                      <p
                        lang="ko"
                        className="min-w-0 flex-1 text-[17px] leading-8 font-semibold whitespace-pre-wrap text-[#1e1b4b]"
                      >
                        {r.ko}
                      </p>
                      {!streaming && <SpeakButton text={r.ko} lang="ko-KR" />}
                    </div>
                  ) : (
                    <TypingDots label={t.typing} />
                  )}
                  {r.tr && (
                    <p
                      dir="auto"
                      className="mt-1.5 text-[14px] leading-7 text-[#6b6a80]"
                    >
                      {r.tr}
                    </p>
                  )}
                </TalkRobot>
              );
            }
            return msg.role === "user" ? (
              <UserBubble
                key={i}
                text={msg.content}
                at={msg.at ? time.format(msg.at) : null}
                label={t.you}
              />
            ) : (
              <AnswerRow key={i} error={msg.error} label={t.assistant}>
                {msg.content ? (
                  msg.error ? (
                    <p>{msg.content}</p>
                  ) : (
                    <RichText text={msg.content} variant="card" />
                  )
                ) : (
                  <TypingDots label={t.typing} />
                )}
                {msg.content && !msg.error && (
                  <ActionRow
                    text={msg.content}
                    lang={speechLang}
                    at={msg.at && !streaming ? time.format(msg.at) : null}
                    liked={feedback[i] ?? null}
                    onFeedback={(v) =>
                      setFeedback((f) => ({ ...f, [i]: f[i] === v ? null : v }))
                    }
                    disabled={streaming}
                  />
                )}
              </AnswerRow>
            );
          })}

          {status && !status.configured && (
            <SystemNote>{t.notConfigured}</SystemNote>
          )}
          {limitReached && (
            <SystemNote>
              {fmt(t.limitReached, {
                limit: formatNumber(status?.limit ?? 10, locale),
              })}{" "}
              <Link href="/account/help" className="font-semibold underline">
                {t.contactTeam}
              </Link>
            </SystemNote>
          )}
          {/* scroll target sits clear of the sticky composer */}
          <div ref={bottomRef} className="scroll-mb-32" />
        </div>

        {/* Composer: white pill with plus, the text, a mic, and the round purple send button */}
        <div className={`sticky bottom-0 z-10 -mx-4 mt-3 px-4 pt-5 pb-[max(env(safe-area-inset-bottom),0.75rem)] ${mode === "writing" || mode === "grammar" ? "bg-gradient-to-t from-white from-70% to-transparent" : "bg-gradient-to-t from-[#f6f3fd] from-70% to-transparent"}`}>
          {mode === "writing" && (
            <div className="mb-2 flex gap-2" dir="rtl">
              {(["53", "54"] as const).map((q) => (
                <button key={q} type="button" onClick={() => setWritingQuestion(q)} className={`flex-1 rounded-full border px-3 py-2 text-[11px] font-bold ${writingQuestion === q ? "border-[#ecc5d1] bg-[#fff1f5] text-[#c8788a]" : "border-line bg-white text-ink-soft"}`}>
                  سؤال {q} · سقف {q === "53" ? 400 : 800} کاراکتر
                </button>
              ))}
            </div>
          )}
          <form
            onSubmit={onSubmit}
            dir="ltr"
            className="flex items-center gap-2 rounded-full bg-white p-2 shadow-[0_16px_36px_-16px_rgba(60,30,120,0.4)] ring-1 ring-[#ece9f6]"
          >
            <button
              type="button"
              aria-label={t.newChat}
              title={t.newChat}
              onClick={newChat}
              disabled={busy || messages.length === 0}
              className="grid size-12 shrink-0 place-items-center rounded-full bg-[#f3eefc] text-[#1e1b4b] transition active:scale-95 disabled:opacity-60"
            >
              <PlusI size={24} />
            </button>
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder={
                talk
                  ? fa
                    ? "به کره‌ای بنویس یا بگو…"
                    : "Write or say it in Korean…"
                  : fa
                    ? "سوال خود را بنویسید…"
                    : t.placeholder
              }
              aria-label={t.placeholder}
              rows={1}
              maxLength={maxChars + 200}
              disabled={inputOff}
              dir="auto"
              className="max-h-36 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-2 py-2.5 text-[15px] text-[#1e1b4b] outline-none [field-sizing:content] placeholder:text-[#a6a3b8] disabled:opacity-60"
            />
            {mode === "writing" && <span className="shrink-0 self-end pb-3 text-[11px] text-ink-soft" dir="rtl">{[...input].length}/{maxChars}</span>}
            {canDictate && (
              <button
                type="button"
                aria-label={fa ? "گفتن با صدا" : "Dictate"}
                aria-pressed={listening}
                onClick={dictate}
                disabled={inputOff || busy}
                className={`grid size-11 shrink-0 place-items-center rounded-full transition active:scale-95 disabled:opacity-50 ${listening ? "animate-pulse bg-[#ede5ff] text-[#7c4dff]" : "text-[#1e1b4b]"}`}
              >
                <MicI size={23} />
              </button>
            )}
            <button
              type="submit"
              disabled={disabled || !input.trim()}
              aria-label={t.send}
              className="grid size-14 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#9b6bff,#6a35e0)] text-white shadow-[0_10px_22px_-8px_rgba(106,53,224,0.85)] transition active:scale-95 disabled:opacity-45"
            >
              <PlaneI size={24} />
            </button>
          </form>
          {(mode === "ask" || mode === "writing" || mode === "grammar") && <nav aria-label={fa ? "بخش‌های دستیار" : "Assistant modes"} className="mt-2 grid grid-cols-4 gap-1 rounded-full border border-line bg-white p-1 text-center text-[10px] font-semibold text-ink-soft">
            <Link href="/ai-hub/chat" aria-current={mode === "ask" ? "page" : undefined} className={`rounded-full px-1 py-2 ${mode === "ask" ? "bg-violet/10 text-violet" : ""}`}>{fa ? "چت" : "Chat"}</Link>
            <Link href="/ai-hub/writing" aria-current={mode === "writing" ? "page" : undefined} className={`rounded-full px-1 py-2 ${mode === "writing" ? "bg-[#fff1f5] text-[#c8788a]" : ""}`}>{fa ? "رایتینگ" : "Writing"}</Link>
            <Link href="/ai-hub/grammar" aria-current={mode === "grammar" ? "page" : undefined} className={`rounded-full px-1 py-2 ${mode === "grammar" ? "bg-violet/10 text-violet" : ""}`}>{fa ? "گرامر" : "Grammar"}</Link>
            <Link href="/ai-hub/speak" className="rounded-full px-1 py-2">{fa ? "مکالمه" : "Conversation"}</Link>
          </nav>}
          <p className="mt-2 px-3 text-center text-[11px] leading-5 text-[#77718d]">{talk ? (fa ? "ترجمه‌ها با هوش مصنوعی است." : "Translations are generated by AI.") : t.disclaimer}</p>
          {mode !== "ask" && mode !== "grammar" && status?.miniTrial?.requiresLogin && <p className="mt-1 px-3 text-[11px] leading-5 text-[#6b6480]" dir="rtl">برای شروع تست رایگان دستیار، <Link href="/auth/login?next=%2Fai-hub" className="font-semibold text-violet underline">وارد حساب شو</Link>.</p>}
          {dailyChatLimit && <p className="mt-2 rounded-xl bg-[#f3edff] px-3 py-2 text-xs leading-6 text-[#49337d]" dir="rtl">سقف امروزت، یعنی ۲۰ پیام چت عمومی، پر شده. فردا دوباره می‌تونی از چت عمومی استفاده کنی.</p>}
          {trialLimit && <p className="mt-2 rounded-xl bg-[#f3edff] px-3 py-2 text-xs leading-6 text-[#49337d]" dir="rtl">سهمیهٔ این بخش تموم شده. برای ادامه، <Link href="/ai-hub/plans" className="font-bold underline">یکی از پلن‌های دستیار رو ببین</Link>.</p>}
          {notice && <p className="mt-1 px-3 text-xs text-danger">{notice}</p>}
        </div>
      </div>
    </div>
  );
}

const GLASS =
  "grid size-11 shrink-0 place-items-center rounded-full bg-white/18 text-white ring-1 ring-white/30 backdrop-blur-md transition active:scale-95";

/** The card under the robot that says what this conversation is. */
function TalkIntro({
  title,
  body,
  fa,
}: {
  title: string;
  body: string;
  fa: boolean;
}) {
  return (
    <section className="relative z-10 mx-auto w-full max-w-sm rounded-[24px] bg-white/90 px-5 py-4 text-center shadow-[0_16px_36px_-18px_rgba(76,45,160,0.5)] ring-1 ring-white backdrop-blur-md">
      <SparkleIcon
        width={20}
        height={20}
        className="absolute end-4 top-4 text-[#8b5cf6]"
      />
      <h2 className="font-display text-[18px] font-extrabold text-[#1e1b4b]">
        {title}
      </h2>
      <p
        className="mt-1 text-[14px] leading-7 text-[#6b6a80]"
        dir={fa ? "rtl" : "ltr"}
      >
        {body}
      </p>
    </section>
  );
}

/** The learner's line in a conversation: lavender bubble with their picture, a translation, the time and ticks. */
function TalkUser({
  text,
  translation,
  at,
  avatar,
  initial,
  label,
}: {
  text: string;
  translation: string | null;
  at: string | null;
  avatar: string | null;
  initial: string;
  label: string;
}) {
  return (
    <div dir="ltr" className="flex items-start justify-end gap-2">
      <div
        role="group"
        aria-label={label}
        className="max-w-[78%] rounded-[24px] rounded-tr-lg bg-[#ebe4fc] px-4 pt-3 pb-2 ring-1 ring-[#ddd2f7] shadow-[0_10px_22px_-16px_rgba(76,45,160,0.5)]"
      >
        <p
          dir="auto"
          className="text-[16px] leading-7 font-semibold whitespace-pre-wrap text-[#1e1b4b]"
        >
          {text}
        </p>
        <div className="mt-1 flex items-end justify-between gap-3">
          <span className="flex shrink-0 items-center gap-1 text-[11.5px] text-[#8a86a3]">
            {at}
            <span className="text-[#7c4dff]">
              <DoubleCheckI size={16} />
            </span>
          </span>
          {translation && (
            <p dir="auto" className="text-[13px] leading-6 text-[#6b6a80]">
              {translation}
            </p>
          )}
        </div>
      </div>
      {avatar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={avatar}
          alt=""
          aria-hidden="true"
          className="size-11 shrink-0 rounded-full object-cover ring-2 ring-white shadow-[0_6px_14px_-8px_rgba(76,45,160,0.6)]"
        />
      ) : (
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#f9a8d4,#a78bfa)] text-[16px] font-bold text-white ring-2 ring-white"
        >
          {initial || "🙂"}
        </span>
      )}
    </div>
  );
}

/** The robot's line in a conversation: its face and a white card (Korean, speaker, translation, time). */
function TalkRobot({
  children,
  at,
  label,
}: {
  children: ReactNode;
  at?: string | null;
  label?: string;
}) {
  return (
    <div dir="ltr" className="flex items-start gap-2">
      <CompanionAvatar size={44} />
      <div
        role="group"
        aria-label={label}
        className="min-w-0 max-w-[82%] rounded-[24px] rounded-tl-lg bg-white px-4 py-3 shadow-[0_14px_34px_-20px_rgba(76,45,160,0.45)] ring-1 ring-[#f0ecfa]"
      >
        {children}
        {at && <p className="mt-1 text-[11.5px] text-[#a6a3b8]">{at}</p>}
      </div>
    </div>
  );
}

function SpeakButton({ text, lang }: { text: string; lang: string }) {
  const [on, setOn] = useState(false);
  return (
    <button
      type="button"
      aria-label="listen"
      aria-pressed={on}
      onClick={() => {
        if (on) {
          window.speechSynthesis?.cancel();
          return setOn(false);
        }
        if (speak(text, lang, () => setOn(false))) setOn(true);
      }}
      className={`mt-1 grid size-9 shrink-0 place-items-center rounded-full transition active:scale-90 ${on ? "bg-[#f3eefc] text-[#7c4dff]" : "text-[#3b3760]"}`}
    >
      <SpeakerI size={20} />
    </button>
  );
}

/** The learner's message: a lavender bubble on the right, with the time and a double tick. */
function UserBubble({
  text,
  at,
  label,
}: {
  text: string;
  at: string | null;
  label: string;
}) {
  return (
    <div dir="ltr" className="flex justify-end">
      <div
        role="group"
        aria-label={label}
        className="max-w-[85%] rounded-[26px] rounded-tr-lg bg-[#ebe4fc] px-5 pt-3.5 pb-2.5 text-[#1e1b4b] ring-1 ring-[#ddd2f7] shadow-[0_10px_22px_-16px_rgba(76,45,160,0.5)]"
      >
        <p
          dir="auto"
          className="text-[15.5px] leading-7 font-semibold whitespace-pre-wrap"
        >
          {text}
        </p>
        {at && (
          <p className="mt-1 flex items-center justify-end gap-1.5 text-[12px] text-[#8a86a3]">
            {at}
            <span className="text-[#7c4dff]">
              <DoubleCheckI size={17} />
            </span>
          </p>
        )}
      </div>
    </div>
  );
}

/** An answer: the robot's face on the left and a white card with the reply. */
function AnswerRow({
  children,
  error,
  label,
}: {
  children: ReactNode;
  error?: boolean;
  label?: string;
}) {
  return (
    <div dir="ltr" className="flex items-start gap-2">
      <CompanionAvatar size={42} />
      <div
        role="group"
        aria-label={label}
        dir="auto"
        className={`min-w-0 max-w-[88%] flex-1 rounded-[28px] rounded-tl-lg px-5 py-4 text-[15px] leading-7 ${
          error
            ? "bg-danger-soft text-danger"
            : "bg-white text-[#1e1b4b] shadow-[0_14px_34px_-20px_rgba(76,45,160,0.45)] ring-1 ring-[#f0ecfa]"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

/** Under each answer: like, dislike, copy, share, read aloud, and the time. */
function ActionRow({
  text,
  lang,
  at,
  liked,
  onFeedback,
  disabled,
}: {
  text: string;
  lang: string;
  at: string | null;
  liked: "up" | "down" | null;
  onFeedback: (v: "up" | "down") => void;
  disabled?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const btn =
    "grid size-10 place-items-center rounded-full bg-white text-[#3b3760] ring-1 ring-[#ece9f6] transition active:scale-90 disabled:opacity-40";
  const on = "text-[#7c4dff] ring-[#cbb8fb] bg-[#f3eefc]";

  return (
    <div
      dir="ltr"
      className="mt-3 flex items-center gap-2 border-t border-[#f1eef8] pt-3"
    >
      <button
        type="button"
        aria-label="like"
        aria-pressed={liked === "up"}
        disabled={disabled}
        onClick={() => onFeedback("up")}
        className={`${btn} ${liked === "up" ? on : ""}`}
      >
        <ThumbUpI size={19} />
      </button>
      <button
        type="button"
        aria-label="dislike"
        aria-pressed={liked === "down"}
        disabled={disabled}
        onClick={() => onFeedback("down")}
        className={`${btn} ${liked === "down" ? on : ""}`}
      >
        <ThumbDownI size={19} />
      </button>
      <button
        type="button"
        aria-label="copy"
        disabled={disabled}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(plain(text));
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          } catch {}
        }}
        className={`${btn} ${copied ? on : ""}`}
      >
        <CopyI size={18} />
      </button>
      <button
        type="button"
        aria-label="share"
        disabled={disabled}
        onClick={() => navigator.share?.({ text: plain(text) }).catch(() => {})}
        className={btn}
      >
        <ShareI size={19} />
      </button>
      <button
        type="button"
        aria-label="read aloud"
        aria-pressed={speaking}
        disabled={disabled}
        onClick={() => {
          if (speaking) {
            window.speechSynthesis?.cancel();
            return setSpeaking(false);
          }
          if (speak(plain(text), lang, () => setSpeaking(false)))
            setSpeaking(true);
        }}
        className={`${btn} ${speaking ? on : ""}`}
      >
        <SpeakerI size={19} />
      </button>
      {at && <span className="ms-auto text-[12px] text-[#a6a3b8]">{at}</span>}
    </div>
  );
}

/** The Korean tutor's robot face. One face for every state. */
function CompanionAvatar({
  size,
  ring = false,
}: {
  size: number;
  ring?: boolean;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/ai-hub/approved-mini-avatar.svg"
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      className={`shrink-0 rounded-full bg-[#f7efff] object-cover ${ring ? "ring-[3px] ring-white/70 shadow-[0_8px_20px_-8px_rgba(30,10,80,0.3)]" : "ring-2 ring-[#e7defc] shadow-[0_6px_14px_-8px_rgba(76,45,160,0.25)]"}`}
      style={{ width: size, height: size }}
    />
  );
}

function SystemNote({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-[20px] bg-white px-4 py-3 text-sm leading-6 text-[#6b6a80] ring-1 ring-[#efeaf8]">
      <SparkleIcon
        width={18}
        height={18}
        className="mt-0.5 shrink-0 text-[#8b5cf6]"
      />
      <p>{children}</p>
    </div>
  );
}

function TypingDots({ label }: { label: string }) {
  return (
    <span
      className="flex items-center gap-1.5 py-2"
      role="status"
      aria-label={label}
    >
      {[0, 150, 300].map((d) => (
        <span
          key={d}
          className="size-2 animate-bounce rounded-full bg-[#b9a6f2]"
          style={{ animationDelay: `${d}ms` }}
        />
      ))}
    </span>
  );
}
