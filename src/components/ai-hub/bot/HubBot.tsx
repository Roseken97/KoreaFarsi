"use client";

import { useEffect, useRef, useState } from "react";
import { startBot, type BotEngine, type BotState, type BotTap } from "./engine";

export type HubBotLabels = { name: string; hello: string; head: string[]; body: string[]; failed: string };

/** "<ko>안녕</ko> text" → text with the Korean parts styled (the messages are plain strings in the dictionaries). */
function Message({ text }: { text: string }) {
  return (
    <>
      {text.split(/(<ko>.*?<\/ko>)/).map((part, i) =>
        part.startsWith("<ko>") ? (
          <bdi key={i} lang="ko" dir="ltr" className="font-bold text-[#7C3AED]">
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
export function HubBot({ labels, state = "hello", className = "" }: { labels: HubBotLabels; state?: BotState; className?: string }) {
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
      onReady: () => setStatus("ready"),
      onError: () => setStatus("failed"),
      onTap: (where) => {
        const list = labelsRef.current[where];
        setMessage({ text: list[counts[where]++ % list.length], id: Date.now() });
      },
      anchor: (x, y, scale) => {
        const bubble = bubbleRef.current;
        if (!bubble) return;
        // Beside the head, on the side away from the robot, kept inside the stage.
        const rtl = getComputedStyle(stage).direction === "rtl";
        const reach = 300 * scale;
        const w = bubble.offsetWidth, sw = stage.clientWidth;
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
  }, []);

  useEffect(() => {
    engineRef.current?.setState(state);
    if (state === "hello") setMessage({ text: labelsRef.current.hello, id: Date.now() });
  }, [state]);

  // A message stays up for a while, then the bubble tucks away.
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), 7000);
    return () => clearTimeout(timer);
  }, [message]);

  return (
    <div ref={stageRef} className={`relative ${className}`} role="img" aria-label={labels.name}>
      <canvas ref={canvasRef} className="absolute inset-0 size-full cursor-pointer touch-manipulation" />
      {status === "failed" && <p className="absolute inset-0 grid place-items-center text-sm text-white/70">{labels.failed}</p>}
      <div
        ref={bubbleRef}
        aria-live="polite"
        className={`pointer-events-none absolute z-10 max-w-[48%] rounded-2xl bg-[#F5F3FF] px-3.5 py-2.5 text-[13px] leading-6 font-medium text-[#0E0B24] shadow-[0_10px_30px_rgba(14,11,36,.45),0_0_0_3px_rgba(124,58,237,.35)] transition-opacity duration-300 ${
          message && status === "ready" ? "opacity-100" : "opacity-0"
        }`}
      >
        {message && (
          <span key={message.id} className="block animate-fade-up">
            <Message text={message.text} />
          </span>
        )}
      </div>
    </div>
  );
}
