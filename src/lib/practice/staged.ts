/**
 * Generated practice: the admin picks the letters of a lesson (and earlier letters to review); every run builds a
 * fresh, random set of exercises in three stages, easy to hard:
 *   1. Warm-up & review — every letter of the lesson in turn: hear it and pick it, write it (the letter is shown to
 *                        copy, no tracing guide), say it. The only guidance is how the app works, the first time.
 *   2. Mixed practice  — no guide: build syllables, match sounds to letters, tell look/sound-alikes apart, write
 *                        without the guide.
 *   3. Challenge       — a scored test: timed listening, writing from the sound alone, building syllables, a speed run.
 * Pure functions (no I/O): the same set + seed always gives the same run, so server and browser agree.
 */
import { LETTERS, syllable } from "./hangul";

export type Stage = 1 | 2 | 3;
export const STAGES: Stage[] = [1, 2, 3];

/** What the admin stores on a practice card (course_lessons.practice_set). */
export type PracticeSet = {
  /** Jamo taught in this lesson, e.g. ["ㄱ","ㄴ","ㄷ","ㄹ"]. */
  letters: string[];
  /** Jamo from earlier lessons, mixed in for review and as building material. */
  review: string[];
  /** Exercises per stage. */
  counts: [number, number, number];
  /** Score (0–100) a stage needs to open the next one. */
  pass: number;
  /** Per lesson letter: an example word (Hangul + Persian meaning) and a pronunciation tip; AI-drafted, admin-checked. */
  extras?: Record<string, LetterExtra>;
};

export type LetterExtra = { word: string; fa: string; tip: string };

export type Drill =
  /** Hear `say`, pick it. Optional time limit in seconds; `example` (stage 1) is shown after the answer. */
  | { type: "listen"; say: string; answer: string; options: string[]; seconds?: number; example?: LetterExtra & { letter: string } }
  /** Same, but the choices are look- and sound-alikes (가 / 카 / 까 / 갸). */
  | { type: "similar"; say: string; answer: string; options: string[] }
  /** Say `text` aloud (speech recognition checks it). */
  | { type: "speak"; text: string; roman: string }
  /** Write a jamo, without a tracing guide. `copy`: the letter is shown (stage 1); otherwise only its sound is given. */
  | { type: "write"; letter: string; copy: boolean }
  /** Consonant + vowel = ? */
  | { type: "combine"; initial: string; vowel: string; options: string[] }
  /** Connect each sound to its syllable. */
  | { type: "match"; items: string[] }
  /** Tap the syllables in the order shown, against the clock. */
  | { type: "speed"; sequence: string[]; pool: string[]; seconds: number };

export type DrillType = Drill["type"];

const CONSONANTS = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
const isConsonant = (j: string) => CONSONANTS.includes(j);
const isVowel = (j: string) => LETTERS[j]?.kind === "vowel";

/** Letters that are easy to confuse, by sound or by shape (used as wrong choices first). */
const CONFUSABLE: string[][] = [
  ["ㄱ", "ㅋ", "ㄲ"],
  ["ㄷ", "ㅌ", "ㄸ"],
  ["ㅂ", "ㅍ", "ㅃ"],
  ["ㅅ", "ㅆ"],
  ["ㅈ", "ㅊ", "ㅉ"],
  ["ㄴ", "ㄹ"],
  ["ㅁ", "ㅂ"],
  ["ㅇ", "ㅎ"],
  ["ㅏ", "ㅑ", "ㅓ"],
  ["ㅓ", "ㅕ", "ㅗ"],
  ["ㅗ", "ㅛ", "ㅜ"],
  ["ㅜ", "ㅠ", "ㅡ"],
  ["ㅐ", "ㅔ"],
  ["ㅡ", "ㅣ"],
];

export const DEFAULT_SET: PracticeSet = { letters: [], review: [], counts: [9, 10, 10], pass: 70 };

/** Cleans a set coming from the admin form or the database. Null when it can't make any exercise. */
export function sanitizeSet(raw: unknown): PracticeSet | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const jamo = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && !!LETTERS[x]))] : []);
  const letters = jamo(r.letters);
  if (!letters.length) return null;
  const review = jamo(r.review).filter((x) => !letters.includes(x));
  const c = Array.isArray(r.counts) ? r.counts : [];
  const count = (i: number) => Math.max(3, Math.min(20, Math.round(Number(c[i]) || DEFAULT_SET.counts[i])));
  const rawPass = r.pass === undefined || r.pass === null || r.pass === "" ? NaN : Number(r.pass);
  const pass = Math.max(0, Math.min(100, Math.round(rawPass)));
  const extras: Record<string, LetterExtra> = {};
  const rawExtras = r.extras && typeof r.extras === "object" ? (r.extras as Record<string, unknown>) : {};
  for (const l of letters) {
    const e = rawExtras[l] as Record<string, unknown> | undefined;
    if (!e) continue;
    const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
    const word = text(e.word, 12), fa = text(e.fa, 60), tip = text(e.tip, 220);
    if (word || tip) extras[l] = { word: /^[\uac00-\ud7a3\s]*$/.test(word) ? word : "", fa, tip };
  }
  return { letters, review, counts: [count(0), count(1), count(2)], pass: Number.isFinite(pass) ? pass : DEFAULT_SET.pass, ...(Object.keys(extras).length ? { extras } : {}) };
}

/* ---------- seeded randomness ---------- */

export function rng(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}
type Rand = () => number;
const shuffle = <T>(xs: T[], r: Rand) => {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
const pick = <T>(xs: T[], r: Rand) => xs[Math.floor(r() * xs.length)];

/** Picks an item, the weak ones (more mistakes) more often. */
function weighted(items: string[], weak: Record<string, number>, r: Rand) {
  const w = items.map((i) => 1 + Math.min(4, weak[i] ?? 0));
  let x = r() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < items.length; i++) if ((x -= w[i]) <= 0) return items[i];
  return items[items.length - 1];
}

/* ---------- material ---------- */

/** The syllables this lesson can practise: each consonant with the vowels known (ㅏ when none were taught yet). */
export function syllablesOf(set: PracticeSet): string[] {
  const all = [...set.letters, ...set.review];
  const cons = all.filter(isConsonant);
  const vows = all.filter(isVowel);
  const vowels = vows.length ? vows : ["ㅏ"];
  // Vowels alone are read with silent ㅇ (아, 어…).
  const own = set.letters.filter(isVowel).map((v) => syllable("ㅇ", v));
  const made = cons.flatMap((c) => vowels.map((v) => syllable(c, v)));
  // Lesson letters first: syllables using a letter of this lesson.
  const lessonish = made.filter((s) => set.letters.some((l) => decompose(s).includes(l)));
  return [...new Set([...own, ...(lessonish.length ? lessonish : made)])];
}

/** A syllable back to its consonant and vowel. */
export function decompose(s: string): [string, string] {
  const code = s.charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return [s, ""];
  const L = Math.floor(code / 588), V = Math.floor((code % 588) / 28);
  return ["ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"[L], "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ"[V]];
}

/** How a jamo is read aloud (the consonant with ㅏ, the vowel with silent ㅇ). */
export const sayOf = (jamo: string) => LETTERS[jamo]?.say ?? jamo;
export const romanOf = (s: string) => {
  const [c, v] = decompose(s);
  if (!v) return LETTERS[s]?.roman ?? "";
  const cr = c === "ㅇ" ? "" : (LETTERS[c]?.roman.split("/")[0] ?? "");
  return cr + (LETTERS[v]?.roman ?? "");
};

/** Wrong choices for a syllable: look/sound-alikes first, then the lesson's other syllables. */
function distractors(answer: string, pool: string[], n: number, r: Rand, mode: "mixed" | "alike" | "pool" = "mixed"): string[] {
  const [c, v] = decompose(answer);
  const alike = new Set<string>();
  if (v) {
    for (const g of CONFUSABLE) {
      if (g.includes(c)) g.filter((x) => x !== c).forEach((x) => alike.add(syllable(x, v)));
      if (g.includes(v)) g.filter((x) => x !== v).forEach((x) => alike.add(syllable(c, x)));
    }
  }
  const alikes = shuffle([...alike].filter((x) => x !== answer), r);
  const others = shuffle(pool.filter((x) => x !== answer && !alike.has(x)), r);
  // Guided stage: the lesson's own syllables first (easier); later stages: the look/sound-alikes first.
  if (mode === "alike") return alikes.slice(0, n);
  if (mode === "pool") return [...others, ...alikes].slice(0, n);
  return [...alikes.slice(0, 2), ...others, ...alikes.slice(2)].slice(0, n);
}

/* ---------- building a stage ---------- */

/** One stage's exercises. `weak`: mistakes per item from earlier runs, so those come back more often. */
export function buildStage(set: PracticeSet, stage: Stage, seed: string, weak: Record<string, number> = {}): Drill[] {
  const r = rng(`${seed}|${stage}`);
  const sylls = syllablesOf(set);
  const writable = set.letters.filter((l) => LETTERS[l]);
  const cons = [...set.letters, ...set.review].filter(isConsonant);
  const n = set.counts[stage - 1];

  const listen = (opts: { easy?: boolean; seconds?: number; answer?: string } = {}): Drill => {
    const answer = opts.answer ?? weighted(sylls, weak, r);
    const options = shuffle([answer, ...distractors(answer, sylls, 3, r, opts.easy ? "pool" : "mixed")], r);
    return { type: "listen", say: answer, answer, options, seconds: opts.seconds };
  };
  const similar = (): Drill | null => {
    const withAlikes = sylls.filter((s) => distractors(s, sylls, 3, r, "alike").length >= 2);
    if (!withAlikes.length) return null;
    const answer = weighted(withAlikes, weak, r);
    return { type: "similar", say: answer, answer, options: shuffle([answer, ...distractors(answer, sylls, 3, r, "alike")], r) };
  };
  const speak = (): Drill => {
    const text = weighted(sylls, weak, r);
    return { type: "speak", text, roman: romanOf(text) };
  };
  const write = (copy: boolean): Drill | null => (writable.length ? { type: "write", letter: weighted(writable, weak, r), copy } : null);

  // Stage 1 goes through every letter of the lesson, one by one: hear and pick it, write it, then say it.
  // The admin's count is a minimum here; every letter is always covered.
  if (stage === 1) {
    const sylOf = (l: string) => sylls.find((x) => decompose(x).includes(l)) ?? (isVowel(l) ? syllable("ㅇ", l) : syllable(l, "ㅏ"));
    const withExample = (l: string): Drill => {
      const d = listen({ easy: true, answer: sylOf(l) });
      const ex = set.extras?.[l];
      return ex && d.type === "listen" ? { ...d, example: { ...ex, letter: l } } : d;
    };
    const perLetter: Drill[][] = set.letters.map((l) => [withExample(l), ...(LETTERS[l] ? [{ type: "write", letter: l, copy: true } as Drill] : [])]);
    const out = perLetter.flat();
    const speaks = set.letters.map((l) => ({ type: "speak", text: sylOf(l), roman: romanOf(sylOf(l)) }) as Drill);
    // Saying each letter comes after writing them all; at least two, more to reach the admin's count.
    const room = Math.max(Math.min(2, speaks.length), n - out.length);
    return [...out, ...shuffle(speaks, r).slice(0, Math.min(room, speaks.length))];
  }
  const combine = (): Drill | null => {
    const made = sylls.filter((s) => decompose(s)[1] && (cons.includes(decompose(s)[0]) || decompose(s)[0] === "ㅇ"));
    if (!made.length) return null;
    const answer = weighted(made, weak, r);
    const [c, v] = decompose(answer);
    return { type: "combine", initial: c, vowel: v, options: shuffle([answer, ...distractors(answer, sylls, 3, r)], r) };
  };
  const match = (): Drill | null => (sylls.length >= 3 ? { type: "match", items: shuffle(sylls, r).slice(0, Math.min(4, sylls.length)) } : null);
  const speed = (): Drill | null => {
    if (sylls.length < 3) return null;
    const pool = shuffle(sylls, r).slice(0, Math.min(5, sylls.length));
    return { type: "speed", sequence: shuffle(pool, r).slice(0, Math.min(4, pool.length)), pool, seconds: 20 };
  };

  // Each stage cycles through its kinds of exercise so every skill comes up; the order inside is shuffled.
  const plan: (() => Drill | null)[] =
    stage === 2
        ? [combine, match, similar, () => write(false)]
        : [() => listen({ seconds: 10 }), () => write(false), combine, similar];
  const out: Drill[] = [];
  const key = (d: Drill) => `${d.type}:${itemsOf(d).join("")}`;
  let matches = 0;
  for (let i = 0; out.length < n && i < n * 6; i++) {
    const d = plan[i % plan.length]();
    if (!d) continue;
    // No exact repeat, and at most two matching boards per stage (they take long).
    if (out.some((o) => key(o) === key(d))) continue;
    if (d.type === "match" && ++matches > 2) continue;
    out.push(d);
  }
  // Too few distinct exercises (a tiny lesson): allow repeats to reach the count.
  for (let i = 0; out.length < n && i < n * 4; i++) {
    const d = plan[i % plan.length]();
    if (d && d.type !== "match") out.push(d);
  }
  // Stage 1 opens with listening; the rest is shuffled. Stage 3 ends with the speed run.
  const ordered = spread(shuffle(out, r), 0);
  if (stage === 3) {
    const s = speed();
    if (s) ordered.splice(ordered.length - 1, 1, s);
  }
  return ordered.filter(Boolean);
}

/** Reorders so the same kind of exercise doesn't come twice in a row where it can be avoided (keeps the first `keep`). */
function spread(xs: Drill[], keep: number): Drill[] {
  const out = xs.slice(0, keep);
  const rest = xs.slice(keep);
  while (rest.length) {
    const prev = out[out.length - 1]?.type;
    const i = rest.findIndex((d) => d.type !== prev);
    out.push(rest.splice(i < 0 ? 0 : i, 1)[0]);
  }
  return out;
}

/** The items a drill tests (for the per-item mistake stats). */
export function itemsOf(d: Drill): string[] {
  switch (d.type) {
    case "listen":
    case "similar":
      return [d.answer];
    case "speak":
      return [d.text];
    case "write":
      return [d.letter];
    case "combine":
      return [syllable(d.initial, d.vowel)];
    case "match":
      return d.items;
    case "speed":
      return d.sequence;
  }
}
