"use client";

import { useEffect, useRef, useState } from "react";
import {
  startBot,
  type BotEngine,
  type BotReaction,
  type BotState,
  type BotTap,
} from "./engine";

export type HubBotLabels = {
  name: string;
  hello: string;
  head: string[];
  body: string[];
  failed: string;
  /** Words of the day it says now and then while idle. */
  tips: string[];
  dizzy: string;
  sleepy: string;
  wake: string;
};

/** Small things it does by itself while nobody is talking to it. */
const QUIRKS: BotReaction[] = ["wink", "look", "nod", "hop", "look", "wink"];
/** States it may wander off from (quirks, dozing); anything else means a page is using it. */
const RESTING: BotState[] = ["hello", "idle", "happy"];
const DOZE_AFTER_MS = 45_000;
const TAPS_FOR_DIZZY = 5;

/** "<ko>안녕</ko> text" → text with the Korean parts styled (the messages are plain strings in the dictionaries). */
function Message({
  text,
  stacked = false,
}: {
  text: string;
  stacked?: boolean;
}) {
  return (
    <>
      {text.split(/(<ko>.*?<\/ko>)/).map((part, i) =>
        part.startsWith("<ko>") ? (
          <bdi
            key={i}
            lang="ko"
            dir="ltr"
            className={`font-bold text-[#7C3AED] ${stacked && i === 1 && !text.split(/(<ko>.*?<\/ko>)/)[0].trim() ? "mb-0.5 block text-lg" : ""}`}
          >
            {part.slice(4, -5)}
          </bdi>
        ) : (
          part
        ),
      )}
    </>
  );
}

/**
 * The AI Hub robot standing on the page, with a speech bubble beside or above its head. It waves hello, then idles
 * with small quirks (a wink, a look around, a nod, a hop) and now and then a Korean word of the day. Left alone for a
 * while it falls asleep; any touch, key or scroll wakes it with a start. Tapping its head makes it giggle, its body
 * gets hearts, and a quick run of taps makes it dizzy. `state` lets a page drive it (listen / think / speak in the
 * chat, and so on); `reaction` plays a one-off move (`id` makes the same move replay).
 */
export function HubBot({
  labels,
  state = "hello",
  say = null,
  reaction = null,
  layout = "side",
  topRoom,
  className = "",
}: {
  labels: HubBotLabels;
  state?: BotState;
  /** A line the page wants the robot to say now (shown in the bubble whenever it, or `state`, changes). */
  say?: string | null;
  reaction?: { move: BotReaction; id: number } | null;
  /** "side": robot at the start, bubble beside its head. "top": robot centred, bubble above its head (it never hides). */
  layout?: "side" | "top";
  topRoom?: number;
  className?: string;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<BotEngine | null>(null);
  const labelsRef = useRef(labels);
  const stateRef = useRef(state);
  const asleepRef = useRef(false);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">(
    "loading",
  );
  const [message, setMessage] = useState<{ text: string; id: number } | null>(
    null,
  );

  useEffect(() => {
    labelsRef.current = labels;
  }, [labels]);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    const canvas = canvasRef.current,
      stage = stageRef.current;
    if (!canvas || !stage) return;
    const counts: Record<BotTap, number> = { head: 0, body: 0 };
    let taps: number[] = [];
    const engine = startBot({
      canvas,
      stage,
      base: "/ai-hub/bot",
      align: layout === "top" ? "center" : "start",
      topRoom: topRoom ?? (layout === "top" ? 84 : 0),
      onReady: () => setStatus("ready"),
      onError: () => setStatus("failed"),
      onTap: (where) => {
        const now = Date.now();
        taps = [...taps.filter((at) => now - at < 2500), now];
        if (taps.length >= TAPS_FOR_DIZZY) {
          taps = [];
          engine.react("dizzy");
          return setMessage({ text: labelsRef.current.dizzy, id: now });
        }
        const list = labelsRef.current[where];
        setMessage({ text: list[counts[where]++ % list.length], id: now });
      },
      anchor: (x, y, scale) => {
        const bubble = bubbleRef.current;
        if (!bubble) return;
        const w = bubble.offsetWidth,
          sw = stage.clientWidth;
        if (layout === "top") {
          bubble.style.left = `${Math.min(Math.max(x - w / 2, 8), sw - w - 8)}px`;
          bubble.style.top = `${Math.max(y - bubble.offsetHeight - 6, 0)}px`;
          return;
        }
        // Beside the head, on the side away from the robot, kept inside the stage.
        const rtl = getComputedStyle(stage).direction === "rtl";
        const reach = 300 * scale;
        const left = rtl ? x - reach - w : x + reach;
        bubble.style.left = `${Math.min(Math.max(left, 8), sw - w - 8)}px`;
        bubble.style.top = `${Math.max(y - bubble.offsetHeight * 0.2, 8)}px`;
      },
    });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [layout, topRoom]);

  useEffect(() => {
    asleepRef.current = false;
    engineRef.current?.setState(state);
  }, [state]);

  useEffect(() => {
    if (reaction) engineRef.current?.react(reaction.move);
  }, [reaction]);

  // Life of its own: quirks every few seconds while resting, dozing off when the learner goes quiet, waking on any activity.
  useEffect(() => {
    let lastActive = Date.now();
    let quirks = 0;
    let wakeTimer: ReturnType<typeof setTimeout> | undefined;
    const resting = () => RESTING.includes(stateRef.current);
    const onActivity = () => {
      lastActive = Date.now();
      const engine = engineRef.current;
      if (!asleepRef.current || !engine) return;
      asleepRef.current = false;
      engine.setState("idle");
      engine.react("surprised");
      setMessage({ text: labelsRef.current.wake, id: Date.now() });
      wakeTimer = setTimeout(() => engineRef.current?.react("wave"), 1300);
    };
    const events = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
    for (const name of events)
      window.addEventListener(name, onActivity, { passive: true });

    let next = 6000 + Math.random() * 5000;
    const tick = setInterval(() => {
      const engine = engineRef.current;
      if (!engine || asleepRef.current || !resting() || engine.busy()) return;
      if (Date.now() - lastActive > DOZE_AFTER_MS) {
        asleepRef.current = true;
        engine.setState("sleepy");
        return setMessage({ text: labelsRef.current.sleepy, id: Date.now() });
      }
      next -= 1000;
      if (next > 0) return;
      next = 7000 + Math.random() * 6000;
      engine.react(QUIRKS[quirks % QUIRKS.length]);
      // Every third quirk comes with a word of the day.
      if (++quirks % 3 === 0) {
        const tips = labelsRef.current.tips;
        setMessage({
          text: tips[Math.floor(quirks / 3 - 1) % tips.length],
          id: Date.now(),
        });
      }
    }, 1000);

    return () => {
      clearInterval(tick);
      clearTimeout(wakeTimer);
      for (const name of events) window.removeEventListener(name, onActivity);
    };
  }, []);

  // A new state or line from the page puts its words in the bubble (the greeting for "hello").
  const cue = `${state}|${say ?? ""}|${reaction?.id ?? ""}`;
  const [lastCue, setLastCue] = useState<string | null>(null);
  if (cue !== lastCue) {
    setLastCue(cue);
    const text = say || (state === "hello" ? labels.hello : null);
    setMessage((prev) => (text ? { text, id: (prev?.id ?? 0) + 1 } : null));
  }

  // A reaction stays up for a while, then the bubble goes back to the greeting (top layout) or tucks away (side).
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(
      () =>
        setMessage(
          asleepRef.current
            ? null
            : layout === "top" && message.text !== labelsRef.current.hello
              ? { text: labelsRef.current.hello, id: Date.now() }
              : layout === "top"
                ? message
                : null,
        ),
      7000,
    );
    return () => clearTimeout(timer);
  }, [message, layout]);

  return (
    <div
      ref={stageRef}
      className={`relative ${className}`}
      role="img"
      aria-label={labels.name}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 size-full cursor-pointer touch-manipulation"
      />
      {status === "failed" && (
        <p className="absolute inset-0 grid place-items-center text-sm text-white/70">
          {labels.failed}
        </p>
      )}
      <div
        ref={bubbleRef}
        aria-live="polite"
        className={`pointer-events-none absolute z-10 bg-[#F5F3FF] font-medium ${
          layout === "top"
            ? "w-max max-w-[72%] rounded-[26px] px-5 py-3 text-center text-[14px] leading-7"
            : "max-w-[48%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-6"
        } text-[#0E0B24] shadow-[0_10px_30px_rgba(14,11,36,.45),0_0_0_3px_rgba(124,58,237,.35)] transition-opacity duration-300 ${
          message && status === "ready" ? "opacity-100" : "opacity-0"
        }`}
      >
        {message && (
          <span key={message.id} className="block animate-fade-up">
            <Message text={message.text} stacked={layout === "top"} />
          </span>
        )}
        {layout === "top" && (
          <span
            className="absolute -bottom-2 start-[38%] size-5 rotate-45 rounded-[4px] bg-[#F5F3FF]"
            aria-hidden="true"
          />
        )}
      </div>
    </div>
  );
}
