/**
 * The interactive practice lessons (/practice). Each lesson is a short run of exercises; finishing one unlocks the
 * next in its track. Lessons are code, not database rows, so the exercises can be typed and checked; progress is
 * stored per user (practice_progress) by lesson key.
 */
import { LETTERS, syllable } from "./hangul";

export type Text = { fa: string; en: string };

export type Exercise =
  /** Hear a syllable, pick the letter it starts with (or is). */
  | { type: "listen"; say: string; answer: string; options: string[] }
  /** Trace a letter stroke by stroke, in order. */
  | { type: "write"; letter: string }
  /** Say the syllable out loud; speech recognition checks it. */
  | { type: "speak"; text: string; roman: string }
  /** Consonant + vowel = which syllable? */
  | { type: "combine"; initial: string; vowel: string; options: string[] }
  /** See (and hear) a syllable, pick how it sounds in Persian. */
  | { type: "meaning"; text: string; answer: string; options: string[] }
  /** A plain multiple-choice question about Hangul. */
  | { type: "quiz"; question: Text; answer: string; options: string[] };

export type ExerciseType = Exercise["type"];

export type TrackKey = "alphabet" | "vocabulary" | "grammar" | "skills";
export type LessonIcon = "intro" | "listen" | "speak" | "write" | "combine";

export type Lesson = {
  key: string;
  track: TrackKey;
  /** 1-based position in its track. */
  number: number;
  title: Text;
  intro: Text;
  icon: LessonIcon;
  /** Letter shown big on the lesson's intro card. */
  showcase: string;
  exercises: Exercise[];
};

export const TRACKS: TrackKey[] = ["alphabet", "vocabulary", "grammar", "skills"];

const combine = (initial: string, vowel: string, others: [string, string][]): Exercise => ({
  type: "combine",
  initial,
  vowel,
  options: [syllable(initial, vowel), ...others.map(([i, v]) => syllable(i, v))],
});

export const LESSONS: Lesson[] = [
  {
    key: "alphabet-1",
    track: "alphabet",
    number: 1,
    title: { fa: "آشنایی با هانگول", en: "Meet Hangul" },
    intro: {
      fa: "هانگول، الفبای کره‌ای، را شاه سجونگ ساخت تا همه بتوانند راحت بخوانند و بنویسند. هر هجا از کنار هم گذاشتن حرف‌ها ساخته می‌شود.",
      en: "Hangul, the Korean alphabet, was made by King Sejong so everyone could read and write. Letters are grouped into syllable blocks.",
    },
    icon: "intro",
    showcase: "한",
    exercises: [
      {
        type: "quiz",
        question: { fa: "هانگول را چه کسی ساخت؟", en: "Who created Hangul?" },
        answer: "شاه سجونگ",
        options: ["شاه سجونگ", "شاه تهجو", "ملکه سوندوک", "شاه گوانگه‌تو"],
      },
      {
        type: "quiz",
        question: { fa: "الفبای کره‌ای امروز چند حرف پایه دارد؟", en: "How many basic letters does Hangul have today?" },
        answer: "۲۴",
        options: ["۲۴", "۱۹", "۲۸", "۳۲"],
      },
      { type: "listen", say: "아", answer: "ㅏ", options: ["ㅏ", "ㅣ", "ㅗ", "ㅜ"] },
      combine("ㅇ", "ㅏ", [["ㅇ", "ㅓ"], ["ㅇ", "ㅗ"], ["ㅇ", "ㅣ"]]),
      { type: "meaning", text: "아", answer: "آ", options: ["او", "آ", "ای", "اُ"] },
    ],
  },
  {
    key: "alphabet-2",
    track: "alphabet",
    number: 2,
    title: { fa: "حروف صدادار ساده", en: "Simple vowels" },
    intro: {
      fa: "در این درس با حرف‌های صدادار ساده (ㅏ ㅓ ㅗ ㅜ ㅡ ㅣ) و نحوهٔ تلفظ و نوشتن آن‌ها آشنا می‌شوید.",
      en: "Meet the simple vowels (ㅏ ㅓ ㅗ ㅜ ㅡ ㅣ): how they sound and how they're written.",
    },
    icon: "listen",
    showcase: "ㅏ",
    exercises: [
      { type: "listen", say: "아", answer: "ㅏ", options: ["ㅏ", "ㅓ", "ㅗ", "ㅣ"] },
      { type: "write", letter: "ㅏ" },
      { type: "speak", text: "아", roman: "a" },
      combine("ㅇ", "ㅗ", [["ㅇ", "ㅜ"], ["ㅇ", "ㅓ"], ["ㅇ", "ㅏ"]]),
      { type: "meaning", text: "아", answer: "آ", options: ["او", "آ", "ای", "اُ"] },
    ],
  },
  {
    key: "alphabet-3",
    track: "alphabet",
    number: 3,
    title: { fa: "حروف صدادار ترکیبی", en: "Combined vowels" },
    intro: {
      fa: "با اضافه شدن یک خط کوتاه، صدای «ی» به اول حرف صدادار اضافه می‌شود (ㅑ ㅕ ㅛ ㅠ). ㅐ و ㅔ هم هر دو نزدیک «اِ» خوانده می‌شوند.",
      en: "One extra short line adds a “y” sound (ㅑ ㅕ ㅛ ㅠ). ㅐ and ㅔ both sound close to “e”.",
    },
    icon: "speak",
    showcase: "ㅑ",
    exercises: [
      { type: "listen", say: "야", answer: "ㅑ", options: ["ㅑ", "ㅕ", "ㅛ", "ㅠ"] },
      { type: "write", letter: "ㅕ" },
      { type: "speak", text: "유", roman: "yu" },
      combine("ㅇ", "ㅐ", [["ㅇ", "ㅔ"], ["ㅇ", "ㅑ"], ["ㅇ", "ㅕ"]]),
      { type: "meaning", text: "요", answer: "یُ", options: ["یو", "یُ", "یا", "یُ (باز)"] },
    ],
  },
  {
    key: "alphabet-4",
    track: "alphabet",
    number: 4,
    title: { fa: "حروف بی‌صدا", en: "Consonants" },
    intro: {
      fa: "حروف بی‌صدا تنها خوانده نمی‌شوند و همیشه با یک حرف صدادار هجا می‌سازند، مثل ㄱ + ㅏ = 가.",
      en: "Consonants are never read alone; they join a vowel to make a syllable, like ㄱ + ㅏ = 가.",
    },
    icon: "write",
    showcase: "ㄱ",
    exercises: [
      { type: "listen", say: "나", answer: "ㄴ", options: ["ㄴ", "ㄷ", "ㄹ", "ㅁ"] },
      { type: "write", letter: "ㄱ" },
      { type: "speak", text: "마", roman: "ma" },
      combine("ㅎ", "ㅏ", [["ㅎ", "ㅓ"], ["ㅎ", "ㅗ"], ["ㅎ", "ㅣ"]]),
      { type: "meaning", text: "사", answer: "سا", options: ["سا", "را", "دا", "ما"] },
    ],
  },
  {
    key: "alphabet-5",
    track: "alphabet",
    number: 5,
    title: { fa: "حروف دوتایی", en: "Double consonants" },
    intro: {
      fa: "حروف دوتایی (ㄲ ㄸ ㅃ ㅆ ㅉ) سفت‌تر و بدون هوای اضافه خوانده می‌شوند.",
      en: "Double consonants (ㄲ ㄸ ㅃ ㅆ ㅉ) are said tense, with no puff of air.",
    },
    icon: "combine",
    showcase: "ㄲ",
    exercises: [
      { type: "listen", say: "까", answer: "ㄲ", options: ["ㄲ", "ㄱ", "ㅋ", "ㅎ"] },
      { type: "write", letter: "ㅆ" },
      { type: "speak", text: "빠", roman: "ppa" },
      combine("ㄸ", "ㅏ", [["ㄷ", "ㅏ"], ["ㅌ", "ㅏ"], ["ㅉ", "ㅏ"]]),
      { type: "meaning", text: "짜", answer: "جّا (سفت)", options: ["جّا (سفت)", "چا", "جا", "سّا (سفت)"] },
    ],
  },
];

export function getLesson(key: string) {
  return LESSONS.find((l) => l.key === key) ?? null;
}

export function trackLessons(track: TrackKey) {
  return LESSONS.filter((l) => l.track === track);
}

/** The text a speaker reads for this exercise, if any. */
export function spokenText(ex: Exercise): string | null {
  if (ex.type === "listen") return ex.say;
  if (ex.type === "speak" || ex.type === "meaning") return ex.text;
  if (ex.type === "write") return LETTERS[ex.letter]?.say ?? null;
  return null;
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
