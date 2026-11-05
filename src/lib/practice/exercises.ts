/**
 * Interactive exercises, written per lesson card in /admin/courses (Exercises) and stored on the card
 * (course_lessons.exercises). The player in the lesson page runs them in order.
 */
import { LETTERS, syllable } from "./hangul";

export type Text = { fa: string; en: string };

export type Exercise =
  /** Hear `say`, pick the letter (or text) it is. `options` holds the answer and the wrong choices. */
  | { type: "listen"; say: string; answer: string; options: string[] }
  /** Trace a letter stroke by stroke, in order (letters with stroke data: see hangul.ts). */
  | { type: "write"; letter: string }
  /** Say `text` out loud; speech recognition checks it. */
  | { type: "speak"; text: string; roman: string }
  /** Consonant + vowel = which syllable? `options[0]` is the answer. */
  | { type: "combine"; initial: string; vowel: string; options: string[] }
  /** See (and hear) `text`, pick how it sounds or what it means. */
  | { type: "meaning"; text: string; answer: string; options: string[] }
  /** A plain multiple-choice question. */
  | { type: "quiz"; question: Text; answer: string; options: string[] };

export type ExerciseType = Exercise["type"];

/** The order exercise types are listed in (lesson section, completion checklist, admin menu). */
export const EXERCISE_TYPES: ExerciseType[] = ["listen", "speak", "write", "combine", "meaning", "quiz"];

export const MAX_EXERCISES = 30;
const MAX_OPTIONS = 6;

/** The right answer of a choice exercise. */
export function answerOf(ex: Exercise): string | null {
  if (ex.type === "combine") return syllable(ex.initial, ex.vowel);
  return "answer" in ex ? ex.answer : null;
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** The choices: the answer plus distinct, non-empty wrong options. */
function choices(answer: string, raw: unknown): string[] {
  const wrong = Array.isArray(raw) ? raw.map((o) => str(o, 80)).filter((o) => o && o !== answer) : [];
  return [answer, ...[...new Set(wrong)]].slice(0, MAX_OPTIONS);
}

/** Cleans exercises coming from the admin form (or the database): unknown types, empty fields and missing letters are dropped. */
export function sanitizeExercises(raw: unknown): Exercise[] {
  if (!Array.isArray(raw)) return [];
  const out: Exercise[] = [];
  for (const item of raw.slice(0, MAX_EXERCISES)) {
    if (!item || typeof item !== "object") continue;
    const e = item as Record<string, unknown>;
    switch (e.type) {
      case "listen": {
        const say = str(e.say, 40), answer = str(e.answer, 40);
        const options = choices(answer, e.options);
        if (say && answer && options.length >= 2) out.push({ type: "listen", say, answer, options });
        break;
      }
      case "write": {
        const letter = str(e.letter, 4);
        if (LETTERS[letter]) out.push({ type: "write", letter });
        break;
      }
      case "speak": {
        const text = str(e.text, 40);
        if (text) out.push({ type: "speak", text, roman: str(e.roman, 40) });
        break;
      }
      case "combine": {
        const initial = str(e.initial, 2), vowel = str(e.vowel, 2);
        const answer = syllable(initial, vowel);
        if (answer.length !== 1) break;
        const options = choices(answer, e.options);
        if (options.length >= 2) out.push({ type: "combine", initial, vowel, options });
        break;
      }
      case "meaning": {
        const text = str(e.text, 40), answer = str(e.answer, 80);
        const options = choices(answer, e.options);
        if (text && answer && options.length >= 2) out.push({ type: "meaning", text, answer, options });
        break;
      }
      case "quiz": {
        const q = (e.question ?? {}) as Record<string, unknown>;
        const question = { fa: str(q.fa, 300), en: str(q.en, 300) };
        const answer = str(e.answer, 80);
        const options = choices(answer, e.options);
        if ((question.fa || question.en) && answer && options.length >= 2) out.push({ type: "quiz", question, answer, options });
        break;
      }
    }
  }
  return out;
}

/** Shuffles a list the same way on the server and in the browser (seeded by `seed`), so options don't jump on hydration. */
export function stableShuffle<T>(items: T[], seed: string): T[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    const j = (h >>> 0) % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
