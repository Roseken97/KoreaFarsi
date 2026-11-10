"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Rec = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }> }) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type Ctor = new () => Rec;

/** Browser speech recognition (Korean), run next to the recorder so the coach can read what was said. Chrome/Android work best. */
export function useSpeechHeard() {
  const [text, setText] = useState("");
  const ref = useRef<Rec | null>(null);
  const supported = typeof window !== "undefined" && !!((window as unknown as { SpeechRecognition?: Ctor; webkitSpeechRecognition?: Ctor }).SpeechRecognition || (window as unknown as { webkitSpeechRecognition?: Ctor }).webkitSpeechRecognition);

  const stop = useCallback(() => {
    try {
      ref.current?.stop();
    } catch {}
  }, []);
  const reset = useCallback(() => {
    stop();
    setText("");
  }, [stop]);
  const start = useCallback(() => {
    const w = window as unknown as { SpeechRecognition?: Ctor; webkitSpeechRecognition?: Ctor };
    const C = w.SpeechRecognition || w.webkitSpeechRecognition;
    setText("");
    if (!C) return;
    try {
      const r = new C();
      r.lang = "ko-KR";
      r.continuous = true;
      r.interimResults = false;
      r.onresult = (e) => setText(Array.from(e.results, (x) => x[0]?.transcript ?? "").join(" ").trim());
      r.onerror = () => {};
      r.start();
      ref.current = r;
    } catch {}
  }, []);
  useEffect(() => () => stop(), [stop]);
  return { text, supported, start, stop, reset };
}
