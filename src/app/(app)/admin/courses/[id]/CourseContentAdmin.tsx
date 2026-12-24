"use client";

import Link from "next/link";
import { formatLength, isTimedPath, lessonMinutesFromMedia } from "@/lib/courses/duration";
import { readMediaSeconds } from "@/lib/media/duration";
import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { TrashIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import {
  deleteLesson,
  deleteResource,
  deleteUnit,
  reorderLessons,
  reorderUnits,
  saveLesson,
  saveResource,
  saveUnit,
  type AdminResult,
  type LessonInput,
  type ResourceInput,
} from "@/lib/courses/admin-actions";
import { partKind, type Course, type CourseLesson, type CourseResource, type CourseUnit, type LessonMaterial, type LessonKind, type LessonPart, type SlideContent, UnitIconKey, VocabularyEntry } from "@/lib/courses/types";
import { LESSON_KINDS } from "@/lib/courses/lessonKinds";
import { UNIT_ICON_KEYS, UNIT_ICONS } from "@/lib/courses/unitIcons";
import { UploadProgress, useUpload } from "./useUpload";
import { ExercisesEditor } from "./ExercisesEditor";

const EMPTY_LESSON = (unitId: string, courseId: string, sortOrder: number): LessonInput => ({
  id: null,
  unit_id: unitId,
  course_id: courseId,
  title: "",
  title_en: "",
  title_ko: "",
  sort_order: sortOrder,
  duration_minutes: 0,
  content_type: "video",
  video_path: null,
  video_duration_seconds: null,
  slides: [],
  script: "",
  script_en: "",
  vocabulary: [],
  notes: "",
  objectives: "",
  objectives_en: "",
  materials: [],
  parts: [],
});

function toLessonInput(l: CourseLesson): LessonInput {
  return {
    id: l.id,
    unit_id: l.unit_id,
    course_id: l.course_id,
    title: l.title,
    title_en: l.title_en ?? "",
    title_ko: l.title_ko ?? "",
    sort_order: l.sort_order,
    duration_minutes: l.duration_minutes,
    content_type: l.content_type,
    kind: l.kind,
    video_path: l.video_path,
    video_duration_seconds: l.video_duration_seconds ?? null,
    slides: l.slides,
    script: l.script ?? "",
    script_en: l.script_en ?? "",
    vocabulary: l.vocabulary,
    notes: l.notes ?? "",
    objectives: l.objectives ?? "",
    objectives_en: l.objectives_en ?? "",
    materials: l.materials,
    parts: l.parts ?? [],
  };
}

function vocabToText(v: VocabularyEntry[]) {
  return v.map((e) => [e.ko, e.fa, e.en].filter(Boolean).join(" | ")).join("\n");
}

function textToVocab(text: string): VocabularyEntry[] {
  return text
    .split("\n")
    .map((line) => line.split("|").map((s) => s.trim()))
    .filter((parts) => parts[0])
    .map(([ko, fa, en]) => ({ ko, fa: fa ?? "", en: en || undefined }));
}

const errorText = (r: AdminResult) =>
  r.ok
    ? ""
    : r.error === "forbidden"
      ? "دسترسی رد شد. فقط ادمین‌های KoreaFarsi می‌توانند استفاده کنند."
      : r.error === "title"
        ? "لطفا عنوان فارسی را پُر کنید."
        : r.error === "slug"
          ? "این slug قبلاً استفاده شده است."
          : "خطای ذخیره. لطفا دوباره امتحان کنید یا کنسول را چک کنید.";

export function CourseContentAdmin({ course, units, lessons, resources }: { course: Course; units: CourseUnit[]; lessons: CourseLesson[]; resources: CourseResource[] }) {
  const [status, setStatus] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [newUnitTitle, setNewUnitTitle] = useState("");
  const [newUnitTitleEn, setNewUnitTitleEn] = useState("");
  const [newUnitIcon, setNewUnitIcon] = useState<UnitIconKey>("book");
  const [addingUnit, setAddingUnit] = useState(false);
  // Reorder mode: a compact list of the units with up/down buttons, saved all at once.
  const [order, setOrder] = useState<CourseUnit[] | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);

  function moveUnit(i: number, dir: -1 | 1) {
    setOrder((list) => {
      if (!list) return list;
      const j = i + dir;
      if (j < 0 || j >= list.length) return list;
      const next = [...list];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  async function saveOrder() {
    if (!order) return;
    setSavingOrder(true);
    const result = await reorderUnits(course.id, order.map((u) => u.id));
    setSavingOrder(false);
    if (!result.ok) return setStatus({ tone: "error", text: errorText(result) });
    setOrder(null);
    setStatus({ tone: "success", text: "Unit order saved." });
  }

  async function addUnit(e: FormEvent) {
    e.preventDefault();
    setAddingUnit(true);
    const result = await saveUnit({ id: null, course_id: course.id, title: newUnitTitle, title_en: newUnitTitleEn, sort_order: units.length, icon: newUnitIcon });
    setAddingUnit(false);
    if (!result.ok) return setStatus({ tone: "error", text: errorText(result) });
    setNewUnitTitle("");
    setNewUnitTitleEn("");
    setNewUnitIcon("book");
  }

  return (
    <div className="mt-6 flex flex-col gap-6">
      {status && <Notice tone={status.tone}>{status.text}</Notice>}

      <form onSubmit={addUnit} className="flex flex-col gap-3 rounded-card bg-surface p-4 shadow-soft sm:flex-row sm:items-end">
        <Field label="New unit title (Persian)" value={newUnitTitle} onChange={(e) => setNewUnitTitle(e.target.value)} className="flex-1" />
        <Field label="Title (English)" value={newUnitTitleEn} onChange={(e) => setNewUnitTitleEn(e.target.value)} ltr className="flex-1" />
        <Labeled label="Icon">
          <select value={newUnitIcon} onChange={(e) => setNewUnitIcon(e.target.value as UnitIconKey)} className={selectClass}>
            {UNIT_ICON_KEYS.map((key) => (
              <option key={key} value={key}>
                {key}
              </option>
            ))}
          </select>
        </Labeled>
        <Button type="submit" loading={addingUnit} className="w-auto! shrink-0 px-6">
          Add unit
        </Button>
      </form>

      {order ? (
        <section className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4 shadow-soft">
          <p className="text-sm text-ink-soft">Move the units up or down, then save. Nothing changes until you save.</p>
          <ol className="flex flex-col gap-2">
            {order.map((unit, i) => (
              <li key={unit.id} className="flex items-center gap-3 rounded-field border border-line bg-cream px-3 py-2">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-violet text-xs font-semibold text-white">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium" dir="auto">
                  {unit.title}
                </span>
                <button type="button" onClick={() => moveUnit(i, -1)} disabled={i === 0} aria-label="Move unit up" className="px-2 text-ink-soft disabled:opacity-30">
                  ↑
                </button>
                <button type="button" onClick={() => moveUnit(i, 1)} disabled={i === order.length - 1} aria-label="Move unit down" className="px-2 text-ink-soft disabled:opacity-30">
                  ↓
                </button>
              </li>
            ))}
          </ol>
          <div className="flex gap-2">
            <Button type="button" loading={savingOrder} onClick={saveOrder} className="w-auto! px-6">
              Save order
            </Button>
            <Button type="button" variant="secondary" onClick={() => setOrder(null)} className="w-auto! px-6">
              Cancel
            </Button>
          </div>
        </section>
      ) : (
        <>
          {units.length > 1 && (
            <div>
              <Button type="button" variant="secondary" onClick={() => setOrder([...units])} className="w-auto! px-6">
                Change unit order
              </Button>
            </div>
          )}
          {units.map((unit) => (
            <UnitBlock key={unit.id} unit={unit} course={course} lessons={lessons.filter((l) => l.unit_id === unit.id)} onError={(text) => setStatus({ tone: "error", text })} />
          ))}
        </>
      )}

      <ResourcesSection course={course} resources={resources} onError={(text) => setStatus({ tone: "error", text })} />
    </div>
  );
}

function ResourcesSection({ course, resources, onError }: { course: Course; resources: CourseResource[]; onError: (text: string) => void }) {
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<ResourceInput | null>(null);

  return (
    <section className="rounded-card border border-line bg-surface p-4 shadow-soft">
      <h3 className="font-display text-lg font-semibold">Course resources</h3>
      <p className="mt-0.5 text-xs text-ink-soft">Downloadable files (PDF, audio, worksheets, …) for the whole course, shown on the course overview page under &quot;Course resources&quot;. Lesson-specific downloads go in that lesson&apos;s form.</p>

      {resources.length > 0 && (
        <ul className="mt-3 flex flex-col gap-2">
          {resources.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 rounded-field bg-cream px-3 py-2">
              <span className="min-w-0 truncate text-sm font-medium" dir="auto">
                {r.title}
              </span>
              <div className="flex shrink-0 items-center gap-2">
                <button onClick={() => setEditing({ id: r.id, course_id: course.id, title: r.title, title_en: r.title_en ?? "", file_path: r.file_path, sort_order: r.sort_order })} className="text-xs font-medium text-teal-deep">
                  Edit
                </button>
                <button
                  onClick={async () => {
                    if (!confirm(`Delete resource "${r.title}"?`)) return;
                    const result = await deleteResource(r.id, course.id);
                    if (!result.ok) onError(errorText(result));
                  }}
                  aria-label="Delete resource"
                  className="grid size-7 place-items-center rounded-full text-ink-faint hover:bg-danger-soft hover:text-danger"
                >
                  <TrashIcon width={14} height={14} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing ? (
        <ResourceForm key={editing.id ?? "new"} input={editing} courseSlug={course.slug} onCancel={() => setEditing(null)} onSaved={() => setEditing(null)} onError={onError} />
      ) : adding ? (
        <ResourceForm key="new" input={{ id: null, course_id: course.id, title: "", title_en: "", file_path: null, sort_order: resources.length }} courseSlug={course.slug} onCancel={() => setAdding(false)} onSaved={() => setAdding(false)} onError={onError} />
      ) : (
        <button onClick={() => setAdding(true)} className="mt-3 text-sm font-medium text-teal-deep">
          + Add resource
        </button>
      )}
    </section>
  );
}

function ResourceForm({
  input,
  courseSlug,
  onCancel,
  onSaved,
  onError,
}: {
  input: ResourceInput;
  courseSlug: string;
  onCancel: () => void;
  onSaved: () => void;
  onError: (text: string) => void;
}) {
  const router = useRouter();
  const [form, setForm] = useState(input);
  const [saving, setSaving] = useState(false);
  const { upload, progress, fileName, uploading } = useUpload(courseSlug, onError);

  function set<K extends keyof ResourceInput>(key: K, value: ResourceInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const path = await upload(file);
    if (path) set("file_path", path);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    const result = await saveResource(form);
    setSaving(false);
    if (!result.ok) return onError(errorText(result));
    router.refresh();
    onSaved();
  }

  return (
    <form onSubmit={onSubmit} className="mt-3 flex flex-col gap-3 rounded-field border border-line bg-cream p-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Title (Persian)" value={form.title} onChange={(e) => set("title", e.target.value)} required />
        <Field label="Title (English)" value={form.title_en} onChange={(e) => set("title_en", e.target.value)} ltr />
      </div>

      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium">File</span>
        {form.file_path ? (
          <div className="flex items-center gap-2 rounded-field border border-line bg-surface px-3 py-2 text-xs text-ink-soft">
            <span className="min-w-0 flex-1 truncate" dir="ltr">
              {form.file_path}
            </span>
            <button type="button" onClick={() => set("file_path", null)} className="shrink-0 font-medium text-danger">
              Remove
            </button>
          </div>
        ) : (
          <input type="file" onChange={onFile} disabled={uploading} className="block w-full text-sm file:me-3 file:rounded-full file:border-0 file:bg-cream-deep file:px-4 file:py-2 file:text-ink disabled:opacity-50" />
        )}
        <UploadProgress progress={progress} fileName={fileName} />
      </label>

      <div className="flex gap-2">
        <Button type="submit" loading={saving} disabled={uploading} className="w-auto! px-6">
          Save resource
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel} className="w-auto! px-6">
          Cancel
        </Button>
      </div>
    </form>
  );
}

function UnitBlock({ unit, course, lessons, onError }: { unit: CourseUnit; course: Course; lessons: CourseLesson[]; onError: (text: string) => void }) {
  const [addingLesson, setAddingLesson] = useState(false);
  const [editing, setEditing] = useState<LessonInput | null>(null);
  const [contentFor, setContentFor] = useState<LessonInput | null>(null);
  const [exercisesFor, setExercisesFor] = useState<string | null>(null);
  const [savingIcon, setSavingIcon] = useState(false);
  const [renaming, setRenaming] = useState<{ title: string; title_en: string } | null>(null);
  const [savingName, setSavingName] = useState(false);
  const [lessonOrder, setLessonOrder] = useState<CourseLesson[] | null>(null);
  const [savingLessonOrder, setSavingLessonOrder] = useState(false);
  const Icon = UNIT_ICONS[unit.icon];

  function moveLesson(i: number, dir: -1 | 1) {
    setLessonOrder((list) => {
      if (!list) return list;
      const j = i + dir;
      if (j < 0 || j >= list.length) return list;
      const next = [...list];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  async function saveLessonOrder() {
    if (!lessonOrder) return;
    setSavingLessonOrder(true);
    const result = await reorderLessons(course.id, unit.id, lessonOrder.map((lesson) => lesson.id));
    setSavingLessonOrder(false);
    if (!result.ok) return onError(errorText(result));
    setLessonOrder(null);
  }

  async function saveName(e: FormEvent) {
    e.preventDefault();
    if (!renaming) return;
    setSavingName(true);
    const result = await saveUnit({ id: unit.id, course_id: course.id, title: renaming.title, title_en: renaming.title_en, sort_order: unit.sort_order, icon: unit.icon });
    setSavingName(false);
    if (!result.ok) return onError(errorText(result));
    setRenaming(null);
  }

  async function changeIcon(icon: UnitIconKey) {
    setSavingIcon(true);
    const result = await saveUnit({ id: unit.id, course_id: course.id, title: unit.title, title_en: unit.title_en ?? "", sort_order: unit.sort_order, icon });
    setSavingIcon(false);
    if (!result.ok) onError(errorText(result));
  }

  return (
    <section className="rounded-card border border-line bg-surface p-4 shadow-soft">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <Icon width={18} height={18} className="shrink-0 text-ink-faint" />
          <div className="min-w-0">
            <h3 className="truncate font-display text-lg font-semibold" dir="auto">
              {unit.title}
            </h3>
            {unit.title_en && (
              <p className="truncate text-xs text-ink-faint" dir="ltr">
                {unit.title_en}
              </p>
            )}
          </div>
          {!renaming && (
            <button type="button" onClick={() => setRenaming({ title: unit.title, title_en: unit.title_en ?? "" })} className="shrink-0 text-xs font-medium text-teal-deep">
              Edit
            </button>
          )}
        </div>
        <select value={unit.icon} disabled={savingIcon} onChange={(e) => changeIcon(e.target.value as UnitIconKey)} className={`${selectClass} h-9 shrink-0 text-xs`}>
          {UNIT_ICON_KEYS.map((key) => (
            <option key={key} value={key}>
              {key}
            </option>
          ))}
        </select>
        <button
          onClick={async () => {
            if (!confirm(`Delete unit "${unit.title}" and all its lessons?`)) return;
            const result = await deleteUnit(unit.id, course.id);
            if (!result.ok) onError(errorText(result));
          }}
          aria-label="Delete unit"
          className="grid size-8 shrink-0 place-items-center rounded-full text-ink-faint hover:bg-danger-soft hover:text-danger"
        >
          <TrashIcon width={16} height={16} />
        </button>
      </div>

      {renaming && (
        <form onSubmit={saveName} className="mt-3 flex flex-col gap-3 rounded-field bg-cream p-3 sm:flex-row sm:items-end">
          <Field label="Unit title (Persian)" value={renaming.title} onChange={(e) => setRenaming({ ...renaming, title: e.target.value })} required className="flex-1" />
          <Field label="Title (English)" value={renaming.title_en} onChange={(e) => setRenaming({ ...renaming, title_en: e.target.value })} ltr className="flex-1" />
          <div className="flex shrink-0 gap-2">
            <Button type="submit" loading={savingName} className="w-auto! px-6">
              Save
            </Button>
            <Button type="button" variant="secondary" onClick={() => setRenaming(null)} className="w-auto! px-6">
              Cancel
            </Button>
          </div>
        </form>
      )}

      <h4 className="mt-4 text-sm font-semibold">Lesson cards</h4>
      {lessons.length > 1 && !lessonOrder && (
        <Button type="button" variant="secondary" onClick={() => setLessonOrder([...lessons])} className="mt-2 w-auto! self-start px-5">
          Change lesson order
        </Button>
      )}
      {lessonOrder && (
        <section className="mt-2 flex flex-col gap-3 rounded-field border border-line bg-cream p-3">
          <p className="text-xs text-ink-soft">Move the lesson cards up or down, then save the new order.</p>
          <ol className="flex flex-col gap-2">
            {lessonOrder.map((lesson, i) => (
              <li key={lesson.id} className="flex items-center gap-2 rounded-field border border-line bg-surface px-3 py-2">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-violet text-xs font-semibold text-white">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium" dir="auto">{lesson.title}</span>
                <button type="button" onClick={() => moveLesson(i, -1)} disabled={i === 0} aria-label="Move lesson up" className="px-2 text-ink-soft disabled:opacity-30">↑</button>
                <button type="button" onClick={() => moveLesson(i, 1)} disabled={i === lessonOrder.length - 1} aria-label="Move lesson down" className="px-2 text-ink-soft disabled:opacity-30">↓</button>
              </li>
            ))}
          </ol>
          <div className="flex gap-2">
            <Button type="button" loading={savingLessonOrder} onClick={saveLessonOrder} className="w-auto! px-5">Save order</Button>
            <Button type="button" variant="secondary" onClick={() => setLessonOrder(null)} className="w-auto! px-5">Cancel</Button>
          </div>
        </section>
      )}
      <ul className="mt-2 flex flex-col gap-2">
        {lessons.map((l) => (
          <li key={l.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-field bg-cream px-3 py-2">
            <span className="min-w-0 flex-1 truncate text-sm font-medium" dir="auto">
              {l.title}
              <span className={`ms-2 rounded-full px-2 py-0.5 text-[11px] font-semibold ${l.parts.length > 0 ? "bg-success-soft text-success" : "bg-cream-deep text-ink-faint"}`}>
                {l.parts.length > 0 ? `${l.parts.length} parts` : l.video_path ? "old video" : "no content"}
              </span>
              {l.kind === "practice" && (l.exercises?.length ?? 0) > 0 && (
                <span className="ms-1.5 rounded-full bg-violet-soft px-2 py-0.5 text-[11px] font-semibold text-violet">{l.exercises.length} exercises</span>
              )}
            </span>
            <div className="flex shrink-0 items-center gap-3">
              <button
                onClick={() => {
                  setAddingLesson(false);
                  setEditing(null);
                  setExercisesFor(null);
                  setContentFor(toLessonInput(l));
                }}
                className="text-xs font-medium text-violet"
              >
                Add content
              </button>
              {/* Interactive exercises belong to practice cards only (set the card's type to Practice to get them). */}
              {l.kind === "practice" && (
                // Practice has its own admin page now (smart + hand-written, each switchable).
                <Link href={`/admin/practice/${l.id}`} className="text-xs font-medium text-violet">
                  Practice ↗
                </Link>
              )}
              <button
                onClick={() => {
                  setContentFor(null);
                  setExercisesFor(null);
                  setEditing(toLessonInput(l));
                }}
                className="text-xs font-medium text-teal-deep"
              >
                Edit card
              </button>
              <button
                onClick={async () => {
                  if (!confirm(`Delete lesson "${l.title}"?`)) return;
                  const result = await deleteLesson(l.id, course.id);
                  if (!result.ok) onError(errorText(result));
                }}
                aria-label="Delete lesson"
                className="grid size-7 place-items-center rounded-full text-ink-faint hover:bg-danger-soft hover:text-danger"
              >
                <TrashIcon width={14} height={14} />
              </button>
            </div>
          </li>
        ))}
      </ul>

      {exercisesFor && lessons.some((l) => l.id === exercisesFor && l.kind === "practice") ? (
        <ExercisesEditor key={exercisesFor} lesson={lessons.find((l) => l.id === exercisesFor)!} courseId={course.id} onClose={() => setExercisesFor(null)} />
      ) : contentFor ? (
        <LessonContentForm key={contentFor.id} input={contentFor} courseSlug={course.slug} onCancel={() => setContentFor(null)} onSaved={() => setContentFor(null)} onError={onError} />
      ) : editing ? (
        <LessonForm
          key={editing.id ?? "new"}
          input={editing}
          courseSlug={course.slug}
          onCancel={() => setEditing(null)}
          onSaved={() => setEditing(null)}
          onError={onError}
        />
      ) : addingLesson ? (
        <LessonForm
          key="new"
          input={EMPTY_LESSON(unit.id, course.id, lessons.length)}
          courseSlug={course.slug}
          onCancel={() => setAddingLesson(false)}
          onSaved={() => setAddingLesson(false)}
          onError={onError}
        />
      ) : (
        <button onClick={() => setAddingLesson(true)} className="mt-3 text-sm font-medium text-teal-deep">
          + Add lesson card
        </button>
      )}
    </section>
  );
}

function LessonForm({
  input,
  courseSlug,
  onCancel,
  onSaved,
  onError,
}: {
  input: LessonInput;
  courseSlug: string;
  onCancel: () => void;
  onSaved: () => void;
  onError: (text: string) => void;
}) {
  const router = useRouter();
  const [form, setForm] = useState(input);
  const [vocabText, setVocabText] = useState(vocabToText(input.vocabulary));
  const [saving, setSaving] = useState(false);
  const { upload, progress, fileName, uploading } = useUpload(courseSlug, onError);

  function set<K extends keyof LessonInput>(key: K, value: LessonInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onVideo(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const seconds = await readMediaSeconds(file);
    const path = await upload(file, "video");
    if (path) {
      set("video_path", path);
      set("video_duration_seconds", seconds);
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    const result = await saveLesson({ ...form, vocabulary: textToVocab(vocabText) });
    setSaving(false);
    if (!result.ok) return onError(errorText(result));
    router.refresh();
    onSaved();
  }

  const part1Filled = form.content_type === "video" ? Boolean(form.video_path) : form.slides.length > 0;
  const part2Filled = Boolean(form.script.trim() || form.script_en.trim());
  const part3Filled = vocabText.trim() !== "";
  const part4Filled = Boolean(form.notes.trim());

  return (
    <form onSubmit={onSubmit} className="mt-3 flex flex-col gap-4 rounded-field border border-line bg-cream p-3">
      <FormSection
        title="Lesson card"
        hint="The lesson's own information: shown on the lesson list card and at the top of the lesson page, under the video. Add the lesson's videos and files with “Add content” on the lesson row."
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Title (Persian)" value={form.title} onChange={(e) => set("title", e.target.value)} required />
          <Field label="Title (English)" value={form.title_en} onChange={(e) => set("title_en", e.target.value)} ltr />
          <Field label="Korean title (shown big on the lesson card, optional)" value={form.title_ko} onChange={(e) => set("title_ko", e.target.value)} ltr />
          <Labeled label="Duration (calculated from the files on save)">
            <p className="m-0 flex h-10 items-center text-sm text-ink-soft" dir="ltr">
              {form.duration_minutes ? `${form.duration_minutes} min` : "—"}
            </p>
          </Labeled>
          <Labeled label="Lesson type (sets the card's icon and color)">
            <select value={form.kind ?? ""} onChange={(e) => set("kind", e.target.value ? (e.target.value as LessonKind) : null)} className={selectClass}>
              <option value="">— unit icon and color —</option>
              {LESSON_KINDS.map((key) => (
                <option key={key} value={key}>
                  {key}
                </option>
              ))}
            </select>
          </Labeled>
        </div>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">&quot;In this lesson you will learn&quot; (Persian), one per line</span>
          <textarea rows={3} value={form.objectives} onChange={(e) => set("objectives", e.target.value)} dir="auto" className={textareaClass} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">&quot;In this lesson you will learn&quot; (English), one per line</span>
          <textarea rows={3} value={form.objectives_en} onChange={(e) => set("objectives_en", e.target.value)} dir="ltr" className={textareaClass} />
        </label>
      </FormSection>

      <details className="rounded-field border border-line bg-surface p-3">
        <summary className="cursor-pointer text-sm font-semibold">Old fixed content (video, script, vocabulary, notes, downloads)</summary>
        <div className="mt-3 flex flex-col gap-4">
      <p className="text-xs leading-5 text-ink-soft">
        The older fixed content. Learners only see it when the lesson has no content parts (use &quot;Add content&quot; on the lesson row to define parts of your own).
      </p>

      <FormSection step={1} title="Part 1: Video or slides" hint="The main content, always shown first. Upload the lesson video here, or build slides if there is no recording." filled={part1Filled}>
        <div className="flex gap-2">
          {(["video", "slides"] as const).map((ct) => (
            <button
              key={ct}
              type="button"
              onClick={() => set("content_type", ct)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${form.content_type === ct ? "bg-violet text-white" : "border border-line bg-surface text-ink-soft"}`}
            >
              {ct === "video" ? "Video (upload)" : "Slides (no recording)"}
            </button>
          ))}
        </div>
        {form.content_type === "video" ? (
          <div className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">Video file</span>
            {form.video_path ? (
              <div className="flex items-center gap-2 rounded-field border border-line bg-surface px-3 py-2 text-xs text-ink-soft">
                <span className="min-w-0 flex-1 truncate" dir="ltr">
                  {form.video_path}
                </span>
                <button type="button" onClick={() => set("video_path", null)} className="shrink-0 font-medium text-danger">
                  Remove
                </button>
              </div>
            ) : (
              <input type="file" accept="video/*" onChange={onVideo} disabled={uploading} className="block w-full text-sm file:me-3 file:rounded-full file:border-0 file:bg-cream-deep file:px-4 file:py-2 file:text-ink disabled:opacity-50" />
            )}
            <UploadProgress progress={progress} fileName={fileName} />
          </div>
        ) : (
          <SlideEditor slides={form.slides} onChange={(slides) => set("slides", slides)} />
        )}
      </FormSection>

      <FormSection step={2} title="Part 2: Script" hint="The lesson text the learner reads after the video. Leave both empty to hide this part." filled={part2Filled}>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Script (Persian)</span>
          <textarea rows={3} value={form.script} onChange={(e) => set("script", e.target.value)} dir="auto" className={textareaClass} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Script (English)</span>
          <textarea rows={3} value={form.script_en} onChange={(e) => set("script_en", e.target.value)} dir="ltr" className={textareaClass} />
        </label>
      </FormSection>

      <FormSection step={3} title="Part 3: Vocabulary" hint="Becomes flashcards. Leave empty to hide this part." filled={part3Filled}>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">One word per line: korean | persian | english (optional)</span>
          <textarea rows={4} value={vocabText} onChange={(e) => setVocabText(e.target.value)} dir="ltr" className={textareaClass} placeholder={"안녕하세요 | سلام | hello"} />
        </label>
      </FormSection>

      <FormSection step={4} title="Part 4: Notes" hint="Extra tips for the lesson. Leave empty to hide this part." filled={part4Filled}>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Notes</span>
          <textarea rows={2} value={form.notes} onChange={(e) => set("notes", e.target.value)} dir="auto" className={textareaClass} />
        </label>
      </FormSection>

      <FormSection title="Lesson files (downloads)" hint="Files the learner can download, shown under the parts: PDFs, audio and so on. These are not one of the parts.">
        <MaterialsEditor materials={form.materials} courseSlug={courseSlug} onChange={(materials) => set("materials", materials)} onError={onError} />
      </FormSection>

        </div>
      </details>

      <div className="flex gap-2">
        <Button type="submit" loading={saving} disabled={uploading} className="w-auto! px-6">
          Save lesson
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel} className="w-auto! px-6">
          Cancel
        </Button>
      </div>
    </form>
  );
}

/** The teacher defines how many parts a lesson has; each part is only a title and one uploaded file. */
function LessonContentForm({
  input,
  courseSlug,
  onCancel,
  onSaved,
  onError,
}: {
  input: LessonInput;
  courseSlug: string;
  onCancel: () => void;
  onSaved: () => void;
  onError: (text: string) => void;
}) {
  const router = useRouter();
  // A lesson with only the older single video starts with that video as part 1; saving switches it to parts.
  const imported = input.parts.length === 0 && Boolean(input.video_path);
  const [parts, setParts] = useState<LessonPart[]>(imported ? [{ id: crypto.randomUUID(), title: "", title_en: "", file_path: input.video_path, duration_seconds: input.video_duration_seconds ?? null }] : input.parts);
  const [busy, setBusy] = useState(0);
  const [saving, setSaving] = useState(false);

  function setCount(n: number) {
    const count = Math.max(0, Math.min(30, Math.round(n) || 0));
    if (count < parts.length) {
      const dropped = parts.slice(count);
      if (dropped.some((p) => p.title.trim() || p.file_path) && !confirm(`Remove ${dropped.length} part(s) that already have a title or file?`)) return;
      setParts(parts.slice(0, count));
    } else {
      setParts([...parts, ...Array.from({ length: count - parts.length }, () => ({ id: crypto.randomUUID(), title: "", title_en: "", file_path: null }))]);
    }
  }
  function update(i: number, patch: Partial<LessonPart>) {
    setParts((list) => list.map((p, idx) => (idx === i ? { ...p, ...patch } : p)));
  }
  function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= parts.length) return;
    setParts((list) => {
      const next = [...list];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    const result = await saveLesson({ ...input, parts });
    setSaving(false);
    if (!result.ok) return onError(errorText(result));
    router.refresh();
    onSaved();
  }

  return (
    <form onSubmit={onSubmit} className="mt-3 flex flex-col gap-3 rounded-field border border-line bg-cream p-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h4 className="text-sm font-semibold" dir="auto">
            Content for: {input.title}
          </h4>
          <p className="mt-1 text-xs leading-5 text-ink-soft">
            Choose how many parts this lesson has. Each part is a title and one file (video, audio, PDF or image). Learners go through them in order, under the lesson card.
          </p>
        </div>
        <label className="flex flex-col gap-1 text-xs font-medium">
          Number of parts
          <input type="number" min={0} max={30} value={parts.length} onChange={(e) => setCount(Number(e.target.value))} className={`${inputClass} w-24`} dir="ltr" />
        </label>
      </div>

      <DurationNote parts={parts} />

      {imported && <p className="rounded-field bg-gold-soft px-3 py-2 text-xs leading-5 text-gold-deep">This lesson has an older single video. It is filled in as part 1. Give it a title and save to switch the lesson to parts.</p>}

      {parts.length === 0 ? (
        <p className="rounded-field border border-dashed border-line p-4 text-center text-sm text-ink-soft">No parts yet. Set the number above or press &quot;Add part&quot;.</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {parts.map((part, i) => (
            <PartRow
              key={part.id}
              index={i}
              total={parts.length}
              part={part}
              courseSlug={courseSlug}
              onChange={(patch) => update(i, patch)}
              onMove={(dir) => move(i, dir)}
              onRemove={() => setParts((list) => list.filter((_, idx) => idx !== i))}
              onBusy={(delta) => setBusy((n) => n + delta)}
              onError={onError}
            />
          ))}
        </ol>
      )}

      <button type="button" onClick={() => setCount(parts.length + 1)} disabled={parts.length >= 30} className="self-start text-sm font-medium text-teal-deep disabled:opacity-40">
        + Add part
      </button>

      <div className="flex gap-2">
        <Button type="submit" loading={saving} disabled={busy > 0} className="w-auto! px-6">
          Save content
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel} className="w-auto! px-6">
          Cancel
        </Button>
      </div>
    </form>
  );
}

/** The lesson's length from its parts' files, or what is missing before it can be calculated. */
function DurationNote({ parts }: { parts: LessonPart[] }) {
  const minutes = lessonMinutesFromMedia({ parts, videoPath: null, videoSeconds: null });
  const unmeasured = parts.filter((p) => isTimedPath(p.file_path) && !p.duration_seconds).length;
  if (minutes !== null) return <p className="m-0 text-xs font-medium text-teal-deep">Lesson length from the files: {minutes} min (saved with the content)</p>;
  if (unmeasured > 0) return <p className="m-0 rounded-field bg-gold-soft px-3 py-2 text-xs leading-5 text-gold-deep">{unmeasured} file(s) have no measured length yet. Upload them again to measure. The lesson keeps its current minutes until then.</p>;
  return null;
}

function PartRow({
  index,
  total,
  part,
  courseSlug,
  onChange,
  onMove,
  onRemove,
  onBusy,
  onError,
}: {
  index: number;
  total: number;
  part: LessonPart;
  courseSlug: string;
  onChange: (patch: Partial<LessonPart>) => void;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
  onBusy: (delta: number) => void;
  onError: (text: string) => void;
}) {
  const { upload, progress, fileName, uploading } = useUpload(courseSlug, onError);

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    onBusy(1);
    const seconds = await readMediaSeconds(file);
    const path = await upload(file, partKind(file.name));
    onBusy(-1);
    if (path) onChange({ file_path: path, duration_seconds: seconds });
  }

  return (
    <li className="flex flex-col gap-2 rounded-field border border-line bg-surface p-3">
      <div className="flex items-center gap-2">
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-violet text-xs font-semibold text-white">{index + 1}</span>
        <div className="grid min-w-0 flex-1 gap-1.5 sm:grid-cols-2">
          <input value={part.title} onChange={(e) => onChange({ title: e.target.value })} placeholder="Part title (Persian)" maxLength={120} dir="auto" className={`${inputClass} min-w-0`} aria-label={`Persian title of part ${index + 1}`} />
          <input value={part.title_en ?? ""} onChange={(e) => onChange({ title_en: e.target.value })} placeholder="Part title (English)" maxLength={120} dir="ltr" className={`${inputClass} min-w-0`} aria-label={`English title of part ${index + 1}`} />
        <textarea value={part.description ?? ""} onChange={(e) => onChange({ description: e.target.value })} placeholder="نکته یا توضیح این بخش (اختیاری)" maxLength={2000} rows={2} dir="auto" className={`${inputClass} min-w-0 sm:col-span-2`} aria-label={`Description of part ${index + 1}`} />
        </div>
        <button type="button" onClick={() => onMove(-1)} disabled={index === 0} aria-label="Move up" className="px-1 text-ink-soft disabled:opacity-30">
          ↑
        </button>
        <button type="button" onClick={() => onMove(1)} disabled={index === total - 1} aria-label="Move down" className="px-1 text-ink-soft disabled:opacity-30">
          ↓
        </button>
        <button type="button" onClick={onRemove} aria-label="Remove part" className="grid size-7 shrink-0 place-items-center rounded-full text-ink-faint hover:bg-danger-soft hover:text-danger">
          <TrashIcon width={14} height={14} />
        </button>
      </div>
      {part.file_path ? (
        <div className="flex items-center gap-2 rounded-field border border-line bg-cream px-3 py-2 text-xs text-ink-soft">
          <span className="shrink-0 rounded-full bg-cream-deep px-2 py-0.5 font-semibold uppercase">{partKind(part.file_path)}</span>
          {part.duration_seconds ? (
            <span className="shrink-0 tabular-nums font-medium text-ink">{formatLength(part.duration_seconds)}</span>
          ) : isTimedPath(part.file_path) ? (
            <span className="shrink-0 font-medium text-gold-deep">no length yet</span>
          ) : null}
          <span className="min-w-0 flex-1 truncate" dir="ltr">
            {part.file_path}
          </span>
          <button type="button" onClick={() => onChange({ file_path: null })} className="shrink-0 font-medium text-danger">
            Remove
          </button>
        </div>
      ) : (
        <input type="file" onChange={onFile} disabled={uploading} className="block w-full text-sm file:me-3 file:rounded-full file:border-0 file:bg-cream-deep file:px-4 file:py-2 file:text-ink disabled:opacity-50" />
      )}
      <UploadProgress progress={progress} fileName={fileName} />
    </li>
  );
}

/** A boxed group in the lesson form: what it is, where learners see it, and (for parts) whether it has content yet. */
function FormSection({ step, title, hint, filled, children }: { step?: number; title: string; hint: string; filled?: boolean; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-field border border-line bg-surface p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="flex items-center gap-2 text-sm font-semibold">
            {step !== undefined && <span className="grid size-5 shrink-0 place-items-center rounded-full bg-violet text-[11px] text-white">{step}</span>}
            {title}
          </h4>
          <p className="mt-1 text-xs leading-5 text-ink-soft">{hint}</p>
        </div>
        {filled !== undefined && (
          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${filled ? "bg-success-soft text-success" : "bg-cream-deep text-ink-faint"}`}>{filled ? "Has content" : "Empty"}</span>
        )}
      </div>
      {children}
    </section>
  );
}

function SlideEditor({ slides, onChange }: { slides: SlideContent[]; onChange: (slides: SlideContent[]) => void }) {
  function update(i: number, patch: Partial<SlideContent>) {
    onChange(slides.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));
  }
  function remove(i: number) {
    onChange(slides.filter((_, idx) => idx !== i));
  }
  function add() {
    onChange([...slides, { title: "", body: "" }]);
  }
  function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= slides.length) return;
    const next = [...slides];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  }

  return (
    <div className="flex flex-col gap-3 text-sm">
      <span className="font-medium">Slides ({slides.length})</span>
      {slides.map((s, i) => (
        <div key={i} className="flex flex-col gap-2 rounded-field border border-line bg-surface p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-ink-faint">Slide {i + 1}</span>
            <div className="flex gap-1 text-xs">
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="disabled:opacity-30">
                ↑
              </button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === slides.length - 1} className="disabled:opacity-30">
                ↓
              </button>
              <button type="button" onClick={() => remove(i)} className="ms-2 font-medium text-danger">
                Remove
              </button>
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <Field label="Title (Persian)" value={s.title} onChange={(e) => update(i, { title: e.target.value })} />
            <Field label="Title (English)" value={s.title_en ?? ""} onChange={(e) => update(i, { title_en: e.target.value })} ltr />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <textarea rows={2} value={s.body} onChange={(e) => update(i, { body: e.target.value })} placeholder="Body (Persian)" dir="auto" className={textareaClass} />
            <textarea rows={2} value={s.body_en ?? ""} onChange={(e) => update(i, { body_en: e.target.value })} placeholder="Body (English)" dir="ltr" className={textareaClass} />
          </div>
          <Field label="Korean text on this slide (optional)" value={s.ko ?? ""} onChange={(e) => update(i, { ko: e.target.value })} ltr />
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium">Alphabet chart on this slide (optional)</span>
            <select
              value={s.chart ?? ""}
              onChange={(e) => update(i, { chart: (e.target.value || undefined) as SlideContent["chart"] })}
              className="h-11 rounded-field border border-line bg-surface px-3 text-sm outline-none focus:border-teal focus:ring-4 focus:ring-teal/15"
            >
              <option value="">— None —</option>
              <option value="consonants">Consonants (19)</option>
              <option value="vowels">Vowels (21)</option>
            </select>
          </label>
        </div>
      ))}
      <button type="button" onClick={add} className="self-start text-sm font-medium text-teal-deep">
        + Add slide
      </button>
    </div>
  );
}

function MaterialsEditor({
  materials,
  courseSlug,
  onChange,
  onError,
}: {
  materials: LessonMaterial[];
  courseSlug: string;
  onChange: (materials: LessonMaterial[]) => void;
  onError: (text: string) => void;
}) {
  const { upload, progress, fileName, uploading } = useUpload(courseSlug, onError);

  function update(i: number, patch: Partial<LessonMaterial>) {
    onChange(materials.map((m, idx) => (idx === i ? { ...m, ...patch } : m)));
  }
  function remove(i: number) {
    onChange(materials.filter((_, idx) => idx !== i));
  }

  async function addFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const path = await upload(file);
    if (path) onChange([...materials, { title: file.name, file_path: path }]);
  }

  return (
    <div className="flex flex-col gap-3 text-sm">
      <span className="text-xs text-ink-faint">Downloads shown under the lesson (PDF, audio, …). Each one needs a title.</span>
      {materials.map((mat, i) => (
        <div key={i} className="flex flex-col gap-2 rounded-field border border-line bg-surface p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="min-w-0 flex-1 truncate text-xs text-ink-faint" dir="ltr">
              {mat.file_path}
            </span>
            <button type="button" onClick={() => remove(i)} className="shrink-0 font-medium text-danger">
              Remove
            </button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <input placeholder="Title (Persian)" value={mat.title} onChange={(e) => update(i, { title: e.target.value })} dir="auto" className={inputClass} />
            <input placeholder="Title (English)" value={mat.title_en ?? ""} onChange={(e) => update(i, { title_en: e.target.value })} dir="ltr" className={inputClass} />
          </div>
        </div>
      ))}
      <input type="file" onChange={addFile} disabled={uploading} className="block w-full text-sm file:me-3 file:rounded-full file:border-0 file:bg-cream-deep file:px-4 file:py-2 file:text-ink disabled:opacity-50" />
      <UploadProgress progress={progress} fileName={fileName} />
    </div>
  );
}

const inputClass = "h-10 rounded-field border border-line bg-cream px-3 text-sm outline-none focus:border-teal focus:ring-4 focus:ring-teal/15";
const textareaClass = "rounded-field border border-line bg-surface px-3 py-2 text-sm leading-6 outline-none focus:border-teal focus:ring-4 focus:ring-teal/15";
const selectClass = "h-13 rounded-field border border-line bg-surface px-4 text-[15px] outline-none focus:border-teal focus:ring-4 focus:ring-teal/15";

function Labeled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      {children}
    </div>
  );
}
