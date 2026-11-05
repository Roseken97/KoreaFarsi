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
type SR = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string; confidence: number }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

export function canRecognize() {
  if (typeof window === "undefined") return false;
  const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
  return Boolean(w.SpeechRecognition ?? w.webkitSpeechRecognition);
}

/**
 * Listens once for Korean speech. Resolves with what was heard (several guesses) and the engine's confidence,
 * or rejects with the engine's error code ("not-allowed", "no-speech", …). `stop` ends listening early.
 */
export function recognizeKorean(): { done: Promise<RecognitionResult>; stop: () => void } {
  const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  if (!Ctor) return { done: Promise.reject(new Error("unsupported")), stop: () => {} };
  const rec = new Ctor();
  rec.lang = "ko-KR";
  rec.interimResults = false;
  rec.maxAlternatives = 5;
  const done = new Promise<RecognitionResult>((resolve, reject) => {
    let settled = false;
    rec.onresult = (e) => {
      const alts = Array.from(e.results[0] ?? []);
      settled = true;
      resolve({ transcripts: alts.map((a) => a.transcript.trim()), confidence: alts[0]?.confidence || null });
    };
    rec.onerror = (e) => {
      settled = true;
      reject(new Error(e.error));
    };
    rec.onend = () => {
      if (!settled) reject(new Error("no-speech"));
    };
  });
  rec.start();
  return { done, stop: () => rec.stop() };
}
