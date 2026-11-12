"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { SparkleIcon } from "@/components/icons";
import { BackI, BookI, BookmarkI, ChatBubbleI, CopyI, LayersI, MoreI, PlusI, SendI, ShareI, SpeakerI, ThumbDownI, ThumbUpI } from "./chat-icons";
import { STREAM_ERROR_MARKER } from "@/lib/chat-agent/protocol";
import { fmt, formatNumber } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/client";
import { RichText } from "./RichText";

type Message = { role: "user" | "assistant"; content: string; error?: boolean };
type Status = { configured: boolean; remaining: number | null; limit: number | null };

type Mode = "ask" | "talk";
type Level = "beginner" | "elementary" | "intermediate" | "advanced";
const storageKey = (mode: Mode) => (mode === "ask" ? "kf:chat:v1" : "kf:chat:talk:v1");
const CFG_KEY = "kf:chat:talk-cfg";
const LEVELS: { id: Level; fa: string; en: string }[] = [
  { id: "beginner", fa: "مبتدی", en: "Beginner" },
  { id: "elementary", fa: "مقدماتی", en: "Elementary" },
  { id: "intermediate", fa: "متوسط", en: "Intermediate" },
  { id: "advanced", fa: "پیشرفته", en: "Advanced" },
];
const TOPICS: { fa: string; en: string }[] = [
  { fa: "معرفی خود", en: "Introducing myself" },
  { fa: "کافه و سفارش غذا", en: "Café and ordering food" },
  { fa: "خرید", en: "Shopping" },
  { fa: "سفر و مسیریابی", en: "Travel and directions" },
  { fa: "تاکسی و مترو", en: "Taxi and subway" },
  { fa: "دوستی و سرگرمی", en: "Friends and hobbies" },
  { fa: "کار و تحصیل", en: "Work and study" },
  { fa: "سلامتی و دکتر", en: "Health and the doctor" },
];
const MAX_CHARS = 1000;

function loadHistory(mode: Mode): Message[] {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(storageKey(mode)) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x?.content === "string") : [];
  } catch {
    return [];
  }
}

/** What the assistant is doing right now, for a companion (the AI Hub robot) to act out. */
export type ChatMood = "idle" | "listen" | "think" | "speak" | "error" | "limit";

export function ChatBox({ hideHeader = false, onMood }: { hideHeader?: boolean; onMood?: (mood: ChatMood) => void } = {}) {
  const { m, locale } = useI18n();
  const t = m.chat;
  const [messages, setMessages] = useState<Message[]>([]);
  // Nothing is saved until this tab's conversation has been read back, so an early empty state can't overwrite it.
  const [loaded, setLoaded] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [mode, setMode] = useState<Mode>("ask");
  const [level, setLevel] = useState<Level>("beginner");
  const [topic, setTopic] = useState("");
  const fa = locale !== "en";
  const [feedback, setFeedback] = useState<Record<number, "up" | "down" | null>>({});

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    // Restore this tab's conversation (sessionStorage is browser-only).
     
    let m: Mode = "ask";
    try {
      const cfg = JSON.parse(sessionStorage.getItem(CFG_KEY) ?? "{}");
      if (cfg.mode === "talk") m = "talk";
      if (typeof cfg.topic === "string") setTopic(cfg.topic);
      if (LEVELS.some((l) => l.id === cfg.level)) setLevel(cfg.level);
    } catch {}
    // A link from the vocabulary review (?talk=…) opens a conversation on that topic with those words.
    const linked = new URLSearchParams(window.location.search).get("talk");
    if (linked) {
      m = "talk";
      setTopic(linked.slice(0, 300));
      setMode(m);
      setMessages([]);
      setLoaded(true);
      return;
    }
    setMode(m);
    setMessages(loadHistory(m));
    setLoaded(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      sessionStorage.setItem(CFG_KEY, JSON.stringify({ mode, level, topic }));
    } catch {}
  }, [mode, level, topic, loaded]);

  useEffect(() => {
    if (!loaded) return;
    let cancelled = false;
    fetch(`/api/chat?mode=${mode}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => !cancelled && setStatus({ configured: Boolean(d.configured), remaining: d.remaining ?? null, limit: d.limit ?? null }))
      .catch(() => !cancelled && setStatus({ configured: false, remaining: null, limit: null }));
    return () => {
      cancelled = true;
    };
  }, [mode, loaded]);

  function switchMode(next: Mode) {
    if (next === mode || busy) return;
    setMode(next);
    setMessages(loadHistory(next));
    setNotice(null);
    setFeedback({});
  }

  useEffect(() => {
    if (!loaded) return;
    try {
      sessionStorage.setItem(storageKey(mode), JSON.stringify(messages.filter((x) => !x.error).slice(-30)));
    } catch {}
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loaded, mode]);

  const limitReached = status?.remaining === 0;
  const disabled = busy || !status?.configured || limitReached;

  const last = messages[messages.length - 1];
  const mood: ChatMood = limitReached ? "limit" : busy ? (last?.content ? "speak" : "think") : last?.error ? "error" : input.trim() ? "listen" : "idle";
  useEffect(() => {
    onMood?.(mood);
  }, [mood, onMood]);

  async function ask(question: string) {
    const q = question.trim();
    if (!q || disabled || (mode === "talk" && !topic)) return;
    if (q.length > MAX_CHARS) return setNotice(fmt(t.tooLong, { n: formatNumber(MAX_CHARS, locale) }));

    setNotice(null);
    setInput("");
    const history = messages.filter((x) => !x.error).map(({ role, content }) => ({ role, content }));
    setMessages((prev) => [...prev, { role: "user", content: q }, { role: "assistant", content: "" }]);
    setBusy(true);

    const setLast = (patch: Partial<Message>) =>
      setMessages((prev) => prev.map((msg, i) => (i === prev.length - 1 ? { ...msg, ...patch } : msg)));

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, history, mode, level, topic }),
      });

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        if (res.status === 429) {
          setStatus((s) => (s ? { ...s, remaining: 0, limit: data.limit ?? s.limit } : s));
          setMessages((prev) => prev.slice(0, -2));
          return;
        }
        if (res.status === 503) setStatus((s) => (s ? { ...s, configured: false } : s));
        setLast({ content: t.error, error: true });
        return;
      }

      const remaining = Number(res.headers.get("X-Chat-Remaining"));
      if (!Number.isNaN(remaining)) setStatus((s) => (s ? { ...s, remaining } : s));

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let text = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
        const failed = text.includes(STREAM_ERROR_MARKER);
        const clean = text.replace(STREAM_ERROR_MARKER, "");
        setLast(failed && !clean.trim() ? { content: t.error, error: true } : { content: clean });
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
    if (mode === "talk") setTopic("");
    setMessages([]);
    setNotice(null);
    setFeedback({});
  }

  const chips = [
    { Icon: ChatBubbleI, label: t.suggestions[0] },
    { Icon: BookI, label: t.suggestions[1] },
    { Icon: LayersI, label: t.suggestions[2] },
  ].filter((c) => c.label);

  return (
    <div className="flex min-h-[calc(100dvh-12rem)] flex-col">
      {/* Header: back, the tutor with its online dot, speaker and more */}
      {!hideHeader && (
        <header className="mb-3 flex items-center gap-3">
          {messages.length > 0 ? (
            <button type="button" onClick={newChat} disabled={busy} aria-label={t.newChat} className={`${ROUND} disabled:opacity-50`}>
              <MoreI size={21} />
            </button>
          ) : (
            <span className={ROUND} aria-hidden="true">
              <MoreI size={21} />
            </span>
          )}
          <button type="button" aria-label="sound" className={ROUND}>
            <SpeakerI size={21} />
          </button>
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="min-w-0">
              <h1 className="truncate font-display text-[18px] leading-tight font-extrabold text-[#1b1340]">{t.title}</h1>
              <p className="flex items-center gap-1.5 text-xs text-[#6b6a80]">
                <span className="size-2 rounded-full bg-[#22c55e]" />
                {locale === "en" ? "Online" : "آنلاین"}
              </p>
            </div>
            <div className="relative shrink-0">
              <CompanionAvatar size={52} />
              <span className="absolute end-0 bottom-0 size-3 rounded-full border-2 border-white bg-[#22c55e]" />
            </div>
          </div>
          <Link href="/ai-hub" aria-label="back" className={ROUND}>
            <BackI size={22} />
          </Link>
        </header>
      )}

      {/* What the AI is for: answering questions, or a topic conversation at the learner's level */}
      <div className="mb-3 flex rounded-full bg-white p-1 shadow-[0_8px_20px_-12px_rgba(60,30,120,0.35)] ring-1 ring-[#ece9f6]" role="tablist">
        {([["ask", fa ? "پرسش و پاسخ" : "Ask"], ["talk", fa ? "مکالمه موضوعی" : "Conversation"]] as const).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={mode === id} onClick={() => switchMode(id)} disabled={busy} className={`flex-1 rounded-full px-3 py-2 text-[14px] font-bold transition ${mode === id ? "bg-[linear-gradient(135deg,#9b5cff,#6a2fd6)] text-white" : "text-[#6b6a80]"}`}>
            {label}
          </button>
        ))}
      </div>

      {/* Conversation */}
      <div className="flex flex-1 flex-col gap-4" aria-live="polite">
        {mode === "talk" && !topic ? (
          <div className="rounded-3xl bg-white p-4 shadow-[0_10px_26px_-16px_rgba(60,30,120,0.4)] ring-1 ring-[#ece9f6]">
            <p className="mb-2 text-[14px] font-bold text-[#1b1340]">{fa ? "سطح شما" : "Your level"}</p>
            <div className="mb-4 flex flex-wrap gap-2">
              {LEVELS.map((l) => (
                <button key={l.id} type="button" onClick={() => setLevel(l.id)} className={`rounded-full px-4 py-2 text-[14px] font-semibold ${level === l.id ? "bg-[#6a2fd6] text-white" : "bg-[#f3f0fb] text-[#1b1340]"}`}>
                  {fa ? l.fa : l.en}
                </button>
              ))}
            </div>
            <p className="mb-2 text-[14px] font-bold text-[#1b1340]">{fa ? "موضوع مکالمه" : "Topic"}</p>
            <div className="flex flex-wrap gap-2">
              {TOPICS.map((tp) => (
                <button
                  key={tp.en}
                  type="button"
                  disabled={!status?.configured || limitReached}
                  onClick={() => {
                    setTopic(tp.en);
                    setMessages([]);
                    setTimeout(() => ask("안녕하세요!"), 0);
                  }}
                  className="rounded-full bg-white px-4 py-2.5 text-[14px] font-semibold text-[#1b1340] shadow-[0_6px_14px_-8px_rgba(60,30,120,0.35)] ring-1 ring-[#ece9f6] transition active:scale-95 disabled:opacity-50"
                >
                  {fa ? tp.fa : tp.en}
                </button>
              ))}
            </div>
          </div>
        ) : mode === "talk" ? (
          <p className="rounded-2xl bg-[#f3f0fb] px-4 py-2 text-[13px] text-[#6b6a80]">
            {fa ? "موضوع: " : "Topic: "}
            <b className="text-[#1b1340]">{(TOPICS.find((x) => x.en === topic) ?? { fa: topic, en: topic })[fa ? "fa" : "en"]}</b> · {(LEVELS.find((l) => l.id === level) ?? LEVELS[0])[fa ? "fa" : "en"]}
            {messages.length === 0 && status?.configured && !limitReached && (
              <button type="button" onClick={() => ask("안녕하세요!")} className="ms-2 rounded-full bg-[#6a2fd6] px-3 py-1 text-[12px] font-bold text-white">
                {fa ? "شروع مکالمه" : "Start"}
              </button>
            )}
          </p>
        ) : null}
        {mode === "ask" && (
        <Bubble role="assistant" label={t.assistant}>
          <p className="my-1">{t.welcome}</p>
          {messages.length === 0 && status?.configured && !limitReached && (
            <div className="mt-3 flex flex-wrap gap-2">
              {chips.map(({ Icon, label }) => (
                <button key={label} type="button" onClick={() => ask(label)} className="flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-[14px] font-semibold text-[#1b1340] shadow-[0_6px_14px_-8px_rgba(60,30,120,0.35)] transition active:scale-95">
                  <span className="text-[#8b4dff]">
                    <Icon size={18} />
                  </span>
                  {label}
                </button>
              ))}
            </div>
          )}
        </Bubble>
        )}

        {messages.map((msg, i) => {
          const isLast = i === messages.length - 1;
          return (
            <div key={i} className="flex flex-col gap-2">
              <Bubble role={msg.role} label={msg.role === "user" ? t.you : t.assistant} error={msg.error}>
                {msg.content ? (
                  msg.role === "assistant" ? <RichText text={msg.content} /> : <p className="my-1 whitespace-pre-wrap">{msg.content}</p>
                ) : (
                  <TypingDots label={t.typing} />
                )}
              </Bubble>
              {msg.role === "assistant" && msg.content && !msg.error && (
                <ActionRow text={msg.content} liked={feedback[i] ?? null} onFeedback={(v) => setFeedback((f) => ({ ...f, [i]: f[i] === v ? null : v }))} disabled={busy && isLast} />
              )}
            </div>
          );
        })}

        {status && !status.configured && <SystemNote>{t.notConfigured}</SystemNote>}
        {limitReached && (
          <SystemNote>
            {fmt(t.limitReached, { limit: formatNumber(status?.limit ?? 10, locale) })}{" "}
            <Link href="/account/help" className="font-semibold underline">
              {t.contactTeam}
            </Link>
          </SystemNote>
        )}
        {/* scroll target sits clear of the sticky composer */}
        <div ref={bottomRef} className="scroll-mb-44" />
      </div>

      {/* Composer: a white pill with plus on the left and a purple send button */}
      <div className="sticky bottom-[4.5rem] z-10 -mx-4 mt-2 bg-gradient-to-t from-white from-75% to-transparent px-4 pt-5 pb-3">
        <form onSubmit={onSubmit} className="flex items-center gap-2 rounded-full bg-white p-2 shadow-[0_14px_34px_-14px_rgba(60,30,120,0.35)] ring-1 ring-[#ece9f6]">
          <button
            type="submit"
            disabled={disabled || !input.trim()}
            aria-label={t.send}
            className="grid size-11 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#9b5cff,#6a2fd6)] text-white shadow-[0_8px_18px_-8px_rgba(106,47,214,0.8)] transition active:scale-95 disabled:opacity-40"
          >
            <SendI size={20} />
          </button>
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={t.placeholder}
            aria-label={t.placeholder}
            rows={1}
            maxLength={MAX_CHARS + 200}
            disabled={!status?.configured || limitReached || (mode === "talk" && !topic)}
            dir="auto"
            className="max-h-36 min-h-11 flex-1 resize-none bg-transparent px-2 py-2.5 text-[15px] text-[#1b1340] outline-none [field-sizing:content] placeholder:text-[#a6a3b8] disabled:opacity-60"
          />
          <button type="button" aria-label="more" className="grid size-11 shrink-0 place-items-center rounded-full bg-[#f3f0fb] text-[#1b1340]">
            <PlusI size={22} />
          </button>
        </form>
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 text-[11px] text-[#a6a3b8]">
          <span>{t.disclaimer}</span>
          {status?.configured && status.remaining !== null && status.limit !== null && (
            <span className="font-medium">
              {fmt(t.remaining, { n: formatNumber(status.remaining, locale), limit: formatNumber(status.limit, locale) })}
            </span>
          )}
        </div>
        {notice && <p className="mt-1 px-3 text-xs text-danger">{notice}</p>}
      </div>
    </div>
  );
}

const ROUND = "grid size-11 shrink-0 place-items-center rounded-full bg-white text-[#1b1340] shadow-[0_8px_20px_-12px_rgba(60,30,120,0.35)] transition active:scale-95";

/** Under each answer: copy, share, bookmark (this device) and thumbs up/down. */
function ActionRow({ text, liked, onFeedback, disabled }: { text: string; liked: "up" | "down" | null; onFeedback: (v: "up" | "down") => void; disabled?: boolean }) {
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const btn = "grid size-11 place-items-center rounded-full bg-white text-[#1b1340] shadow-[0_8px_18px_-12px_rgba(60,30,120,0.35)] transition active:scale-90 disabled:opacity-40";
  return (
    <div className="flex flex-row-reverse items-center justify-end gap-2.5 ps-12">
      <button type="button" aria-label="bookmark" aria-pressed={saved} onClick={() => setSaved((x) => !x)} disabled={disabled} className={btn}>
        <span className={saved ? "text-[#8b4dff]" : ""}>
          <BookmarkI size={20} />
        </span>
      </button>
      <button
        type="button"
        aria-label="copy"
        disabled={disabled}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          } catch {}
        }}
        className={btn}
      >
        <span className={copied ? "text-[#8b4dff]" : ""}>
          <CopyI size={19} />
        </span>
      </button>
      <button
        type="button"
        aria-label="share"
        disabled={disabled}
        onClick={() => navigator.share?.({ text }).catch(() => {})}
        className={btn}
      >
        <ShareI size={20} />
      </button>
      <button type="button" aria-label="like" aria-pressed={liked === "up"} disabled={disabled} onClick={() => onFeedback("up")} className={btn}>
        <span className={liked === "up" ? "text-[#8b4dff]" : ""}>
          <ThumbUpI size={20} />
        </span>
      </button>
      <button type="button" aria-label="dislike" aria-pressed={liked === "down"} disabled={disabled} onClick={() => onFeedback("down")} className={btn}>
        <span className={liked === "down" ? "text-[#8b4dff]" : ""}>
          <ThumbDownI size={20} />
        </span>
      </button>
    </div>
  );
}

function Bubble({
  role,
  label,
  error,
  children,
}: {
  role: "user" | "assistant";
  label: string;
  error?: boolean;
  children: React.ReactNode;
}) {
  const isUser = role === "user";
  return (
    <div className={`flex items-end gap-2 ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser && <CompanionAvatar size={44} />}
      <div
        role="group"
        aria-label={label}
        dir="auto"
        className={`max-w-[85%] rounded-[26px] px-5 py-3.5 text-[15px] leading-7 ${
          isUser
            ? "rounded-ee-md bg-[linear-gradient(135deg,#9b5cff,#6a2fd6)] text-white shadow-[0_12px_24px_-12px_rgba(106,47,214,0.8)]"
            : error
              ? "rounded-es-md bg-danger-soft text-danger"
              : "rounded-es-md bg-[#f4f4f8] text-[#1b1340] shadow-[0_6px_16px_-12px_rgba(60,30,120,0.25)]"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

/** The Korean tutor's robot face. One face for every state. */
function CompanionAvatar({ size }: { size: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/companion/tutor.webp"
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      className="shrink-0 rounded-full bg-white object-cover ring-2 ring-white"
      style={{ width: size, height: size }}
    />
  );
}

function SystemNote({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-card bg-cream-deep px-4 py-3 text-sm leading-6 text-ink-soft">
      <SparkleIcon width={18} height={18} className="mt-0.5 shrink-0 text-blush" />
      <p>{children}</p>
    </div>
  );
}

function TypingDots({ label }: { label: string }) {
  return (
    <span className="flex items-center gap-1 py-2" role="status" aria-label={label}>
      {[0, 150, 300].map((d) => (
        <span key={d} className="size-2 animate-bounce rounded-full bg-ink-faint" style={{ animationDelay: `${d}ms` }} />
      ))}
    </span>
  );
}
