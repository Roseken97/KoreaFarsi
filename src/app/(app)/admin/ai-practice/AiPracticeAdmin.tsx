"use client";

import { useState } from "react";
import { CoverUpload, FileUpload } from "@/components/admin/MediaUpload";
import { TrashIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { deleteAiItem, createAiUploadTicket, saveGrammarPoint, saveListenLesson, saveShadowLesson, saveSpeakTopic, type AiAdminResult } from "@/lib/ai-modes/admin-actions";
import { GRAMMAR_LEVELS, type GrammarLevel } from "@/lib/ai-modes/types";
import { readMediaSeconds } from "@/lib/media/duration";
import { Check, Labeled, textareaClass } from "../music/MusicAdmin";

type Row = Record<string, unknown>;
type Tab = "shadow" | "listen" | "speak" | "grammar";
type Status = { tone: "error" | "success"; text: string } | null;
const selectClass = "h-13 rounded-field border border-line bg-surface px-4 text-[15px] outline-none focus:border-teal focus:ring-4 focus:ring-teal/15";
const mono = `${textareaClass} font-mono text-[13px] leading-6`;
const err = (r: AiAdminResult) => (r.ok ? "" : r.error === "title" ? "A title is required." : r.error === "forbidden" ? "Only admins can do this." : "Couldn't save. Try again.");
const s = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const lines = (v: unknown, f: (r: Row) => string) => (Array.isArray(v) ? (v as Row[]).map(f).join("\n") : "");

/* ---------- lessons with a video (shadowing and listening) ---------- */

type LessonForm = { id: string | null; lesson_no: number; title: string; title_fa: string; subtitle_fa: string; video_path: string | null; poster_url: string | null; banner_url: string | null; duration_seconds: number | null; is_available: boolean; sort_order: number; text: string };
const emptyLesson = (n: number): LessonForm => ({ id: null, lesson_no: n, title: "", title_fa: "", subtitle_fa: "", video_path: null, poster_url: null, banner_url: null, duration_seconds: null, is_available: true, sort_order: 0, text: "" });

function LessonEditor({ kind, initial, onDone }: { kind: "shadow" | "listen"; initial: LessonForm; onDone: (msg: string) => void }) {
  const [f, setF] = useState(initial);
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof LessonForm>(k: K, v: LessonForm[K]) => setF((x) => ({ ...x, [k]: v }));
  const onError = (text: string) => setStatus({ tone: "error", text });
  const shadow = kind === "shadow";
  return (
    <form
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        setSaving(true);
        const base = { id: f.id, lesson_no: f.lesson_no, title: f.title, title_fa: f.title_fa, subtitle_fa: f.subtitle_fa, video_path: f.video_path, poster_url: f.poster_url, banner_url: f.banner_url, duration_seconds: f.duration_seconds, is_available: f.is_available, sort_order: f.sort_order };
        const r = shadow ? await saveShadowLesson({ ...base, sentences_text: f.text }) : await saveListenLesson({ ...base, questions_text: f.text });
        setSaving(false);
        if (!r.ok) return onError(err(r));
        onDone(f.id ? "Lesson updated." : "Lesson added.");
      }}
      className="flex flex-col gap-4 rounded-card bg-surface p-5 shadow-soft"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold">{f.id ? "Edit lesson" : "New lesson"}</h2>
        {f.id && (
          <button type="button" onClick={() => onDone("")} className="text-sm text-ink-soft hover:text-ink">
            Cancel edit
          </button>
        )}
      </div>
      {status && <Notice tone={status.tone}>{status.text}</Notice>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title (English)" value={f.title} onChange={(e) => set("title", e.target.value)} ltr required />
        <Field label="Title (Persian, e.g. معرفی خود)" value={f.title_fa} onChange={(e) => set("title_fa", e.target.value)} />
        <Field label="Lesson number" type="number" value={String(f.lesson_no)} onChange={(e) => set("lesson_no", Number(e.target.value))} ltr />
        <Field label="Order (smaller first)" type="number" value={String(f.sort_order)} onChange={(e) => set("sort_order", Number(e.target.value))} ltr />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Labeled label="Banner picture (landscape)">
          <CoverUpload image={f.banner_url} onImage={(u) => set("banner_url", u)} folder="ai-practice" onError={onError} onBusy={setBusy} />
        </Labeled>
        <Labeled label="Video poster (16:9)">
          <CoverUpload image={f.poster_url} onImage={(u) => set("poster_url", u)} folder="ai-practice" onError={onError} onBusy={setBusy} />
        </Labeled>
      </div>
      <Labeled label="Video (mp4 / webm)" hint={f.duration_seconds ? `Length ${f.duration_seconds}s` : undefined}>
        {f.video_path && (
          <span className="truncate text-xs text-ink-soft" dir="ltr">
            {f.video_path}
          </span>
        )}
        <FileUpload accept="video/mp4,video/webm,video/quicktime" getTicket={(file) => createAiUploadTicket(file.name)} onFileChosen={(file) => void readMediaSeconds(file).then((x) => x && set("duration_seconds", x))} onUploaded={(t) => set("video_path", t.path)} onError={onError} onBusy={setBusy} />
      </Labeled>
      <Labeled
        label={shadow ? "Sentences (one per line)" : "Questions (one per line)"}
        hint={shadow ? "Korean | romanization | Persian | start | end   — times in seconds or m:ss, e.g.  저는 학생이에요. | jeo-neun hak-saeng-i-e-yo | من دانشجو هستم. | 0:02 | 0:05" : "Question (Persian) | question (Korean, optional) | option 1 ; option 2 ; option 3 | right option number | start | end | explanation   — e.g.  اسم او چیست؟ |  | سارا ; مینجی ; رز | 2 | 0:03 | 0:08 | در ثانیه ۵ می‌گوید…"}
      >
        <textarea rows={8} value={f.text} onChange={(e) => set("text", e.target.value)} dir="auto" className={mono} />
      </Labeled>
      <Check label="Available" checked={f.is_available} onChange={(v) => set("is_available", v)} />
      <Button type="submit" loading={saving} disabled={busy}>
        {f.id ? "Save lesson" : "Add lesson"}
      </Button>
    </form>
  );
}

/* ---------- speaking topics ---------- */

type TopicForm = {
  id: string | null; topic_no: number; title: string; title_fa: string; subtitle_fa: string; banner_url: string | null; is_available: boolean; sort_order: number; text: string;
  video_path: string | null; poster_url: string | null; speaker_a: string; speaker_a_image: string | null; speaker_b: string; speaker_b_image: string | null; dialogue_text: string; keywords_text: string; phrases_text: string;
};
const emptyTopic = (n: number): TopicForm => ({
  id: null, topic_no: n, title: "", title_fa: "", subtitle_fa: "", banner_url: null, is_available: true, sort_order: 0, text: "",
  video_path: null, poster_url: null, speaker_a: "", speaker_a_image: null, speaker_b: "", speaker_b_image: null, dialogue_text: "", keywords_text: "", phrases_text: "",
});

function TopicEditor({ initial, onDone }: { initial: TopicForm; onDone: (msg: string) => void }) {
  const [f, setF] = useState(initial);
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof TopicForm>(k: K, v: TopicForm[K]) => setF((x) => ({ ...x, [k]: v }));
  return (
    <form
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        setSaving(true);
        const r = await saveSpeakTopic({
          id: f.id, topic_no: f.topic_no, title: f.title, title_fa: f.title_fa, subtitle_fa: f.subtitle_fa, banner_url: f.banner_url, is_available: f.is_available, sort_order: f.sort_order, prompts_text: f.text,
          conversation: { video_path: f.video_path, poster_url: f.poster_url, speaker_a: f.speaker_a, speaker_a_image: f.speaker_a_image, speaker_b: f.speaker_b, speaker_b_image: f.speaker_b_image, dialogue_text: f.dialogue_text, keywords_text: f.keywords_text, phrases_text: f.phrases_text },
        });
        setSaving(false);
        if (!r.ok) return setStatus({ tone: "error", text: err(r) });
        onDone(f.id ? "Topic updated." : "Topic added.");
      }}
      className="flex flex-col gap-4 rounded-card bg-surface p-5 shadow-soft"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold">{f.id ? "Edit topic" : "New topic"}</h2>
        {f.id && (
          <button type="button" onClick={() => onDone("")} className="text-sm text-ink-soft hover:text-ink">
            Cancel edit
          </button>
        )}
      </div>
      {status && <Notice tone={status.tone}>{status.text}</Notice>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title (English)" value={f.title} onChange={(e) => set("title", e.target.value)} ltr required />
        <Field label="Title (Persian)" value={f.title_fa} onChange={(e) => set("title_fa", e.target.value)} />
        <Field label="Topic number" type="number" value={String(f.topic_no)} onChange={(e) => set("topic_no", Number(e.target.value))} ltr />
        <Field label="Order (smaller first)" type="number" value={String(f.sort_order)} onChange={(e) => set("sort_order", Number(e.target.value))} ltr />
      </div>
      <Labeled label="Banner picture (landscape)">
        <CoverUpload image={f.banner_url} onImage={(u) => set("banner_url", u)} folder="ai-practice" onError={(text) => setStatus({ tone: "error", text })} onBusy={setBusy} />
      </Labeled>
      <Field label="Subtitle (Persian) — e.g. معرفی و آشنایی" value={f.subtitle_fa} onChange={(e) => set("subtitle_fa", e.target.value)} />
      <h3 className="mt-2 font-display text-base font-semibold">Lesson conversation</h3>
      <Labeled label="Conversation video (optional)" hint={f.video_path ? `Uploaded: ${f.video_path}` : "MP4 / WebM. Shown at the top of the lesson; it can't be downloaded."}>
        <FileUpload accept="video/mp4,video/webm,video/quicktime" getTicket={(file) => createAiUploadTicket(file.name)} onUploaded={(t) => set("video_path", t.path)} onError={(text) => setStatus({ tone: "error", text })} onBusy={setBusy} />
      </Labeled>
      {f.video_path && (
        <button type="button" onClick={() => set("video_path", null)} className="self-start text-sm text-danger">
          Remove video
        </button>
      )}
      <Labeled label="Video poster (optional)">
        <CoverUpload image={f.poster_url} onImage={(u) => set("poster_url", u)} folder="ai-practice" onError={(text) => setStatus({ tone: "error", text })} onBusy={setBusy} />
      </Labeled>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Speaker A name — e.g. 민수" value={f.speaker_a} onChange={(e) => set("speaker_a", e.target.value)} />
        <Field label="Speaker B name — e.g. 지은" value={f.speaker_b} onChange={(e) => set("speaker_b", e.target.value)} />
        <Labeled label="Speaker A picture (square)">
          <CoverUpload image={f.speaker_a_image} onImage={(u) => set("speaker_a_image", u)} folder="ai-practice" onError={(text) => setStatus({ tone: "error", text })} onBusy={setBusy} />
        </Labeled>
        <Labeled label="Speaker B picture (square)">
          <CoverUpload image={f.speaker_b_image} onImage={(u) => set("speaker_b_image", u)} folder="ai-practice" onError={(text) => setStatus({ tone: "error", text })} onBusy={setBusy} />
        </Labeled>
      </div>
      <Labeled label="Dialogue (one line each)" hint="A or B | Korean | Persian  — e.g.  A | 안녕하세요! | سلام!">
        <textarea rows={8} value={f.dialogue_text} onChange={(e) => set("dialogue_text", e.target.value)} dir="auto" className={mono} />
      </Labeled>
      <Labeled label="Key words (one per line)" hint="Korean | Persian  — e.g.  학생 | دانشجو">
        <textarea rows={5} value={f.keywords_text} onChange={(e) => set("keywords_text", e.target.value)} dir="auto" className={mono} />
      </Labeled>
      <Labeled label="Useful phrases (one per line)" hint="Korean | Persian  — e.g.  만나서 반가워요. | از آشنایی‌تان خوشحالم.">
        <textarea rows={5} value={f.phrases_text} onChange={(e) => set("phrases_text", e.target.value)} dir="auto" className={mono} />
      </Labeled>
      <Labeled label="Spoken practice — situations (one per line)" hint="Situation (Persian) | situation (Korean, optional) | model answer (Korean) | romanization | model answer (Persian)  — e.g.  خودت را معرفی کن. |  | 저는 로즈예요. | jeo-neun ro-jeu-ye-yo | من رز هستم.">
        <textarea rows={8} value={f.text} onChange={(e) => set("text", e.target.value)} dir="auto" className={mono} />
      </Labeled>
      <Check label="Available" checked={f.is_available} onChange={(v) => set("is_available", v)} />
      <Button type="submit" loading={saving} disabled={busy}>
        {f.id ? "Save topic" : "Add topic"}
      </Button>
    </form>
  );
}

/* ---------- grammar points ---------- */

type PointForm = { id: string | null; level: GrammarLevel; pattern: string; title_fa: string; summary_fa: string; body_fa: string; examples_text: string; quiz_text: string; banner_url: string | null; is_available: boolean; sort_order: number };
const emptyPoint: PointForm = { id: null, level: "beginner", pattern: "", title_fa: "", summary_fa: "", body_fa: "", examples_text: "", quiz_text: "", banner_url: null, is_available: true, sort_order: 0 };

function PointEditor({ initial, onDone }: { initial: PointForm; onDone: (msg: string) => void }) {
  const [f, setF] = useState(initial);
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof PointForm>(k: K, v: PointForm[K]) => setF((x) => ({ ...x, [k]: v }));
  return (
    <form
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        setSaving(true);
        const r = await saveGrammarPoint(f);
        setSaving(false);
        if (!r.ok) return setStatus({ tone: "error", text: err(r) });
        onDone(f.id ? "Grammar point updated." : "Grammar point added.");
      }}
      className="flex flex-col gap-4 rounded-card bg-surface p-5 shadow-soft"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold">{f.id ? "Edit grammar point" : "New grammar point"}</h2>
        {f.id && (
          <button type="button" onClick={() => onDone("")} className="text-sm text-ink-soft hover:text-ink">
            Cancel edit
          </button>
        )}
      </div>
      {status && <Notice tone={status.tone}>{status.text}</Notice>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Pattern (e.g. 은/는)" value={f.pattern} onChange={(e) => set("pattern", e.target.value)} required />
        <Field label="Title (Persian)" value={f.title_fa} onChange={(e) => set("title_fa", e.target.value)} />
        <Labeled label="Level">
          <select value={f.level} onChange={(e) => set("level", e.target.value as GrammarLevel)} className={selectClass}>
            {GRAMMAR_LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </Labeled>
        <Field label="Order (smaller first)" type="number" value={String(f.sort_order)} onChange={(e) => set("sort_order", Number(e.target.value))} ltr />
      </div>
      <Field label="Summary (Persian, one line)" value={f.summary_fa} onChange={(e) => set("summary_fa", e.target.value)} />
      <Labeled label="Explanation (Persian)" hint="A blank line starts a new paragraph.">
        <textarea rows={6} value={f.body_fa} onChange={(e) => set("body_fa", e.target.value)} dir="auto" className={textareaClass} />
      </Labeled>
      <Labeled label="Examples (one per line)" hint="Korean | romanization | Persian  — e.g.  저는 학생이에요. | jeo-neun hak-saeng-i-e-yo | من دانشجو هستم.">
        <textarea rows={5} value={f.examples_text} onChange={(e) => set("examples_text", e.target.value)} dir="auto" className={mono} />
      </Labeled>
      <Labeled label="Quick quiz (one question per line)" hint="Question | option 1 ; option 2 ; option 3 | right option number  — e.g.  저___ 학생이에요. | 는 ; 가 ; 을 | 1">
        <textarea rows={4} value={f.quiz_text} onChange={(e) => set("quiz_text", e.target.value)} dir="auto" className={mono} />
      </Labeled>
      <Labeled label="Banner picture (optional; the first point's picture is used on the page)">
        <CoverUpload image={f.banner_url} onImage={(u) => set("banner_url", u)} folder="ai-practice" onError={(text) => setStatus({ tone: "error", text })} onBusy={setBusy} />
      </Labeled>
      <Check label="Available" checked={f.is_available} onChange={(v) => set("is_available", v)} />
      <Button type="submit" loading={saving} disabled={busy}>
        {f.id ? "Save grammar point" : "Add grammar point"}
      </Button>
    </form>
  );
}

/* ---------- page ---------- */

export function AiPracticeAdmin({ shadow, listen, speak, grammar }: { shadow: Row[]; listen: Row[]; speak: Row[]; grammar: Row[] }) {
  const [tab, setTab] = useState<Tab>("shadow");
  const [round, setRound] = useState(0);
  const [status, setStatus] = useState<Status>(null);
  const [lesson, setLesson] = useState<LessonForm | null>(null);
  const [topic, setTopic] = useState<TopicForm | null>(null);
  const [point, setPoint] = useState<PointForm | null>(null);
  const done = (msg: string) => {
    setLesson(null);
    setTopic(null);
    setPoint(null);
    setRound((r) => r + 1);
    setStatus(msg ? { tone: "success", text: msg } : null);
  };
  const switchTab = (t: Tab) => {
    setTab(t);
    done("");
  };
  const tabs: { k: Tab; label: string; count: number }[] = [
    { k: "shadow", label: "Shadowing", count: shadow.length },
    { k: "listen", label: "Listening", count: listen.length },
    { k: "speak", label: "Conversation lessons", count: speak.length },
    { k: "grammar", label: "Grammar", count: grammar.length },
  ];
  const lessonRows = tab === "shadow" ? shadow : listen;

  const itemCard = (key: string, title: string, meta: string, onEdit: () => void, onDelete: () => void) => (
    <li key={key} className="flex items-center gap-3 rounded-card bg-surface p-3 shadow-soft">
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold" dir="auto">
          {title}
        </p>
        <p className="text-xs text-ink-soft">{meta}</p>
      </div>
      <button onClick={onEdit} className="rounded-full border border-line px-3 py-1.5 text-xs font-medium hover:bg-cream">
        Edit
      </button>
      <button aria-label="Delete" onClick={onDelete} className="grid size-8 place-items-center rounded-full text-ink-faint hover:text-danger">
        <TrashIcon width={16} height={16} />
      </button>
    </li>
  );
  const remove = async (kind: Tab, id: string, name: string) => {
    if (!confirm(`Delete "${name}"?`)) return;
    const r = await deleteAiItem(kind, id);
    if (!r.ok) setStatus({ tone: "error", text: err(r) });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button key={t.k} type="button" onClick={() => switchTab(t.k)} className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === t.k ? "bg-violet text-white" : "border border-line bg-surface text-ink-soft"}`}>
            {t.label} ({t.count})
          </button>
        ))}
      </div>
      {status && <Notice tone={status.tone}>{status.text}</Notice>}

      {(tab === "shadow" || tab === "listen") && (
        <>
          <LessonEditor key={`${tab}-${lesson?.id ?? "new"}-${round}`} kind={tab} initial={lesson ?? emptyLesson(lessonRows.length + 1)} onDone={done} />
          <ul className="flex flex-col gap-3">
            {lessonRows.map((l) =>
              itemCard(
                s(l.id),
                `${s(l.lesson_no)}. ${s(l.title_fa) || s(l.title)}`,
                `${tab === "shadow" ? ((l.sentences as Row[]) ?? []).length + " sentences" : ((l.questions as Row[]) ?? []).length + " questions"}${l.video_path ? "" : " · no video"}${l.is_available ? "" : " · hidden"}`,
                () =>
                  setLesson({
                    id: s(l.id), lesson_no: Number(l.lesson_no), title: s(l.title), title_fa: s(l.title_fa), subtitle_fa: s(l.subtitle_fa), video_path: (l.video_path as string) ?? null, poster_url: (l.poster_url as string) ?? null, banner_url: (l.banner_url as string) ?? null,
                    duration_seconds: l.duration_seconds === null ? null : Number(l.duration_seconds), is_available: !!l.is_available, sort_order: Number(l.sort_order),
                    text:
                      tab === "shadow"
                        ? lines(l.sentences, (r) => [s(r.ko), s(r.romanization), s(r.fa), s(r.start_s), s(r.end_s)].join(" | "))
                        : lines(l.questions, (r) => [s(r.question_fa), s(r.question_ko), ((r.options as string[]) ?? []).join(" ; "), Number(r.answer) + 1, s(r.start_s), s(r.end_s), s(r.explanation_fa)].join(" | ")),
                  }),
                () => remove(tab, s(l.id), s(l.title)),
              ),
            )}
            {lessonRows.length === 0 && <li className="rounded-card border border-dashed border-line p-6 text-center text-sm text-ink-soft">No lessons yet.</li>}
          </ul>
        </>
      )}

      {tab === "speak" && (
        <>
          <TopicEditor key={`topic-${topic?.id ?? "new"}-${round}`} initial={topic ?? emptyTopic(speak.length + 1)} onDone={done} />
          <ul className="flex flex-col gap-3">
            {speak.map((t) =>
              itemCard(
                s(t.id),
                `${s(t.topic_no)}. ${s(t.title_fa) || s(t.title)}`,
                `${((t.dialogue as Row[]) ?? []).length} dialogue lines · ${((t.prompts as Row[]) ?? []).length} situations${t.video_path ? "" : " · no video"}${t.is_available ? "" : " · hidden"}`,
                () =>
                  setTopic({
                    id: s(t.id), topic_no: Number(t.topic_no), title: s(t.title), title_fa: s(t.title_fa), subtitle_fa: s(t.subtitle_fa), banner_url: (t.banner_url as string) ?? null, is_available: !!t.is_available, sort_order: Number(t.sort_order),
                    text: lines(t.prompts, (r) => [s(r.prompt_fa), s(r.prompt_ko), s(r.sample_ko), s(r.romanization), s(r.sample_fa)].join(" | ")),
                    video_path: (t.video_path as string) ?? null,
                    poster_url: (t.poster_url as string) ?? null,
                    speaker_a: s((t.speakers as Row[] | undefined)?.[0]?.name),
                    speaker_a_image: ((t.speakers as Row[] | undefined)?.[0]?.image_url as string) ?? null,
                    speaker_b: s((t.speakers as Row[] | undefined)?.[1]?.name),
                    speaker_b_image: ((t.speakers as Row[] | undefined)?.[1]?.image_url as string) ?? null,
                    dialogue_text: lines(t.dialogue, (r) => [Number(r.who) === 1 ? "B" : "A", s(r.ko), s(r.fa)].join(" | ")),
                    keywords_text: lines(t.keywords, (r) => [s(r.ko), s(r.fa)].join(" | ")),
                    phrases_text: lines(t.phrases, (r) => [s(r.ko), s(r.fa)].join(" | ")),
                  }),
                () => remove("speak", s(t.id), s(t.title)),
              ),
            )}
            {speak.length === 0 && <li className="rounded-card border border-dashed border-line p-6 text-center text-sm text-ink-soft">No topics yet.</li>}
          </ul>
        </>
      )}

      {tab === "grammar" && (
        <>
          <PointEditor key={`point-${point?.id ?? "new"}-${round}`} initial={point ?? emptyPoint} onDone={done} />
          <ul className="flex flex-col gap-3">
            {grammar.map((g) =>
              itemCard(
                s(g.id),
                `${s(g.pattern)} — ${s(g.title_fa)}`,
                `${s(g.level)} · ${((g.examples as Row[]) ?? []).length} examples · ${((g.quiz as Row[]) ?? []).length} quiz${g.is_available ? "" : " · hidden"}`,
                () =>
                  setPoint({
                    id: s(g.id), level: g.level as GrammarLevel, pattern: s(g.pattern), title_fa: s(g.title_fa), summary_fa: s(g.summary_fa), body_fa: s(g.body_fa), banner_url: (g.banner_url as string) ?? null, is_available: !!g.is_available, sort_order: Number(g.sort_order),
                    examples_text: lines(g.examples, (r) => [s(r.ko), s(r.romanization), s(r.fa)].join(" | ")),
                    quiz_text: lines(g.quiz, (r) => [s(r.question), ((r.options as string[]) ?? []).join(" ; "), Number(r.answer) + 1].join(" | ")),
                  }),
                () => remove("grammar", s(g.id), s(g.pattern)),
              ),
            )}
            {grammar.length === 0 && <li className="rounded-card border border-dashed border-line p-6 text-center text-sm text-ink-soft">No grammar points yet.</li>}
          </ul>
        </>
      )}
    </div>
  );
}
