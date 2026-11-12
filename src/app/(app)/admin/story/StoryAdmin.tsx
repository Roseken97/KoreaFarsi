"use client";

import { Fragment, useRef, useState, type ChangeEvent } from "react";
import { CoverUpload, FileUpload, UploadProgress, fileInputClass, useProgressUpload } from "@/components/admin/MediaUpload";
import { TrashIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { readMediaSeconds } from "@/lib/media/duration";
import { formatLyrics, formatTime, mergeTranslation, parseLyrics } from "@/lib/music/lyrics";
import { createUploadTicket } from "@/lib/products/admin-actions";
import {
  createStoryUploadTicket,
  deleteStoryItem,
  getStoryAdminAudioUrl,
  saveStoryBook,
  saveStoryChapter,
  type StoryAdminResult,
  type StoryBookInput,
  type StoryChapterInput,
} from "@/lib/story/admin-actions";
import { STORY_CATEGORIES, type StoryBookRow, type StoryCategory, type StoryChapterRow, type StoryPage } from "@/lib/story/types";
import { createClient } from "@/lib/supabase/client";
import { Check, Labeled, LyricsSync, textareaClass } from "../music/MusicAdmin";
import { EpisodesAdmin } from "./EpisodesAdmin";

type Status = { tone: "error" | "success"; text: string } | null;
const selectClass = "h-13 rounded-field border border-line bg-surface px-4 text-[15px] outline-none focus:border-teal focus:ring-4 focus:ring-teal/15";
const err = (r: StoryAdminResult) => (r.ok ? "" : r.error === "title" ? "A title is required." : r.error === "forbidden" ? "Only admins can do this." : "Couldn't save. Try again.");

const EMPTY_BOOK: StoryBookInput = {
  id: null,
  title: "",
  title_fa: "",
  title_en: "",
  author: "",
  author_fa: "",
  narrator: "",
  category: "short",
  description: "",
  description_en: "",
  cover_url: null,
  is_featured: false,
  is_new: true,
  is_available: true,
  is_preview: false,
  sort_order: 0,
};
const bookInput = (b: StoryBookRow): StoryBookInput => ({
  id: b.id,
  title: b.title,
  title_fa: b.title_fa ?? "",
  title_en: b.title_en ?? "",
  author: b.author ?? "",
  author_fa: b.author_fa ?? "",
  narrator: b.narrator ?? "",
  category: b.category,
  description: b.description ?? "",
  description_en: b.description_en ?? "",
  cover_url: b.cover_url,
  is_featured: b.is_featured,
  is_new: b.is_new,
  is_available: b.is_available,
  is_preview: b.is_preview,
  sort_order: b.sort_order,
});

function BookForm({ initial, onDone }: { initial: StoryBookInput; onDone: (msg: string) => void }) {
  const [form, setForm] = useState(initial);
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof StoryBookInput>(k: K, v: StoryBookInput[K]) => setForm((f) => ({ ...f, [k]: v }));
  return (
    <form
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        setSaving(true);
        const r = await saveStoryBook(form);
        setSaving(false);
        if (!r.ok) return setStatus({ tone: "error", text: err(r) });
        onDone(form.id ? "Book updated." : "Book added.");
      }}
      className="flex flex-col gap-4 rounded-card bg-surface p-5 shadow-soft"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold">{form.id ? "Edit book" : "New book"}</h2>
        {form.id && (
          <button type="button" onClick={() => onDone("")} className="text-sm text-ink-soft hover:text-ink">
            Cancel edit
          </button>
        )}
      </div>
      {status && <Notice tone={status.tone}>{status.text}</Notice>}
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Title (Korean, e.g. 어린 왕자)" value={form.title} onChange={(e) => set("title", e.target.value)} required />
        <Field label="Title (Persian)" value={form.title_fa} onChange={(e) => set("title_fa", e.target.value)} />
        <Field label="Title (English)" value={form.title_en} onChange={(e) => set("title_en", e.target.value)} ltr />
        <Field label="Author (Korean / original)" value={form.author} onChange={(e) => set("author", e.target.value)} />
        <Field label="Author (Persian)" value={form.author_fa} onChange={(e) => set("author_fa", e.target.value)} />
        <Field label="Narrator" value={form.narrator} onChange={(e) => set("narrator", e.target.value)} />
        <Labeled label="Category">
          <select value={form.category} onChange={(e) => set("category", e.target.value as StoryCategory)} className={selectClass}>
            {STORY_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Labeled>
        <Field label="Order (smaller first)" type="number" value={String(form.sort_order)} onChange={(e) => set("sort_order", Number(e.target.value))} ltr />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Labeled label="Description (Persian)">
          <textarea rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} dir="auto" className={textareaClass} />
        </Labeled>
        <Labeled label="Description (English)">
          <textarea rows={3} value={form.description_en} onChange={(e) => set("description_en", e.target.value)} dir="ltr" className={textareaClass} />
        </Labeled>
      </div>
      <Labeled label="Cover (portrait, 3:4)">
        <CoverUpload image={form.cover_url} onImage={(u) => set("cover_url", u)} folder="story" onError={(text) => setStatus({ tone: "error", text })} onBusy={setBusy} />
      </Labeled>
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        <Check label="Featured" checked={form.is_featured} onChange={(v) => set("is_featured", v)} />
        <Check label="“New” badge" checked={form.is_new} onChange={(v) => set("is_new", v)} />
        <Check label="Available" checked={form.is_available} onChange={(v) => set("is_available", v)} />
        <Check label="Preview (admins only)" checked={form.is_preview} onChange={(v) => set("is_preview", v)} />
      </div>
      <Button type="submit" loading={saving} disabled={busy}>
        {form.id ? "Save book" : "Add book"}
      </Button>
    </form>
  );
}

/**
 * Times the pages against the narration: play it and press "Turn page" at the moment each new 16:9 frame should
 * appear. The first page always starts at 0:00.
 */
function PageSync({ src, pages, onChange }: { src: string | null; pages: StoryPage[]; onChange: (p: StoryPage[]) => void }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [next, setNext] = useState(1);
  if (!src) return null;
  return (
    <div className="flex flex-col gap-3 rounded-field border border-dashed border-line p-4">
      <p className="text-sm text-ink-soft">Play the narration and press “Turn page” exactly when page {next + 1} should appear.</p>
      <audio ref={audio} src={src} controls className="w-full" />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={next >= pages.length}
          onClick={() => {
            const t = audio.current?.currentTime ?? 0;
            onChange(pages.map((p, i) => (i === next ? { ...p, t: Math.round(t * 100) / 100 } : i === 0 ? { ...p, t: 0 } : p)));
            setNext((n) => n + 1);
          }}
          className="rounded-full bg-violet px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
        >
          Turn page → {Math.min(next + 1, pages.length)} / {pages.length}
        </button>
        <button type="button" onClick={() => setNext((n) => Math.max(1, n - 1))} className="rounded-full border border-line px-4 py-2 text-sm">
          Back one
        </button>
        <button
          type="button"
          onClick={() => {
            setNext(1);
            if (audio.current) audio.current.currentTime = 0;
          }}
          className="rounded-full border border-line px-4 py-2 text-sm"
        >
          Restart
        </button>
      </div>
    </div>
  );
}

const EMPTY_CHAPTER = (book: string, number: number): StoryChapterInput => ({ id: null, book_id: book, number, title: "", title_fa: "", audio_path: null, duration_seconds: null, transcript_text: "", pages: [], is_available: true });

function ChapterForm({ initial, onDone, bookTitle }: { initial: StoryChapterInput; onDone: (msg: string) => void; bookTitle: string }) {
  const [form, setForm] = useState(initial);
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [src, setSrc] = useState<string | null>(null);
  const [sync, setSync] = useState<"lines" | "pages" | null>(null);
  const set = <K extends keyof StoryChapterInput>(k: K, v: StoryChapterInput[K]) => setForm((f) => ({ ...f, [k]: v }));
  const onError = (text: string) => setStatus({ tone: "error", text });
  const lines = parseLyrics(form.transcript_text);
  const { upload, progress, fileName } = useProgressUpload(onError, setBusy);

  async function onLrc(e: ChangeEvent<HTMLInputElement>, kind: "ko" | "fa") {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const parsed = parseLyrics(await file.text());
    if (!parsed.length) return onError(`No lines found in ${file.name}.`);
    if (kind === "ko") set("transcript_text", formatLyrics(parsed));
    else {
      const base = parseLyrics(form.transcript_text);
      if (!base.length) return onError("Add the Korean text first, then the translation file.");
      set("transcript_text", formatLyrics(mergeTranslation(base, parsed)));
    }
  }

  /** Several 16:9 frames at once, added in file-name order. */
  async function onPages(e: ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files ?? [])].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    e.target.value = "";
    let added = [...form.pages];
    for (const file of files) {
      if (!file.type.startsWith("image/")) continue;
      const ticket = await upload(file, () => createUploadTicket("cover", "story-pages", file.name));
      if (!ticket) break;
      const url = createClient().storage.from("covers").getPublicUrl(ticket.path).data.publicUrl;
      // Pages are spread evenly over the narration (you can re-time them after): page n of N starts at n/N of its length.
      added = [...added, { t: 0, image: url }];
      const span = Number(form.duration_seconds) > 0 ? Number(form.duration_seconds) : 0;
      added = added.map((p, k) => ({ ...p, t: span ? Math.round(((k * span) / added.length) * 100) / 100 : p.t }));
      setForm((f) => ({ ...f, pages: added }));
    }
  }

  async function syncWithUploaded() {
    if (src || !form.audio_path) return setSync("pages");
    const url = await getStoryAdminAudioUrl(form.audio_path);
    if (!url) return onError("Couldn't load the uploaded narration.");
    setSrc(url);
    setSync("pages");
  }

  return (
    <form
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        setSaving(true);
        const r = await saveStoryChapter(form);
        setSaving(false);
        if (!r.ok) return onError(err(r));
        onDone(form.id ? "Chapter updated." : "Chapter added.");
      }}
      className="flex flex-col gap-4 rounded-card bg-surface p-5 shadow-soft"
    >
      <div className="flex items-center justify-between">
        <h3 className="font-display text-lg font-semibold" dir="auto">{form.id ? `Edit chapter ${form.number} of «${bookTitle}»` : `New chapter in «${bookTitle}»`}</h3>
        {form.id && (
          <button type="button" onClick={() => onDone("")} className="text-sm text-ink-soft hover:text-ink">
            Cancel edit
          </button>
        )}
      </div>
      {status && <Notice tone={status.tone}>{status.text}</Notice>}
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Chapter number" type="number" value={String(form.number)} onChange={(e) => set("number", Number(e.target.value))} ltr />
        <Field label="Title (Korean, e.g. 제 1 장)" value={form.title} onChange={(e) => set("title", e.target.value)} />
        <Field label="Title (Persian, e.g. فصل اول)" value={form.title_fa} onChange={(e) => set("title_fa", e.target.value)} />
      </div>
      <Labeled label="Narration (mp3 / m4a / wav)" hint={form.duration_seconds ? `Length ${formatTime(form.duration_seconds)}` : undefined}>
        {form.audio_path && (
          <span className="truncate text-xs text-ink-soft" dir="ltr">
            {form.audio_path}
          </span>
        )}
        <FileUpload
          accept="audio/*"
          getTicket={(file) => createStoryUploadTicket(file.name)}
          onFileChosen={(file) => {
            setSrc(URL.createObjectURL(file));
            void readMediaSeconds(file).then((s) => s && set("duration_seconds", s));
          }}
          onUploaded={(t) => set("audio_path", t.path)}
          onError={onError}
          onBusy={setBusy}
        />
      </Labeled>

      <div className="grid gap-4 sm:grid-cols-2">
        <Labeled label="Korean text file (.lrc)" hint="Korean lines; a Persian translation may follow | on each line.">
          <input type="file" accept=".lrc,.txt,text/plain" onChange={(e) => onLrc(e, "ko")} className={fileInputClass} />
        </Labeled>
        <Labeled label="Persian translation file (.lrc, optional)">
          <input type="file" accept=".lrc,.txt,text/plain" onChange={(e) => onLrc(e, "fa")} className={fileInputClass} />
        </Labeled>
      </div>
      <Labeled label={`Text (${lines.length} lines, ${lines.filter((l) => l.t !== null).length} timed)`} hint="[mm:ss.xx] Korean | Persian — each line fills with colour while it is read. Untimed text is spread evenly over the narration, but timing it gives exact colouring.">
        <textarea rows={6} value={form.transcript_text} onChange={(e) => set("transcript_text", e.target.value)} dir="ltr" className={`${textareaClass} font-mono text-[13px] leading-6`} />
      </Labeled>
      {sync === "lines" ? (
        <LyricsSync src={src} text={form.transcript_text} onChange={(t) => set("transcript_text", t)} />
      ) : (
        <button type="button" disabled={!src || lines.length === 0} onClick={() => setSync("lines")} className="self-start rounded-full border border-line px-4 py-2 text-sm font-medium disabled:opacity-40" title="Choose the narration file in this form first">
          Time the text with the narration
        </button>
      )}

      <Labeled label={`Pages (16:9 frames) — ${form.pages.length}`} hint="Add the pictures in order (several at once is fine), then time them below.">
        <input type="file" accept="image/*" multiple onChange={onPages} className={fileInputClass} />
        {progress !== null && <UploadProgress progress={progress} fileName={fileName} />}
      </Labeled>
      {form.duration_seconds && form.pages.some((p) => p.t > (form.duration_seconds ?? 0)) && (
        <Notice tone="error">Some pages start after the narration ends, so they will never appear. Move them before the end of the audio.</Notice>
      )}
      {form.pages.length > 0 && (
        <ul className="grid gap-2 sm:grid-cols-2">
          {form.pages.map((p, i) => (
            <li key={i} className="flex items-center gap-3 rounded-2xl border border-line p-2">
              <span className="w-6 text-center text-xs text-ink-faint">{i + 1}</span>
              {p.image ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={p.image} alt="" className="aspect-video w-24 rounded-lg object-cover" />
              ) : (
                <span className="aspect-video w-24 rounded-lg bg-cream-deep" />
              )}
              <input
                aria-label="start time"
                value={formatTime(p.t)}
                onChange={(e) => {
                  const parts = e.target.value.split(":").map(Number);
                  const t = parts.reduce((acc, n) => acc * 60 + (Number.isFinite(n) ? n : 0), 0);
                  set(
                    "pages",
                    form.pages.map((x, k) => (k === i ? { ...x, t } : x)),
                  );
                }}
                dir="ltr"
                className="h-10 w-20 rounded-lg border border-line px-2 text-center font-mono text-sm"
              />
              <span className="flex-1" />
              <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => set("pages", form.pages.map((x, k) => (k === i - 1 ? { ...form.pages[i], t: x.t } : k === i ? { ...form.pages[i - 1], t: x.t } : x)))} className="px-1 text-sm disabled:opacity-30">
                ↑
              </button>
              <button type="button" aria-label="Delete page" onClick={() => set("pages", form.pages.filter((_, k) => k !== i))} className="grid size-8 place-items-center rounded-full text-ink-faint hover:text-danger">
                <TrashIcon width={15} height={15} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {sync === "pages" ? (
        <PageSync src={src} pages={form.pages} onChange={(p) => set("pages", p)} />
      ) : (
        <button type="button" disabled={form.pages.length < 2 || (!src && !form.audio_path)} onClick={syncWithUploaded} className="self-start rounded-full border border-line px-4 py-2 text-sm font-medium disabled:opacity-40">
          Time the page turns with the narration
        </button>
      )}

      <Check label="Available" checked={form.is_available} onChange={(v) => set("is_available", v)} />
      <Button type="submit" loading={saving} disabled={busy}>
        {form.id ? "Save chapter" : "Add chapter"}
      </Button>
    </form>
  );
}

export function StoryAdmin({ books, chapters }: { books: StoryBookRow[]; chapters: StoryChapterRow[] }) {
  const [book, setBook] = useState(EMPTY_BOOK);
  const [open, setOpen] = useState<string | null>(books[0]?.id ?? null);
  const [chapter, setChapter] = useState<StoryChapterInput | null>(null);
  const [episodesOf, setEpisodesOf] = useState<StoryChapterRow | null>(null);
  const [round, setRound] = useState(0);
  const [status, setStatus] = useState<Status>(null);
  const done = (msg: string) => {
    setBook(EMPTY_BOOK);
    setChapter(null);
    setRound((r) => r + 1);
    setStatus(msg ? { tone: "success", text: msg } : null);
  };
  const ofBook = (id: string) => chapters.filter((c) => c.book_id === id).sort((a, b) => a.number - b.number);
  const current = books.find((b) => b.id === open);

  return (
    <div className="flex flex-col gap-8">
      {status && <Notice tone={status.tone}>{status.text}</Notice>}
      <BookForm key={`b-${book.id ?? "new"}-${round}`} initial={book} onDone={done} />

      <section>
        <h2 className="mb-1 font-display text-xl font-semibold">Books ({books.length})</h2>
        <p className="mb-3 text-xs text-ink-soft">Tap a book to see its chapters under it; open a chapter&apos;s Episodes to edit its episodes and pages.</p>
        <ul className="flex flex-col gap-3">
          {books.map((b) => (
            <Fragment key={b.id}>
            <li className={`flex items-center gap-3 rounded-card bg-surface p-3 shadow-soft ${open === b.id ? "ring-2 ring-violet" : ""}`}>
              {b.cover_url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={b.cover_url} alt="" className="h-14 w-10 rounded-md object-cover" />
              ) : (
                <span className="h-14 w-10 rounded-md bg-cream-deep" />
              )}
              <button type="button" onClick={() => setOpen(b.id)} className="min-w-0 flex-1 text-start">
                <p className="truncate font-semibold" lang="ko">
                  {b.title} {b.title_fa ? <span className="text-ink-soft">· {b.title_fa}</span> : null}
                </p>
                <p className="text-xs text-ink-soft">
                  {b.category} · {ofBook(b.id).length} chapters
                  {b.is_featured && " · featured"}
                  {!b.is_available && (b.is_preview ? " · preview" : " · hidden")}
                </p>
              </button>
              <button onClick={() => setBook(bookInput(b))} className="rounded-full border border-line px-3 py-1.5 text-xs font-medium hover:bg-cream">
                Edit
              </button>
              <button
                aria-label="Delete"
                onClick={async () => {
                  if (!confirm(`Delete "${b.title}" with all its chapters and narration files?`)) return;
                  const r = await deleteStoryItem("book", b.id);
                  if (!r.ok) setStatus({ tone: "error", text: err(r) });
                }}
                className="grid size-8 place-items-center rounded-full text-ink-faint hover:text-danger"
              >
                <TrashIcon width={16} height={16} />
              </button>
            </li>
              {open === b.id && current && (
                <li className="ms-4 flex flex-col gap-3 border-s-2 border-violet/30 ps-4">
                  <h3 className="text-[13px] font-semibold text-ink-soft">
                    <span lang="ko">{current.title}</span> › Chapters ({ofBook(current.id).length})
                  </h3>
          <ul className="flex flex-col gap-2">
            {ofBook(current.id).map((c) => (
              <Fragment key={c.id}>
              <li className={`flex items-center gap-3 rounded-2xl bg-surface p-3 shadow-soft ${episodesOf?.id === c.id ? "ring-2 ring-teal" : ""}`}>
                <span className="grid size-9 place-items-center rounded-full bg-cream-deep text-sm font-bold">{c.number}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold" dir="auto">
                    {[c.title, c.title_fa].filter(Boolean).join(" · ") || `Chapter ${c.number}`}
                  </p>
                  <p className="text-xs text-ink-soft">
                    {(Array.isArray(c.pages) ? c.pages : []).length} pages · {(Array.isArray(c.transcript) ? c.transcript : []).length} lines
                    {c.duration_seconds ? ` · ${formatTime(Number(c.duration_seconds))}` : ""}
                    {!c.audio_path && " · no narration"}
                    {!c.is_available && " · hidden"}
                  </p>
                </div>
                <button onClick={() => setEpisodesOf(episodesOf?.id === c.id ? null : c)} className="rounded-full bg-teal px-3 py-1.5 text-xs font-medium text-white hover:opacity-90">
                  Episodes
                </button>
                <button
                  onClick={() =>
                    setChapter({
                      id: c.id,
                      book_id: c.book_id,
                      number: c.number,
                      title: c.title ?? "",
                      title_fa: c.title_fa ?? "",
                      audio_path: c.audio_path,
                      duration_seconds: c.duration_seconds === null ? null : Number(c.duration_seconds),
                      transcript_text: formatLyrics(Array.isArray(c.transcript) ? c.transcript : []),
                      pages: Array.isArray(c.pages) ? c.pages : [],
                      is_available: c.is_available,
                    })
                  }
                  className="rounded-full border border-line px-3 py-1.5 text-xs font-medium hover:bg-cream"
                >
                  Edit
                </button>
                <button
                  aria-label="Delete"
                  onClick={async () => {
                    if (!confirm(`Delete chapter ${c.number} and its narration file?`)) return;
                    const r = await deleteStoryItem("chapter", c.id);
                    if (!r.ok) setStatus({ tone: "error", text: err(r) });
                  }}
                  className="grid size-8 place-items-center rounded-full text-ink-faint hover:text-danger"
                >
                  <TrashIcon width={16} height={16} />
                </button>
              </li>
              {episodesOf?.id === c.id && (
                <li className="ms-3 border-s-2 border-teal/40 ps-3">
                  <EpisodesAdmin key={c.id} chapterId={c.id} bookTitle={current.title} chapterLabel={[c.title, c.title_fa].filter(Boolean).join(" · ") || `Chapter ${c.number}`} onClose={() => setEpisodesOf(null)} />
                </li>
              )}
              </Fragment>
            ))}
            {ofBook(current.id).length === 0 && <li className="rounded-2xl border border-dashed border-line p-4 text-center text-sm text-ink-soft">No chapters yet — add the first one below.</li>}
          </ul>
          <ChapterForm bookTitle={current.title} key={`c-${chapter?.id ?? "new"}-${current.id}-${round}`} initial={chapter ?? EMPTY_CHAPTER(current.id, ofBook(current.id).length + 1)} onDone={done} />
                </li>
              )}
            </Fragment>
          ))}
          {books.length === 0 && <li className="rounded-card border border-dashed border-line p-6 text-center text-sm text-ink-soft">No books yet.</li>}
        </ul>
      </section>

    </div>
  );
}
