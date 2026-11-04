"use client";

import { useCallback, useState } from "react";
import { HubBot } from "@/components/ai-hub/bot/HubBot";
import type { BotState } from "@/components/ai-hub/bot/engine";
import { ChatBox, type ChatMood } from "@/components/chat/ChatBox";
import { useI18n } from "@/lib/i18n/client";

type Reaction = { state: BotState; line: keyof ChatLines | null };
type ChatLines = { listen: string; think: string; speak: string; happy: string; error: string; limit: string };

/** How the robot acts out each moment of a conversation. */
const REACTIONS: Record<Exclude<ChatMood, "idle">, Reaction> = {
  listen: { state: "listen", line: "listen" },
  think: { state: "think", line: "think" },
  speak: { state: "speak", line: "speak" },
  error: { state: "wrong", line: "error" },
  limit: { state: "sleepy", line: "limit" },
};

/**
 * The AI Hub chat with the robot above it: it listens while the learner types, thinks while the answer is on its way,
 * talks while the answer streams in, looks happy once it's done, is sorry when something fails and dozes off when
 * the day's questions run out.
 */
export function ChatWithBot() {
  const { m } = useI18n();
  const t = m.aiPractice.bot;
  const [reaction, setReaction] = useState<Reaction>({ state: "hello", line: null });

  const onMood = useCallback((mood: ChatMood) => {
    setReaction((prev) => {
      if (mood !== "idle") return REACTIONS[mood];
      // Back to rest: right after an answer it's pleased with itself; the opening greeting is left to finish.
      if (prev.state === "speak" || prev.state === "think") return { state: "happy", line: "happy" };
      if (prev.state === "hello" || prev.state === "happy") return prev;
      return { state: "idle", line: null };
    });
  }, []);

  return (
    <>
      <div className="sticky top-2 z-20 mb-4 overflow-hidden rounded-hero bg-[radial-gradient(120%_90%_at_30%_20%,#5a2bb0_0%,#3a1a86_45%,#1e0f4a_100%)] shadow-lift">
        <HubBot labels={{ ...t, hello: t.chat.hello }} state={reaction.state} say={reaction.line ? t.chat[reaction.line] : null} className="h-40 w-full" />
      </div>
      <ChatBox hideHeader onMood={onMood} />
    </>
  );
}
