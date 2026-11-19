"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { TrashIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { saveLessonExercises } from "@/lib/courses/admin-actions";
import { PracticeSetEditor } from "./PracticeSetEditor";
import type { CourseLesson } from "@/lib/courses/types";
import { speakKorean } from "@/lib/practice/client";
import { EXERCISE_TYPES, MAX_EXERCISES, answerOf, sanitizeExercises, type Exercise, type ExerciseType } from "@/lib/practice/exercises";
import { LETTERS, syllable } from "@/lib/practice/hangul";

const inputClass = "h-10 w-full rounded-field border border-line bg-surface px-3 text-sm outline-none focus:border-teal focus:ring-4 focus:ring-teal/15";

/** What each type is called here and what the learner sees. */
const TYPE_INFO: Record<ExerciseType, { label: string; hint: string }> = {
  listen: { label: "Listening", hint: "The learner hears the Korean text and picks the right letter/answer." },
  speak: { label: "Speaking", hint: "The learner says the Korean text into the mic; speech recognition checks it." },
  write: { label: "Writing", hint: "The learner traces the letter stroke by stroke, in the right order and direction." },
  combine: { label: "Syllable building", hint: "Consonant + vowel = ? The learner picks the syllable." },
  meaning: { label: "Recognition", hint: "The learner sees (and can hear) Korean text and picks its sound or meaning." },
  quiz: { label: "Quiz", hint: "A plain multiple-choice question." },
};

/** An editable exercise: every field a string, the wrong options as three slots. */
type Draft = {
  key: string;
  type: ExerciseType;
  say: string;
  text: string;
  roman: string;
  answer: string;
  letter: string;
  initial: string;
  vowel: string;
  questionFa: string;
  questionEn: string;
  wrong: string[];
};

const BLANK: Omit<Draft, "key" | "type"> = { say: "", text: "", roman: "", answer: "", letter: "ㅏ", initial: "ㅇ", vowel: "ㅏ", questionFa: "", questionEn: "", wrong: ["", "", ""] };

const VOWELS = Object.values(LETTERS).filter((l) => l.kind === "vowel");
const CONSONANTS = Object.values(LETTERS).filter((l) => l.kind === "consonant");
const SYLLABLE_VOWELS = ["ㅏ", "ㅐ", "ㅑ", "ㅓ", "ㅔ", "ㅕ", "ㅗ", "ㅘ", "ㅚ", "ㅛ", "ㅜ", "ㅝ", "ㅟ", "ㅠ", "ㅡ", "ㅢ", "ㅣ"];
const SYLLABLE_INITIALS = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ".split("");

function toDraft(ex: Exercise): Draft {
  const d: Draft = { ...BLANK, wrong: ["", "", ""], key: crypto.randomUUID(), type: ex.type };
  const answer = answerOf(ex);
  if ("options" in ex) {
    const wrong = ex.options.filter((o) => o !== answer);
    d.wrong = [...wrong, "", "", ""].slice(0, Math.max(3, wrong.length));
  }
  switch (ex.type) {
    case "listen":
      return { ...d, say: ex.say, answer: ex.answer };
    case "write":
      return { ...d, letter: ex.letter };
    case "speak":
      return { ...d, text: ex.text, roman: ex.roman };
    case "combine":
      return { ...d, initial: ex.initial, vowel: ex.vowel };
    case "meaning":
      return { ...d, text: ex.text, answer: ex.answer };
    case "quiz":
      return { ...d, questionFa: ex.question.fa, questionEn: ex.question.en, answer: ex.answer };
  }
}

/** The draft as an exercise (possibly incomplete: the server's sanitizer drops what isn't usable). */
function toExercise(d: Draft): Exercise {
  const options = (answer: string) => [answer, ...d.wrong.map((w) => w.trim()).filter(Boolean)];
  switch (d.type) {
    case "listen":
      return { type: "listen", say: d.say, answer: d.answer, options: options(d.answer.trim()) };
    case "write":
      return { type: "write", letter: d.letter };
    case "speak":
      return { type: "speak", text: d.text, roman: d.roman };
    case "combine":
      return { type: "combine", initial: d.initial, vowel: d.vowel, options: options(syllable(d.initial, d.vowel)) };
    case "meaning":
      return { type: "meaning", text: d.text, answer: d.answer, options: options(d.answer.trim()) };
    case "quiz":
      return { type: "quiz", question: { fa: d.questionFa, en: d.questionEn }, answer: d.answer, options: options(d.answer.trim()) };
  }
}

/** Whether the draft would survive saving, and if not, what's missing. */
function problem(d: Draft): string | null {
  return sanitizeExercises([toExercise(d)]).length ? null : MISSING[d.type];
}
const MISSING: Record<ExerciseType, string> = {
  listen: "Needs the text to read aloud, the answer and at least one wrong option.",
  speak: "Needs the Korean text to say.",
  write: "Pick a letter.",
  combine: "Needs at least one wrong option.",
  meaning: "Needs the Korean text, the answer and at least one wrong option.",
  quiz: "Needs a question, the answer and at least one wrong option.",
};

function summary(d: Draft): string {
  switch (d.type) {
    case "listen":
      return d.say ? `🔊 ${d.say} → ${d.answer || "?"}` : "";
    case "write":
      return d.letter;
    case "speak":
      return d.text ? `${d.text}${d.roman ? ` [${d.roman}]` : ""}` : "";
    case "combine":
      return `${d.initial} + ${d.vowel} = ${syllable(d.initial, d.vowel)}`;
    case "meaning":
      return d.text ? `${d.text} → ${d.answer || "?"}` : "";
    case "quiz":
      return d.questionFa || d.questionEn;
  }
}

/** Three other syllables with the same consonant (different vowels), as ready-made wrong options. */
function suggestCombineWrong(initial: string, vowel: string): string[] {
  const pool = ["ㅏ", "ㅓ", "ㅗ", "ㅜ", "ㅣ", "ㅡ", "ㅐ", "ㅔ"].filter((v) => v !== vowel);
  return pool.slice(0, 3).map((v) => syllable(initial, v));
}

/**
 * The exercises of one lesson card: a numbered, reorderable list. Each has a type and the fields that type needs;
 * an incomplete one is flagged and left out on save. Saving replaces the card's exercises.
 */
export function ExercisesEditor({ lesson, courseId, onClose }: { lesson: CourseLesson; courseId: string; onClose: () => void }) {
  const router = useRouter();
  const [drafts, setDrafts] = useState<Draft[]>(() => sanitizeExercises(lesson.exercises).map(toDraft));
  const [open, setOpen] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const update = (key: string, patch: Partial<Draft>) => setDrafts((list) => list.map((d) => (d.key === key ? { ...d, ...patch } : d)));
  const move = (index: number, by: number) =>
    setDrafts((list) => {
      const next = [...list];
      const [item] = next.splice(index, 1);
      next.splice(Math.max(0, Math.min(list.length - 1, index + by)), 0, item);
      return next;
    });

  function add(type: ExerciseType) {
    const d: Draft = { ...BLANK, wrong: ["", "", ""], key: crypto.randomUUID(), type };
    if (type === "combine") d.wrong = suggestCombineWrong(d.initial, d.vowel);
    setDrafts((list) => [...list, d]);
    setOpen(d.key);
  }

  async function save() {
    setSaving(true);
    setStatus(null);
    const result = await saveLessonExercises(lesson.id, courseId, drafts.map(toExercise));
    setSaving(false);
    if (!result.ok) {
      return setStatus({
        tone: "error",
        text:
          result.error === "migration"
            ? "The database isn't ready for exercises yet: run supabase/migrations/0040_lesson_exercises.sql in Supabase → SQL Editor, then save again."
            : result.error === "not-practice"
              ? "Exercises can only be added to practice cards: set this card's type to Practice (Edit card) first."
              : result.error === "forbidden"
              ? "Only KoreaFarsi admins can do this."
              : "Couldn't save. Please try again.",
      });
    }
    const dropped = drafts.length - result.count;
    setStatus({ tone: "success", text: dropped > 0 ? `Saved ${result.count} exercises. ${dropped} incomplete ones were left out.` : `Saved ${result.count} exercises.` });
    router.refresh();
  }

  return (
    <div className="mt-4 rounded-card border border-violet/30 bg-violet-soft/40 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h4 className="font-display text-base font-semibold">Exercises · {lesson.title}</h4>
          <p className="mt-1 text-xs leading-5 text-ink-soft">
            Learners do these in this order inside the lesson card, then the card counts as done. Each exercise uses the fields its type needs.
          </p>
        </div>
        <button type="button" onClick={onClose} className="shrink-0 text-xs font-medium text-ink-soft">
          Close
        </button>
      </div>

      <PracticeSetEditor lessonId={lesson.id} courseId={courseId} initial={(lesson as unknown as { practice_set?: unknown }).practice_set} />
      <p className="mt-4 text-xs font-semibold text-ink-soft">Hand-written exercises (used when smart practice is off)</p>

      {status && (
        <div className="mt-3">
          <Notice tone={status.tone}>{status.text}</Notice>
        </div>
      )}

      <ol className="mt-4 flex flex-col gap-2">
        {drafts.map((d, i) => {
          const issue = problem(d);
          const expanded = open === d.key;
          return (
            <li key={d.key} className="rounded-field border border-line bg-surface">
              <div className="flex items-center gap-2 px-3 py-2">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-violet text-[11px] font-bold text-white">{i + 1}</span>
                <button type="button" onClick={() => setOpen(expanded ? null : d.key)} className="min-w-0 flex-1 text-start">
                  <span className="text-sm font-semibold">{TYPE_INFO[d.type].label}</span>
                  <span className="ms-2 text-sm text-ink-soft" dir="auto">
                    {summary(d)}
                  </span>
                  {issue && <span className="ms-2 rounded-full bg-danger-soft px-2 py-0.5 text-[11px] font-semibold text-danger">incomplete</span>}
                </button>
                <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="grid size-7 place-items-center rounded-full text-ink-soft hover:bg-cream disabled:opacity-30">
                  ↑
                </button>
                <button type="button" aria-label="Move down" disabled={i === drafts.length - 1} onClick={() => move(i, 1)} className="grid size-7 place-items-center rounded-full text-ink-soft hover:bg-cream disabled:opacity-30">
                  ↓
                </button>
                <button
                  type="button"
                  aria-label="Delete exercise"
                  onClick={() => setDrafts((list) => list.filter((x) => x.key !== d.key))}
                  className="grid size-7 place-items-center rounded-full text-ink-faint hover:bg-danger-soft hover:text-danger"
                >
                  <TrashIcon width={14} height={14} />
                </button>
              </div>
              {expanded && (
                <div className="border-t border-line px-3 py-3">
                  <p className="mb-3 text-xs text-ink-faint">{TYPE_INFO[d.type].hint}</p>
                  <DraftFields d={d} update={(patch) => update(d.key, patch)} />
                  {issue && <p className="mt-3 text-xs font-medium text-danger">{issue}</p>}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {drafts.length === 0 && <p className="mt-2 text-sm text-ink-soft">No exercises yet. Add the first one below.</p>}

      {drafts.length < MAX_EXERCISES && (
        <div className="mt-4">
          <p className="text-xs font-semibold text-ink-faint">Add an exercise</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {EXERCISE_TYPES.map((type) => (
              <button key={type} type="button" onClick={() => add(type)} className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-violet hover:border-violet">
                + {TYPE_INFO[type].label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-5 flex gap-2">
        <Button type="button" loading={saving} onClick={save} className="w-auto! px-6">
          Save exercises
        </Button>
        <Button type="button" variant="secondary" onClick={onClose} className="w-auto! px-6">
          Cancel
        </Button>
      </div>
    </div>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-semibold">{label}</span>
      {children}
      {hint && <span className="text-[11px] text-ink-faint">{hint}</span>}
    </label>
  );
}

function SpeakButton({ text }: { text: string }) {
  return (
    <button type="button" disabled={!text.trim()} onClick={() => speakKorean(text)} className="h-10 shrink-0 rounded-field border border-line px-3 text-xs font-semibold text-violet disabled:opacity-40">
      ▶ Listen
    </button>
  );
}

function WrongOptions({ d, update, korean = false }: { d: Draft; update: (patch: Partial<Draft>) => void; korean?: boolean }) {
  return (
    <Row label="Wrong options" hint="At least one; up to five. The learner sees them shuffled with the answer.">
      <div className="grid grid-cols-3 gap-2">
        {d.wrong.map((w, i) => (
          <input
            key={i}
            value={w}
            dir={korean ? "ltr" : "auto"}
            lang={korean ? "ko" : undefined}
            onChange={(e) => update({ wrong: d.wrong.map((x, j) => (j === i ? e.target.value : x)) })}
            className={inputClass}
          />
        ))}
      </div>
      {d.wrong.length < 5 && (
        <button type="button" onClick={() => update({ wrong: [...d.wrong, ""] })} className="self-start text-xs font-medium text-teal-deep">
          + one more option
        </button>
      )}
    </Row>
  );
}

/** A letter with its strokes numbered, so the admin sees what the learner will trace. */
function StrokePreview({ letter }: { letter: string }) {
  const l = LETTERS[letter];
  if (!l) return null;
  return (
    <svg viewBox="0 0 100 100" className="size-24 rounded-field border border-line bg-cream" aria-label={letter}>
      {l.strokes.map((s, i) => (
        <g key={i}>
          <path d={s.map(([x, y], j) => `${j ? "L" : "M"}${x} ${y}`).join(" ")} fill="none" stroke="#7c4ddc" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={s[0][0]} cy={s[0][1]} r="6" fill="#22c55e" />
          <text x={s[0][0]} y={s[0][1] + 3} textAnchor="middle" fontSize="8" fontWeight="700" fill="white">
            {i + 1}
          </text>
        </g>
      ))}
    </svg>
  );
}

function DraftFields({ d, update }: { d: Draft; update: (patch: Partial<Draft>) => void }) {
  switch (d.type) {
    case "listen":
      return (
        <div className="flex flex-col gap-3">
          <Row label="Korean text to read aloud" hint="A syllable or word, e.g. 아 or 가 (a lone letter like ㅏ isn't read well by phone voices).">
            <div className="flex gap-2">
              <input value={d.say} lang="ko" dir="ltr" onChange={(e) => update({ say: e.target.value })} className={inputClass} />
              <SpeakButton text={d.say} />
            </div>
          </Row>
          <Row label="Correct answer" hint="What the learner should pick, e.g. ㅏ.">
            <input value={d.answer} lang="ko" dir="ltr" onChange={(e) => update({ answer: e.target.value })} className={inputClass} />
          </Row>
          <WrongOptions d={d} update={update} korean />
        </div>
      );
    case "write":
      return (
        <div className="flex items-start gap-4">
          <Row label="Letter to write" hint="Letters with stroke order built in.">
            <select value={d.letter} onChange={(e) => update({ letter: e.target.value })} className={`${inputClass} w-40`} lang="ko">
              <optgroup label="Vowels">
                {VOWELS.map((l) => (
                  <option key={l.char} value={l.char}>
                    {l.char} [{l.roman}]
                  </option>
                ))}
              </optgroup>
              <optgroup label="Consonants">
                {CONSONANTS.map((l) => (
                  <option key={l.char} value={l.char}>
                    {l.char} [{l.roman}]
                  </option>
                ))}
              </optgroup>
            </select>
          </Row>
          <StrokePreview letter={d.letter} />
        </div>
      );
    case "speak":
      return (
        <div className="flex flex-col gap-3">
          <Row label="Korean text to say" hint="What the learner reads out, e.g. 아 or 안녕하세요.">
            <div className="flex gap-2">
              <input value={d.text} lang="ko" dir="ltr" onChange={(e) => update({ text: e.target.value })} className={inputClass} />
              <SpeakButton text={d.text} />
            </div>
          </Row>
          <Row label="Romanization (optional)" hint="Shown in brackets under the text, e.g. a → [a].">
            <input value={d.roman} dir="ltr" onChange={(e) => update({ roman: e.target.value })} className={inputClass} />
          </Row>
        </div>
      );
    case "combine":
      return (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-end gap-3" dir="ltr">
            <Row label="Consonant">
              <select value={d.initial} lang="ko" onChange={(e) => update({ initial: e.target.value })} className={`${inputClass} w-24`}>
                {SYLLABLE_INITIALS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Row>
            <span className="pb-2 text-lg">+</span>
            <Row label="Vowel">
              <select value={d.vowel} lang="ko" onChange={(e) => update({ vowel: e.target.value })} className={`${inputClass} w-24`}>
                {SYLLABLE_VOWELS.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </Row>
            <span className="pb-2 text-lg">=</span>
            <span lang="ko" className="pb-1 text-2xl font-bold text-violet">
              {syllable(d.initial, d.vowel)}
            </span>
          </div>
          <WrongOptions d={d} update={update} korean />
          <button type="button" onClick={() => update({ wrong: suggestCombineWrong(d.initial, d.vowel) })} className="self-start text-xs font-medium text-violet">
            Suggest wrong options for {syllable(d.initial, d.vowel)}
          </button>
        </div>
      );
    case "meaning":
      return (
        <div className="flex flex-col gap-3">
          <Row label="Korean text shown" hint="e.g. 아">
            <div className="flex gap-2">
              <input value={d.text} lang="ko" dir="ltr" onChange={(e) => update({ text: e.target.value })} className={inputClass} />
              <SpeakButton text={d.text} />
            </div>
          </Row>
          <Row label="Correct answer" hint="Its sound or meaning in Persian, e.g. آ">
            <input value={d.answer} dir="auto" onChange={(e) => update({ answer: e.target.value })} className={inputClass} />
          </Row>
          <WrongOptions d={d} update={update} />
        </div>
      );
    case "quiz":
      return (
        <div className="flex flex-col gap-3">
          <Row label="Question (Persian)">
            <input value={d.questionFa} dir="rtl" onChange={(e) => update({ questionFa: e.target.value })} className={inputClass} />
          </Row>
          <Row label="Question (English, optional)">
            <input value={d.questionEn} dir="ltr" onChange={(e) => update({ questionEn: e.target.value })} className={inputClass} />
          </Row>
          <Row label="Correct answer">
            <input value={d.answer} dir="auto" onChange={(e) => update({ answer: e.target.value })} className={inputClass} />
          </Row>
          <WrongOptions d={d} update={update} />
        </div>
      );
  }
}
