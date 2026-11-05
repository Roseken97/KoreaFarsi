"use client";

import Link from "next/link";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { COVER_VIDEO_HINT, VIDEO_MIGRATION_TEXT, VideoUpload } from "@/components/admin/VideoUpload";
import { TrashIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { deleteCourse, saveCourse, type AdminResult, type CourseInput } from "@/lib/courses/admin-actions";
import { SKILL_ICON_KEYS, SKILL_ICONS } from "@/lib/courses/skillIcons";
import type { Course, CourseSkill, SkillIconKey } from "@/lib/courses/types";
import { createUploadTicket } from "@/lib/products/admin-actions";
import { createClient } from "@/lib/supabase/client";

const EMPTY: CourseInput = {
  id: null,
  slug: "",
  product_id: null,
  title: "",
  title_en: "",
  description: "",
  description_en: "",
  level: "",
  cover_image_url: null,
  cover_video_url: null,
  is_available: true,
  is_preview: false,
  sort_order: 0,
  skills: [],
  category: "four-skills",
};

const CATEGORY_MIGRATION_TEXT =
  "Specialized courses need a database update first: run supabase/migrations/0041_course_category.sql in Supabase → SQL Editor, then save again.";

function toInput(c: Course): CourseInput {
  return {
    id: c.id,
    slug: c.slug,
    product_id: c.product_id,
    title: c.title,
    title_en: c.title_en ?? "",
    description: c.description ?? "",
    description_en: c.description_en ?? "",
    level: c.level ?? "",
    cover_image_url: c.cover_image_url,
    cover_video_url: c.cover_video_url ?? null,
    is_available: c.is_available,
    is_preview: c.is_preview,
    sort_order: c.sort_order,
    skills: c.skills ?? [],
    category: c.category === "specialized" ? "specialized" : "four-skills",
  };
}

export function CoursesAdmin({ courses, products }: { courses: Course[]; products: { id: string; slug: string; title: string }[] }) {
  const [form, setForm] = useState<CourseInput>(EMPTY);
  const [status, setStatus] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [videoBusy, setVideoBusy] = useState(false);
  const [inlineEditing, setInlineEditing] = useState<string | null>(null);
  const [inlineForms, setInlineForms] = useState<Record<string, { title: string; title_en: string }>>({});

  const errorText = (r: AdminResult) => (r.ok ? "" : r.error === "slug" ? "That slug is missing or already in use." : r.error === "title" ? "Please enter a title." : r.error === "forbidden" ? "This page is only available to KoreaFarsi admins." : r.error === "video" ? VIDEO_MIGRATION_TEXT : r.error === "category" ? CATEGORY_MIGRATION_TEXT : "Couldn't save. Please try again.");

  function set<K extends keyof CourseInput>(key: K, value: CourseInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onCover(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!form.slug.trim()) return setStatus({ tone: "error", text: "Set a slug before uploading a cover." });
    setUploading(true);
    const ticket = await createUploadTicket("cover", form.slug.trim().toLowerCase(), file.name);
    if (!ticket.ok) {
      setUploading(false);
      return setStatus({ tone: "error", text: "Couldn't start the upload." });
    }
    const supabase = createClient();
    const { error } = await supabase.storage.from(ticket.bucket).uploadToSignedUrl(ticket.path, ticket.token, file);
    setUploading(false);
    if (error) return setStatus({ tone: "error", text: `Upload failed: ${error.message}` });
    const { data } = supabase.storage.from("covers").getPublicUrl(ticket.path);
    set("cover_image_url", data.publicUrl);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    const result = await saveCourse(form);
    setSaving(false);
    if (!result.ok) return setStatus({ tone: "error", text: errorText(result) });
    setStatus({ tone: "success", text: form.id ? "Course updated." : "Course created." });
    setForm(EMPTY);
  }

  async function saveInlineTitle(courseId: string) {
    const inlineForm = inlineForms[courseId];
    if (!inlineForm || !inlineForm.title.trim()) {
      setStatus({ tone: "error", text: "Title cannot be empty." });
      return;
    }

    setSaving(true);
    const course = courses.find((c) => c.id === courseId);
    if (!course) return;

    const result = await saveCourse({
      id: courseId,
      slug: course.slug,
      title: inlineForm.title,
      title_en: inlineForm.title_en,
      description: course.description ?? "",
      description_en: course.description_en ?? "",
      level: course.level ?? "",
      product_id: course.product_id,
      cover_image_url: course.cover_image_url,
      cover_video_url: course.cover_video_url ?? null,
      is_available: course.is_available,
      is_preview: course.is_preview,
      sort_order: course.sort_order,
      skills: course.skills ?? [],
      category: course.category === "specialized" ? "specialized" : "four-skills",
    });

    setSaving(false);
    if (!result.ok) {
      setStatus({ tone: "error", text: errorText(result) });
    } else {
      setStatus({ tone: "success", text: "Course title updated." });
      setInlineEditing(null);
      setInlineForms((f) => {
        const next = { ...f };
        delete next[courseId];
        return next;
      });
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4 rounded-card bg-surface p-5 shadow-soft">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">{form.id ? "Edit course" : "New course"}</h2>
          {form.id && (
            <button type="button" onClick={() => setForm(EMPTY)} className="text-sm text-ink-soft hover:text-ink">
              Cancel edit
            </button>
          )}
        </div>
        {status && <Notice tone={status.tone}>{status.text}</Notice>}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Slug" value={form.slug} onChange={(e) => set("slug", e.target.value)} ltr required />
          <Field label="Level (type beginner / intermediate / advanced to match the course list filter)" value={form.level} onChange={(e) => set("level", e.target.value)} ltr />
          <fieldset className="flex flex-col gap-1.5 sm:col-span-2">
            <legend className="text-sm font-medium">Category (the lane it shows in, in the shop and in My Courses)</legend>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["four-skills", "دوره‌های چهارمهارت · Four skills"],
                  ["specialized", "دوره‌های تخصصی · Specialized"],
                ] as const
              ).map(([value, label]) => (
                <label
                  key={value}
                  className={`flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm ${form.category === value ? "border-teal bg-teal-mist font-semibold text-teal-deep" : "border-line"}`}
                >
                  <input type="radio" name="category" value={value} checked={form.category === value} onChange={() => set("category", value)} className="size-4" />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <Field label="Title (Persian)" value={form.title} onChange={(e) => set("title", e.target.value)} required />
          <Field label="Title (English)" value={form.title_en} onChange={(e) => set("title_en", e.target.value)} ltr />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Labeled label="Description (Persian)">
            <textarea rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} dir="auto" className={textareaClass} />
          </Labeled>
          <Labeled label="Description (English)">
            <textarea rows={3} value={form.description_en} onChange={(e) => set("description_en", e.target.value)} dir="ltr" className={textareaClass} />
          </Labeled>
        </div>

        <Labeled label="Requires this product (leave empty = open to any signed-in user)">
          <select value={form.product_id ?? ""} onChange={(e) => set("product_id", e.target.value || null)} className={selectClass}>
            <option value="">— Open to everyone —</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} ({p.slug})
              </option>
            ))}
          </select>
        </Labeled>

        <Labeled label="Cover image">
          {form.cover_image_url ? (
            <div className="flex items-center gap-2 rounded-field border border-line bg-cream px-3 py-2 text-xs text-ink-soft">
              <span className="min-w-0 flex-1 truncate" dir="ltr">
                {form.cover_image_url}
              </span>
              <button type="button" onClick={() => set("cover_image_url", null)} className="shrink-0 font-medium text-danger">
                Remove
              </button>
            </div>
          ) : (
            <input type="file" accept="image/*" onChange={onCover} disabled={uploading} className="block w-full text-sm file:me-3 file:rounded-full file:border-0 file:bg-cream-deep file:px-4 file:py-2 file:text-ink disabled:opacity-50" />
          )}
          {uploading && <span className="text-xs text-ink-faint">Uploading…</span>}
        </Labeled>

        <Labeled label={`Cover video (optional; ${COVER_VIDEO_HINT})`}>
          <VideoUpload value={form.cover_video_url} onChange={(url) => set("cover_video_url", url)} folder={form.slug.trim().toLowerCase() || "new-course"} onError={(text) => setStatus({ tone: "error", text })} onBusy={setVideoBusy} />
        </Labeled>

        <Labeled label="What You Will Learn (shown as a scrollable row on the course page)">
          <SkillsEditor skills={form.skills} onChange={(skills) => set("skills", skills)} />
        </Labeled>

        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.is_available} onChange={(e) => set("is_available", e.target.checked)} className="size-4" />
          Available
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.is_preview} onChange={(e) => set("is_preview", e.target.checked)} className="size-4" />
          Preview (admins only)
        </label>

        <Button type="submit" loading={saving} disabled={uploading || videoBusy}>
          {form.id ? "Save changes" : "Create course"}
        </Button>
      </form>

      <section>
        <h2 className="mb-3 font-display text-xl font-semibold">Courses ({courses.length})</h2>
        {courses.length === 0 ? (
          <p className="rounded-card border border-dashed border-line p-6 text-center text-sm text-ink-soft">No courses yet. Create the first one above.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {courses.map((c) => {
              const isEditing = inlineEditing === c.id;
              const inlineForm = inlineForms[c.id] || { title: c.title, title_en: c.title_en ?? "" };

              return (
                <li key={c.id} className={`flex flex-col gap-3 rounded-card bg-surface p-4 shadow-soft ${isEditing ? "border-2 border-teal-400" : ""}`}>
                  {isEditing ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        placeholder="Title (Persian)"
                        value={inlineForm.title}
                        onChange={(e) => setInlineForms((f) => ({ ...f, [c.id]: { ...inlineForm, title: e.target.value } }))}
                        dir="auto"
                        className="h-9 w-full rounded-field border border-line bg-cream px-3 text-sm outline-none focus:border-teal focus:ring-4 focus:ring-teal/15"
                      />
                      <input
                        type="text"
                        placeholder="Title (English)"
                        value={inlineForm.title_en}
                        onChange={(e) => setInlineForms((f) => ({ ...f, [c.id]: { ...inlineForm, title_en: e.target.value } }))}
                        dir="ltr"
                        className="h-9 w-full rounded-field border border-line bg-cream px-3 text-sm outline-none focus:border-teal focus:ring-4 focus:ring-teal/15"
                      />
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-ink-faint font-medium">{c.slug}</span>
                        <div className="flex gap-2">
                          <button
                            onClick={() => saveInlineTitle(c.id)}
                            disabled={saving}
                            className="rounded-field border border-line px-3 py-1.5 text-xs font-medium bg-teal-100 text-teal-900 hover:bg-teal-200 disabled:opacity-50"
                          >
                            {saving ? "Saving…" : "Save"}
                          </button>
                          <button
                            onClick={() => setInlineEditing(null)}
                            className="rounded-field border border-line px-3 py-1.5 text-xs font-medium hover:bg-cream"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold" dir="auto">
                            {c.title} <span className="font-normal text-ink-faint">({c.slug})</span>
                          </p>
                          {c.title_en && <p className="mt-0.5 text-sm text-ink-soft" dir="ltr">{c.title_en}</p>}
                          <p className="mt-1 text-xs text-ink-soft">
                            {c.category === "specialized" ? "Specialized · " : "Four skills · "}
                            {c.product_id ? "Gated by product" : "Open to everyone"}
                            {!c.is_available && (c.is_preview ? " · preview" : " · hidden")}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link href={`/admin/courses/${c.id}`} className="rounded-full border border-line px-3 py-1.5 text-xs font-medium hover:bg-cream">
                          Manage content →
                        </Link>
                        <button
                          onClick={() => {
                            setInlineEditing(c.id);
                            setInlineForms((f) => ({ ...f, [c.id]: { title: c.title, title_en: c.title_en ?? "" } }));
                          }}
                          className="rounded-full border border-line px-3 py-1.5 text-xs font-medium hover:bg-cream"
                        >
                          Edit title
                        </button>
                        <button onClick={() => setForm(toInput(c))} className="rounded-full border border-line px-3 py-1.5 text-xs font-medium hover:bg-cream">
                          Full edit
                        </button>
                        <button
                          onClick={async () => {
                            if (!confirm(`Delete "${c.title}" and all its units/lessons?`)) return;
                            const result = await deleteCourse(c.id);
                            if (!result.ok) setStatus({ tone: "error", text: errorText(result) });
                          }}
                          aria-label="Delete"
                          className="grid size-8 place-items-center rounded-full text-ink-faint hover:bg-danger-soft hover:text-danger"
                        >
                          <TrashIcon width={16} height={16} />
                        </button>
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

const textareaClass = "rounded-field border border-line bg-surface px-4 py-3 text-[15px] leading-7 outline-none focus:border-teal focus:ring-4 focus:ring-teal/15";
const selectClass = "h-13 rounded-field border border-line bg-surface px-4 text-[15px] outline-none focus:border-teal focus:ring-4 focus:ring-teal/15";

function Labeled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      {children}
    </div>
  );
}

function SkillsEditor({ skills, onChange }: { skills: CourseSkill[]; onChange: (skills: CourseSkill[]) => void }) {
  function update(i: number, patch: Partial<CourseSkill>) {
    onChange(skills.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));
  }
  function remove(i: number) {
    onChange(skills.filter((_, idx) => idx !== i));
  }
  function add() {
    onChange([...skills, { icon: "listening", title: "", title_en: "" }]);
  }
  function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= skills.length) return;
    const next = [...skills];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  }

  return (
    <div className="flex flex-col gap-3 text-sm">
      {skills.map((s, i) => {
        const Icon = SKILL_ICONS[s.icon];
        return (
          <div key={i} className="flex flex-col gap-2 rounded-field border border-line bg-surface p-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-ink-faint">
                <Icon width={14} height={14} /> Skill {i + 1}
              </span>
              <div className="flex gap-1 text-xs">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="disabled:opacity-30">
                  ↑
                </button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === skills.length - 1} className="disabled:opacity-30">
                  ↓
                </button>
                <button type="button" onClick={() => remove(i)} className="ms-2 font-medium text-danger">
                  Remove
                </button>
              </div>
            </div>
            <select value={s.icon} onChange={(e) => update(i, { icon: e.target.value as SkillIconKey })} className={selectClass}>
              {SKILL_ICON_KEYS.map((key) => (
                <option key={key} value={key}>
                  {key}
                </option>
              ))}
            </select>
            <div className="grid gap-2 sm:grid-cols-2">
              <input placeholder="Title (Persian)" value={s.title} onChange={(e) => update(i, { title: e.target.value })} dir="auto" className={inputClass} />
              <input placeholder="Title (English)" value={s.title_en ?? ""} onChange={(e) => update(i, { title_en: e.target.value })} dir="ltr" className={inputClass} />
            </div>
          </div>
        );
      })}
      <button type="button" onClick={add} className="self-start text-sm font-medium text-teal-deep">
        + Add skill
      </button>
    </div>
  );
}

const inputClass = "h-10 rounded-field border border-line bg-cream px-3 text-sm outline-none focus:border-teal focus:ring-4 focus:ring-teal/15";
