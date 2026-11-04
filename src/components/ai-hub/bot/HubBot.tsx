"use client";

import { useEffect, useRef, useState } from "react";
import { startBot, type BotEngine, type BotState, type BotTap } from "./engine";

export type HubBotLabels = { name: string; hello: string; head: string[]; body: string[]; failed: string };

/** "<ko>안녕</ko> text" → text with the Korean parts styled (the messages are plain strings in the dictionaries). */
function Message({ text, stacked = false }: { text: string; stacked?: boolean }) {
  return (
    <>
      {text.split(/(<ko>.*?<\/ko>)/).map((part, i) =>
        part.startsWith("<ko>") ? (
          <bdi key={i} lang="ko" dir="ltr" className={`font-bold text-[#7C3AED] ${stacked ? "mb-0.5 block text-lg" : ""}`}>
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
 * The AI Hub robot standing on the page, with a speech bubble beside its head. It greets once, then idles; tapping
 * its head or body gets a reaction. `state` lets a page drive it (listen / think / speak while practising, and so on).
 */
export function HubBot({
  labels,
  state = "hello",
  say = null,
  layout = "side",
  className = "",
}: {
  labels: HubBotLabels;
  state?: BotState;
  /** A line the page wants the robot to say now (shown in the bubble whenever it, or `state`, changes). */
  say?: string | null;
  /** "side": robot at the start, bubble beside its head. "top": robot centred, bubble above its head (it never hides). */
  layout?: "side" | "top";
  className?: string;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<BotEngine | null>(null);
  const labelsRef = useRef(labels);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [message, setMessage] = useState<{ text: string; id: number } | null>(null);

  useEffect(() => {
    labelsRef.current = labels;
  }, [labels]);

  useEffect(() => {
    const canvas = canvasRef.current, stage = stageRef.current;
    if (!canvas || !stage) return;
    const counts: Record<BotTap, number> = { head: 0, body: 0 };
    const engine = startBot({
      canvas,
      stage,
      base: "/ai-hub/bot",
      align: layout === "top" ? "center" : "start",
      topRoom: layout === "top" ? 84 : 0,
      onReady: () => setStatus("ready"),
      onError: () => setStatus("failed"),
      onTap: (where) => {
        const list = labelsRef.current[where];
        setMessage({ text: list[counts[where]++ % list.length], id: Date.now() });
      },
      anchor: (x, y, scale) => {
        const bubble = bubbleRef.current;
        if (!bubble) return;
        const w = bubble.offsetWidth, sw = stage.clientWidth;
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
  }, [layout]);

  useEffect(() => {
    engineRef.current?.setState(state);
  }, [state]);

  // A new state or line from the page puts its words in the bubble (the greeting for "hello").
  const cue = `${state}|${say ?? ""}`;
  const [lastCue, setLastCue] = useState<string | null>(null);
  if (cue !== lastCue) {
    setLastCue(cue);
    const text = say || (state === "hello" ? labels.hello : null);
    setMessage((prev) => (text ? { text, id: (prev?.id ?? 0) + 1 } : null));
  }

  // A reaction stays up for a while, then the bubble goes back to the greeting (top layout) or tucks away (side).
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(layout === "top" && message.text !== labelsRef.current.hello ? { text: labelsRef.current.hello, id: Date.now() } : layout === "top" ? message : null), 7000);
    return () => clearTimeout(timer);
  }, [message, layout]);

  return (
    <div ref={stageRef} className={`relative ${className}`} role="img" aria-label={labels.name}>
      <canvas ref={canvasRef} className="absolute inset-0 size-full cursor-pointer touch-manipulation" />
      {status === "failed" && <p className="absolute inset-0 grid place-items-center text-sm text-white/70">{labels.failed}</p>}
      <div
        ref={bubbleRef}
        aria-live="polite"
        className={`pointer-events-none absolute z-10 bg-[#F5F3FF] font-medium ${
          layout === "top" ? "w-max max-w-[72%] rounded-[26px] px-5 py-3 text-center text-[14px] leading-7" : "max-w-[48%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-6"
        } text-[#0E0B24] shadow-[0_10px_30px_rgba(14,11,36,.45),0_0_0_3px_rgba(124,58,237,.35)] transition-opacity duration-300 ${
          message && status === "ready" ? "opacity-100" : "opacity-0"
        }`}
      >
        {message && (
          <span key={message.id} className="block animate-fade-up">
            <Message text={message.text} stacked={layout === "top"} />
          </span>
        )}
        {layout === "top" && <span className="absolute -bottom-2 start-[38%] size-5 rotate-45 rounded-[4px] bg-[#F5F3FF]" aria-hidden="true" />}
      </div>
    </div>
  );
}
