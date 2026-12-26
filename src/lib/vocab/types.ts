/** A word's review content, as drafted by AI from the admin's source text and edited/approved by the admin. */
export type VocabExample = { ko: string; fa: string; from_source: boolean };
export type VocabCollocation = { ko: string; fa: string; example_ko: string; example_fa: string; from_source: boolean };
export type VocabTransform = { sentence_ko: string; sentence_fa: string; answer: string; options: string[] };
export type VocabContent = {
  fa: string;
  pos: string;
  pronunciation: string;
  romanization: string;
  level: string;
  notes_fa: string;
  forms: { label: string; ko: string }[];
  examples: VocabExample[];
  collocations: VocabCollocation[];
  transform: VocabTransform;
  create_prompt_fa: string;
  mistake_fa: string;
  /** Optional picture for the word card (public URL). */
  image_url: string;
  /** Things the AI was unsure about, for the admin to check. Never shown to learners. */
  flags: string[];
};

export type VocabStatus = "draft" | "approved";
export type VocabItemRow = { id: string; lesson_id: string; course_id: string; position: number; ko: string; content: VocabContent; source_text: string | null; status: VocabStatus; edited: boolean; updated_at: string };

/** A word in a learner's review session. */
export type ReviewWord = { id: string; ko: string; content: VocabContent; box: number; isNew: boolean; starred: boolean; lesson: string; course: string };

export type ReviewMode = "today" | "hard" | "saved" | "all" | "word";
export type HubData = {
  ready: boolean;
  signedIn: boolean;
  total: number;
  mastered: number;
  due: number;
  scheduled: number;
  hard: number;
  saved: number;
};
export type SessionData = { ready: boolean; signedIn: boolean; mode: ReviewMode; words: ReviewWord[]; pool: { ko: string; fa: string; collocations: string[] }[] };
export type WordListItem = { id: string; ko: string; fa: string; pronunciation: string; pos?: string; level: string; box: number; starred: boolean; isNew: boolean; lesson: string; course: string };
export type ReviewData = {
  ready: boolean;
  signedIn: boolean;
  /** words due now (at most one session) */
  due: ReviewWord[];
  dueCount: number;
  learnedCount: number;
  /** other learned words, for wrong choices */
  pool: { ko: string; fa: string; collocations: string[] }[];
};

export const EMPTY_CONTENT: VocabContent = {
  fa: "",
  pos: "",
  pronunciation: "",
  romanization: "",
  level: "",
  notes_fa: "",
  forms: [],
  examples: [],
  collocations: [],
  transform: { sentence_ko: "", sentence_fa: "", answer: "", options: [] },
  create_prompt_fa: "",
  mistake_fa: "",
  image_url: "",
  flags: [],
};

/** Reads stored JSON into a complete VocabContent (missing fields filled with empties). */
export function toContent(v: unknown): VocabContent {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const s = (x: unknown) => (typeof x === "string" ? x : "");
  const arr = (x: unknown) => (Array.isArray(x) ? x.filter((e) => e && typeof e === "object") : []) as Record<string, unknown>[];
  const t = (o.transform && typeof o.transform === "object" ? o.transform : {}) as Record<string, unknown>;
  return {
    fa: s(o.fa),
    pos: s(o.pos),
    pronunciation: s(o.pronunciation),
    romanization: s(o.romanization),
    level: s(o.level),
    notes_fa: s(o.notes_fa),
    forms: arr(o.forms).map((f) => ({ label: s(f.label), ko: s(f.ko) })),
    examples: arr(o.examples).map((e) => ({ ko: s(e.ko), fa: s(e.fa), from_source: e.from_source === true })),
    collocations: arr(o.collocations).map((c) => ({ ko: s(c.ko), fa: s(c.fa), example_ko: s(c.example_ko), example_fa: s(c.example_fa), from_source: c.from_source === true })),
    transform: { sentence_ko: s(t.sentence_ko), sentence_fa: s(t.sentence_fa), answer: s(t.answer), options: Array.isArray(t.options) ? t.options.filter((x): x is string => typeof x === "string") : [] },
    create_prompt_fa: s(o.create_prompt_fa),
    mistake_fa: s(o.mistake_fa),
    image_url: s(o.image_url),
    flags: Array.isArray(o.flags) ? o.flags.filter((x): x is string => typeof x === "string") : [],
  };
}

/** Days until the next review for each box (0 = new). */
export const BOX_DAYS = [0, 1, 3, 7, 14, 30];
