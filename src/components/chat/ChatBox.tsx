/* eslint-disable @next/next/no-img-element -- approved local SVG/webp art and dynamic account avatars */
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
import { SparkleIcon } from "@/components/icons";
import {
  CopyI,
  MenuI,
  MicI,
  PlaneI,
  PlusI,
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
import { ApprovedAiArt, AiModeSwitch, AiBack } from "@/components/ai-hub/ApprovedAiUi";
import { TopicCloud } from "@/components/conversation/ConversationHub";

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
  const [guide, setGuide] = useState(false);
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
    ["شروع یادگیری","Where to start","برای یادگیری زبان کره‌ای از کجا شروع کنم؟","Where should I start learning Korean?"],
    ["روش مطالعه","Study tips","چطور برای یادگیری کره‌ای برنامه‌ریزی کنم؟","How can I plan my Korean studies?"],
    ["منابع آموزشی","Resources","چه منابعی برای یادگیری کره‌ای مناسب هستند؟","What resources are good for learning Korean?"],
    ["یادگیری واژه","Vocabulary","چطور واژه‌های کره‌ای را بهتر به خاطر بسپارم؟","How can I remember Korean vocabulary better?"],
    ["دوره‌ها","Courses","دوره‌های آموزشی کوریافارسی چه تفاوتی دارند؟","How do KoreaFarsi courses differ?"],
    ["راهنمای برنامه","App help","چطور از امکانات کوریافارسی استفاده کنم؟","How do I use KoreaFarsi’s features?"],
  ];
  const inputOff = !status?.configured || limitReached || (talk && !topic);
  const known = TALK_TOPICS.find((x) => x.en === topic);
  const levelName = (LEVELS.find((l) => l.id === level) ?? LEVELS[0])[fa ? "fa" : "en"];
  const lastIndex=messages.length-1;
  const isExercise=mode==="grammar"||mode==="writing";
  const picker=talk&&!topic;
  const free=talk&&topic===FREE_TOPIC;
  const pageMode=picker?"cv-picker-page cv-curved-picker":talk?(free?"cv-conversation-page cv-curved-session":"cv-topic-page cv-curved-session"):"cv-chat-page cv-curved-chat";
  const pageTitle=mode==="writing"?(fa?"اصلاح رایتینگ":"Writing feedback"):mode==="grammar"?(fa?"دستیار گرامر":"Grammar assistant"):picker?(fa?"موضوع مکالمه":"Choose a topic"):talk?(free?(fa?"مکالمه آزاد":"Free talk"):(fa?"مکالمه موضوعی":"Topic conversation")):(title??"KoreaFarsi AI Chat");
  const korean=mode==="writing"?"쓰기":mode==="grammar"?"문법 도우미":free?"자유 대화":"상황 대화";
  const selectDraft=(value:string)=>{setInput(value);setGuide(false);inputRef.current?.focus()};
  const levels=<div className="cv-levels">{LEVELS.map(l=><button type="button" key={l.id} aria-pressed={level===l.id} onClick={()=>setLevel(l.id)}>{fa?l.fa:l.en}</button>)}</div>;
  const knownGuide: Record<string,string>={"Café and restaurant":"아메리카노 하나 주세요.","Travel and sightseeing":"여기는 어떻게 가요?","Shopping":"이거 얼마예요?","Work and job interview":"열심히 일하고 싶어요.","University and study":"한국어를 공부해요.","At the hospital":"어디가 아프세요?","Introducing myself":"안녕하세요! 저는 학생이에요.","Taxi and subway":"지하철역이 어디예요?"};
  const lastKorean=messages.length>0&&messages[lastIndex]?.role==="assistant"?parseTalk(messages[lastIndex].content).ko:"";
  const draftGuide=lastKorean.includes("이름")?"제 이름은 ...이에요.":lastKorean.includes("어디")?"여기요.":lastKorean.includes("주문")?"아메리카노 하나 주세요.":knownGuide[topic]??"잘 모르겠어요. 다시 말해 주세요.";
  const noticeRows=<>
    {status&&!status.configured&&<SystemNote>{t.notConfigured}</SystemNote>}
    {limitReached&&<SystemNote>{fmt(t.limitReached,{limit:formatNumber(status?.limit??10,locale)})} <Link href="/account/help" className="font-semibold underline">{t.contactTeam}</Link></SystemNote>}
    {mode!=="ask"&&mode!=="grammar"&&status?.miniTrial?.requiresLogin&&<p className="mg-feedback-note" dir="rtl">برای شروع تست رایگان دستیار، <Link href="/auth/login?next=%2Fai-hub" className="font-semibold text-violet underline">وارد حساب شو</Link>.</p>}
    {dailyChatLimit&&<p className="mg-feedback-note" dir="rtl">سقف امروزت، یعنی ۲۰ پیام چت عمومی، پر شده. فردا دوباره می‌تونی از چت عمومی استفاده کنی.</p>}
    {trialLimit&&<p className="mg-feedback-note" dir="rtl">سهمیهٔ این بخش تموم شده. برای ادامه، <Link href="/ai-hub/plans" className="font-bold underline">یکی از پلن‌های دستیار رو ببین</Link>.</p>}
    {notice&&<p className="mg-feedback-note" aria-live="polite">{notice}</p>}
  </>;
  const composer=<>
    {mode==="writing"&&<div className="mg-qchoices" role="group" aria-label={fa?"نوع سؤال":"Question type"}>{(["53","54"] as const).map(q=><button key={q} type="button" aria-pressed={writingQuestion===q} onClick={()=>setWritingQuestion(q)}><span>Q{q}</span><small>{fa?`سقف ${q==="53"?"۴۰۰":"۸۰۰"} کاراکتر`:`${q==="53"?"400":"800"} character limit`}</small></button>)}</div>}
    <form className={isExercise?"mg-form":"cv-composer"} dir="ltr" onSubmit={onSubmit}>
      <button type="button" className={isExercise?"mg-iconbtn":"cv-icon"} onClick={mode==="ask"?undefined:newChat} disabled={mode==="ask"||busy||!messages.length} aria-label={mode==="ask"?(fa?"افزودن فایل و عکس فعلاً غیرفعال است":"File and photo uploads are currently unavailable"):t.newChat} title={mode==="ask"?(fa?"افزودن فایل و عکس فعلاً غیرفعال است":"File and photo uploads are currently unavailable"):t.newChat}><PlusI size={18}/></button>
      <textarea ref={inputRef} value={input} onChange={e=>setInput(e.target.value)} onKeyDown={onKeyDown} dir={talk?"ltr":"auto"} lang={talk?"ko":undefined} rows={isExercise?2:1} maxLength={maxChars+200} disabled={inputOff} placeholder={talk?"한국어로 입력하세요...":mode==="writing"?(fa?"متن کره‌ای خودت رو اینجا بنویس…":"Write your Korean text here…"):mode==="grammar"?(fa?"سؤال گرامری‌تو بنویس…":"Write your grammar question…"):(fa?"پیام خودت رو بنویس…":t.placeholder)} aria-label={t.placeholder}/>
      {talk?<button type="button" className="cv-help-btn" aria-expanded={guide} title={fa?"چی بگم؟":"What can I say?"} onClick={()=>setGuide(g=>!g)}>?</button>:mode==="ask"?<button type="button" className="cv-icon" aria-label={fa?"ویس فعلاً غیرفعال است":"Voice input is currently unavailable"} title={fa?"ویس فعلاً غیرفعال است":"Voice input is currently unavailable"} disabled><MicI size={17}/></button>:canDictate&&!isExercise&&<button type="button" className="cv-icon" aria-label={fa?"گفتن با صدا":"Dictate"} aria-pressed={listening} onClick={dictate} disabled={inputOff||busy}><MicI size={17}/></button>}
      <button type="submit" className={isExercise?"mg-send":"cv-send"} disabled={disabled||!input.trim()} aria-label={t.send}><PlaneI size={18}/></button>
    </form>
    {mode==="writing"&&<div className="mg-counter-row"><span>{writingQuestion==="53"?(fa?"حد آزمون: ۲۰۰ تا ۳۰۰ کاراکتر":"Exam target: 200–300 characters"):(fa?"حد آزمون: ۶۰۰ تا ۷۰۰ کاراکتر":"Exam target: 600–700 characters")}</span><b dir="ltr">{[...input].length} / {maxChars}</b></div>}
    <AiModeSwitch mode={mode} fa={fa}/>
    <div className={isExercise?"mg-footnote":"cv-composer-meta"}>{talk?(fa?"ترجمه‌ها با هوش مصنوعی است.":"Translations are generated by AI."):t.disclaimer}</div>
    {noticeRows}
  </>;
  const renderMessages=messages.map((msg,i)=>{
    const streaming=busy&&i===lastIndex;
    const user=msg.role==="user";
    const next=user?messages[i+1]:null;
    const correction=talk&&next?.role==="assistant"&&!next.error?parseTalk(next.content):null;
    const r=talk&&!user&&!msg.error?parseTalk(msg.content):null;
    const response=!msg.content?<TypingDots label={t.typing}/>:msg.error?<p className="text-danger">{msg.content}</p>:r?<><div className="cv-korean-row"><span className="cv-ko" lang="ko" dir="ltr">{r.ko}</span>{!streaming&&r.ko&&<SpeakButton text={r.ko} lang="ko-KR"/>}</div>{r.tr&&<p className="cv-trans" dir="auto">{r.tr}</p>}</>:<RichText text={msg.content} variant="card"/>;
    if(isExercise)return user?<div key={i} className="mg-bubble"><small>{fa?"متن زبان‌آموز":"Learner’s text"}</small><div dir="auto">{msg.content}</div></div>:<article key={i} className="mg-answer"><div className="mg-answer-head"><CompanionAvatar size={32}/><strong>{t.assistant}</strong></div><div className="mg-reply-title"><ApprovedAiArt name={mode==="writing"?"mini-writingArt":"mini-grammar-chatArt"}/><div><strong>{mode==="writing"?(fa?"اصلاح رایتینگ":"Writing feedback"):(fa?"پاسخ گرامری":"Grammar answer")}</strong></div></div>{response}{msg.content&&!msg.error&&<ActionRow text={msg.content} lang={speechLang} at={null} liked={feedback[i]??null} onFeedback={v=>setFeedback(f=>({...f,[i]:f[i]===v?null:v}))} disabled={streaming}/>}</article>;
    return <div key={i} className={`cv-msg ${user?"cv-msg-user":"cv-msg-bot"}`}>
      {user?<span className="cv-avatar cv-user-avatar">{userAvatar?<img src={userAvatar} alt="" className="size-full rounded-xl object-cover"/>:userInitial||"♡"}</span>:<span className="cv-avatar cv-robot-avatar" aria-hidden="true"/>}
      <div className="cv-msg-col"><div className="cv-message-label">{user?t.you:t.assistant}</div>
      <div className={`cv-bubble ${user?"cv-user-bubble":"cv-bot-bubble"}`} dir="auto">{user?<><p className={talk?"cv-ko":undefined} dir="auto">{msg.content}</p>{correction?.me&&<p className="cv-trans">{correction.me}</p>}</>:response}
        {!user&&!talk&&msg.content&&!msg.error&&<ActionRow text={msg.content} lang={speechLang} at={null} liked={feedback[i]??null} onFeedback={v=>setFeedback(f=>({...f,[i]:f[i]===v?null:v}))} disabled={streaming}/>}
      </div>
      {user&&correction?.fix.map((f,k)=><div className="cv-tip" key={k} dir="auto">✏️ {f}</div>)}
      </div>
    </div>;
  });
  const menuAction=<button type="button" className={isExercise?"mg-iconbtn":"cv-icon"} aria-label={talk?(fa?"سطح مکالمه":"Conversation level"):(fa?"منو":"Menu")} aria-expanded={menuOpen} onClick={()=>setMenuOpen(v=>!v)}>{talk?<SlidersI size={20}/>:<MenuI size={20}/>}</button>;
  if(isExercise)return <main className={`mg-page ${mode==="writing"?"mg-writing":"mg-grammar-chat"}`} style={mode==="writing"?{"--mg-ac":"#b76a75","--mg-tint":"#fff1f4","--mg-soft":"#f9e3e7"} as React.CSSProperties:{"--mg-ac":"#6285cb","--mg-tint":"#eff5ff","--mg-soft":"#e2ebfb"} as React.CSSProperties}>
    <header className="mg-header"><AiBack href={mode==="grammar"?"/ai-hub/grammar":backHref} fa={fa} className="mg-iconbtn mg-backbtn"/><div className="mg-headcopy"><h1>{pageTitle}</h1><small lang="ko" dir="ltr">{korean}</small></div><Link href="/ai-hub/profile" className="mg-avatarbtn" aria-label={fa?"پروفایل دستیار":"Assistant profile"}><CompanionAvatar size={38}/></Link>{menuAction}</header>
    {menuOpen&&<div className="mg-menu"><button type="button" onClick={newChat}>{t.newChat}</button><Link href="/ai-hub">{fa?"همهٔ بخش‌های دستیار":"All AI modes"}</Link></div>}
    <section className="mg-hero"><div><span>{mode==="writing"?(fa?"با خیال راحت بنویس":"Write with confidence"):(fa?"گرامر رو با دستیار یاد بگیر":"Learn grammar with the assistant")}</span><p>{mode==="writing"?(fa?"متنت رو بنویس تا دستیار نکات نگارشی و گرامریش رو برات بررسی کنه.":"Write your draft and have the assistant review its grammar and wording."):(fa?"هر نکتهٔ گرامری که برات مبهمه، با مثال بپرس.":"Ask about any unclear grammar point, with examples.")}</p></div><span className="mg-art"><ApprovedAiArt name={mode==="writing"?"mini-writingArt":"mini-grammar-chatArt"}/></span></section>
    <div className="mg-history" aria-live="polite">{renderMessages}<div ref={bottomRef}/></div><div className="mg-composer">{composer}</div>
  </main>;
  return <div className={`mini-cv ${pageMode}`} data-cv-empty={!talk&&messages.length===0?"true":"false"}>
    {talk?<><div className="cv-top"><AiBack href={backHref} fa={fa}/><div className="cv-title">{pageTitle}<small lang="ko" dir="ltr">{korean}</small></div>{picker?<div className="cv-spacer"/>:menuAction}</div>
      <div className="cv-intro-card"><div className="cv-intro-flex cv-role-topic"><div><span className="cv-soft cv-lilac"><ApprovedAiArt name={known?`topic${TALK_TOPICS.indexOf(known)}`:"conversationMode0"}/></span></div><div><strong>{picker?(fa?"دوست داری دربارهٔ چی صحبت کنیم؟":"What shall we talk about?"):known?(fa?known.fa:known.en):pageTitle}</strong><p>{picker?(fa?"دستیار نقش طرف مقابل رو بازی می‌کنه و جمله‌هات رو اصلاح می‌کنه.":"The assistant role-plays the other speaker and corrects your sentences."):free?(fa?"هر چیزی که دوست داری":"Talk about anything"):(fa?"نقش‌آفرینی در موقعیت واقعی":"Real-life role-play")}</p></div></div>
      {!picker&&<><div className="cv-level-row"><span>{fa?"سطح":"Level"}</span><span className="cv-level-current">{levelName}</span><button type="button" className="cv-text-action" onClick={()=>setMenuOpen(v=>!v)}>{fa?"تغییر سطح":"Change level"}</button></div>{menuOpen&&levels}</>}</div></>:<header className="cv-original-banner cv-restored-banner"><div className="cv-original-head"><Link href={backHref} className="cv-original-head-btn" aria-label={fa?"بازگشت":"Back"}><ApprovedAiArt name="chatBack"/></Link><Link href="/ai-hub/profile" className="cv-restored-profile" aria-label={fa?"پروفایل دستیار":"Assistant profile"}><img src="/companion/ai-chat.webp" alt="" width={46} height={46}/></Link><div className="cv-original-title"><h1>KoreaFarsi AI Chat</h1><p>{fa?"چت عمومی":"General chat"}{status&&<span className="cv-restored-status" data-online={Boolean(status.configured&&!limitReached)}><i/>{status.configured&&!limitReached?(fa?"آنلاین":"Online"):(fa?"آفلاین":"Offline")}</span>}</p></div></div></header>}
    {picker?<><h3 className="cv-small-heading">{fa?"سطح مکالمه":"Conversation level"}</h3>{levels}<h3 className="cv-small-heading">{fa?"موقعیت‌های واقعی":"Real-life situations"}</h3><TopicCloud fa={fa} onChoose={setTopic}/><AiModeSwitch mode="talk" fa={fa}/></>:<>
    <div className="cv-chat-scroll" aria-live="polite">
      {!talk&&messages.length===0&&<div className="cv-chat-intro"><div className="cv-welcome-stage"><div className="cv-mini-orbit" aria-hidden="true"><span className="cv-float-letter cv-float-a" lang="ko" dir="ltr">한</span><span className="cv-float-spark">✦</span><span className="cv-welcome-mini-art"><img src="/companion/ai-chat.webp" alt=""/></span></div><div className="cv-welcome-copy"><span className="cv-welcome-ko" lang="ko" dir="ltr">안녕하세요!</span><h2>{fa?"سلام!":"Hello!"}</h2><p>{fa?"من دستیار اختصاصی کوریافارسی‌ام. چه کمکی می‌تونم بهت بکنم؟":"I’m KoreaFarsi’s personal assistant. How can I help you?"}</p></div><div className="cv-suggestions"><div className="cv-small-heading">{fa?"برای شروع، یکی رو انتخاب کن":"Choose a question to get started"}</div><div className="cv-quick-grid">{chips.map((chip,i)=><button type="button" key={i} className={`cv-suggest cv-quick-${i}`} onClick={()=>selectDraft(chip[fa?2:3])}><ApprovedAiArt name={`chip${i}`}/><span>{chip[fa?0:1]}</span></button>)}</div></div></div></div>}
      {talk&&messages.length===0&&<div className="cv-free-empty"><p>{fa?"با یکی از این‌ها شروع کن یا خودت بنویس:":"Start with one of these, or write your own:"}</p>{STARTERS.map(q=><button type="button" key={q} className="cv-starter" lang="ko" onClick={()=>selectDraft(q)}>{q}</button>)}</div>}
      {renderMessages}<div ref={bottomRef}/>
    </div>
    {guide&&talk&&<div className="cv-guide"><div className="cv-guide-heading">{fa?"چی بگم؟ · پیشنهاد":"What can I say? · Suggestion"}</div><span className="cv-ko" lang="ko" dir="ltr">{draftGuide}</span><button type="button" className="cv-use-guide" onClick={()=>selectDraft(draftGuide)}>{fa?"استفاده از این جمله":"Use this sentence"}</button></div>}
    <div className="cv-composer-wrap">{composer}</div></>}
  </div>;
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
      className="cv-icon"
    >
      <SpeakerI size={20} />
    </button>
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
  const btn = "cv-icon mg-iconbtn";
  const on = "text-[#7c4dff] ring-[#cbb8fb] bg-[#f3eefc]";

  return (
    <div
      dir="ltr"
      className="cv-actions mg-actions"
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
    <img
      src="/ai-hub/exact/profile-avatar.svg"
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
