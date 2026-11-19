"use client";

import { useSyncExternalStore } from "react";
import { mergeProgress, type LessonProgress, type ProgressMap } from "./progress-types";

/* ---------- progress kept in this browser (guests, or before the database table exists) ---------- */
const KEY = "kf_practice_progress";
const listeners = new Set<() => void>();
let cache: { raw: string | null; map: ProgressMap } = { raw: null, map: {} };

function readLocal(): ProgressMap {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw !== cache.raw) cache = { raw, map: raw ? (JSON.parse(raw) as ProgressMap) : {} };
  } catch {
    // Blocked storage: progress lives only for this visit.
  }
  return cache.map;
}

export function saveLocal(lessonKey: string, entry: LessonProgress) {
  const next = { ...readLocal(), [lessonKey]: mergeProgress(readLocal()[lessonKey], entry)! };
  if (entry.step === 0) next[lessonKey] = { ...next[lessonKey], step: 0 };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    cache = { raw: null, map: next };
  }
  listeners.forEach((l) => l());
}

const EMPTY: ProgressMap = {};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Server progress merged with this browser's. */
export function usePracticeProgress(server: ProgressMap): ProgressMap {
  const local = useSyncExternalStore(subscribe, readLocal, () => EMPTY);
  if (local === EMPTY) return server;
  const keys = new Set([...Object.keys(server), ...Object.keys(local)]);
  return Object.fromEntries([...keys].map((k) => [k, mergeProgress(server[k], local[k])!]));
}

/* ---------- speech ---------- */

/** Reads Korean text aloud with the device's Korean voice. Returns false when the device has none. */
export function speakKorean(text: string): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  const synth = window.speechSynthesis;
  const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith("ko"));
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "ko-KR";
  u.rate = 0.8;
  if (voice) u.voice = voice;
  synth.cancel();
  synth.speak(u);
  return true;
}

type RecognitionResult = { transcripts: string[]; confidence: number | null };
type Alt = { transcript: string; confidence: number };
type SRResult = ArrayLike<Alt> & { isFinal: boolean };
type SR = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { resultIndex: number; results: ArrayLike<SRResult> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

export function canRecognize() {
  if (typeof window === "undefined") return false;
  const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
  return Boolean(w.SpeechRecognition ?? w.webkitSpeechRecognition);
}

/**
 * Listens once for Korean speech. Resolves with what was heard (several guesses) and the engine's confidence,
 * or rejects with the engine's error code ("not-allowed", "no-speech", …). `stop` ends listening early.
 *
 * Made forgiving for one-syllable answers, which phones often handle badly:
 * - interim results are kept, so a short word the engine never "finalises" still counts when listening ends;
 * - a session that ends almost at once without hearing anything (the mic warming up — often the first try on
 *   Android) is restarted once on its own, instead of making the learner say it again.
 */
export function recognizeKorean(): { done: Promise<RecognitionResult>; stop: () => void } {
  const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  if (!Ctor) return { done: Promise.reject(new Error("unsupported")), stop: () => {} };
  let current: SR | null = null;
  let stopped = false;

  const done = new Promise<RecognitionResult>((resolve, reject) => {
    let settled = false;
    let interim: RecognitionResult | null = null;
    let retried = false;
    const finish = (r: RecognitionResult) => {
      if (settled) return;
      settled = true;
      resolve(r);
      try {
        current?.stop();
      } catch {}
    };
    const fail = (code: string) => {
      if (settled) return;
      settled = true;
      reject(new Error(code));
    };

    const run = () => {
      const rec = new Ctor();
      current = rec;
      rec.lang = "ko-KR";
      rec.continuous = false;
      rec.interimResults = true;
      rec.maxAlternatives = 5;
      const startedAt = Date.now();
      rec.onresult = (e) => {
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const res = e.results[i];
          const alts = Array.from(res);
          const r = { transcripts: alts.map((a) => a.transcript.trim()).filter(Boolean), confidence: alts[0]?.confidence || null };
          if (!r.transcripts.length) continue;
          if (res.isFinal) return finish(r);
          interim = r;
        }
      };
      rec.onerror = (e) => {
        // A missed final result: what was heard so far counts.
        if (interim && (e.error === "no-speech" || e.error === "aborted" || e.error === "network")) return finish(interim);
        if (e.error === "no-speech" && !retried && !stopped && Date.now() - startedAt < 1500) return; // onend restarts
        fail(e.error);
      };
      rec.onend = () => {
        if (settled) return;
        if (interim) return finish(interim);
        // Ended at once with nothing heard: restart one time, quietly.
        if (!retried && !stopped && Date.now() - startedAt < 1500) {
          retried = true;
          try {
            return run();
          } catch {}
        }
        fail("no-speech");
      };
      rec.start();
    };
    run();
  });

  return {
    done,
    stop: () => {
      stopped = true;
      try {
        current?.stop();
      } catch {}
    },
  };
}
