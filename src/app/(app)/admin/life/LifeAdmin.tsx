"use client";

import { useState, type ChangeEvent } from "react";
import { CoverUpload, FileUpload, fileInputClass } from "@/components/admin/MediaUpload";
import { TrashIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import {
  createLifeUploadTicket,
  deleteLifeItem,
  saveLifeArticle,
  type LifeArticleInput,
  deleteLifeVideo,
  saveLifeChannel,
  saveLifePlaylist,
  saveLifeVideo,
  type LifeAdminResult,
  type LifeChannelInput,
  type LifePlaylistInput,
  type LifeVideoInput,
} from "@/lib/life/admin-actions";
import { LIFE_CATEGORIES, type LifeArticleRow, type LifeCategory, type LifeChannelRow, type LifePlaylistRow, type LifeVideoRow } from "@/lib/life/types";
import { readMediaSeconds } from "@/lib/media/duration";
import { formatLyrics, formatTime, mergeTranslation, parseLyrics } from "@/lib/music/lyrics";
import { Check, Labeled, LyricsSync, textareaClass } from "../music/MusicAdmin";

type Status = { tone: "error" | "success"; text: string } | null;
const selectClass = "h-13 rounded-field border border-line bg-surface px-4 text-[15px] outline-none focus:border-teal focus:ring-4 focus:ring-teal/15";
const err = (r: LifeAdminResult) => (r.ok ? "" : r.error === "title" ? "A title is required." : r.error === "forbidden" ? "Only admins can do this." : "Couldn't save. Try again.");

const EMPTY_VIDEO: LifeVideoInput = {
  id: null,
  channel_id: "",
  category: "daily",
  title: "",
  title_en: "",
  description: "",
  description_en: "",
  tags_text: "",
  thumbnail_url: null,
  video_path: null,
  duration_seconds: null,
  transcript_text: "",
  chapters_text: "",
  links_text: "",
  is_new: true,
  is_featured: false,
  is_available: true,
  is_preview: false,
  sort_order: 0,
};
const videoInput = (v: LifeVideoRow): LifeVideoInput => ({
  id: v.id,
  channel_id: v.channel_id ?? "",
  category: v.category,
  title: v.title,
  title_en: v.title_en ?? "",
  description: v.description ?? "",
  description_en: v.description_en ?? "",
  tags_text: (v.tags ?? []).join(", "),
  thumbnail_url: v.thumbnail_url,
  video_path: v.video_path,
  duration_seconds: v.duration_seconds === null ? null : Number(v.duration_seconds),
  transcript_text: formatLyrics(Array.isArray(v.transcript) ? v.transcript : []),
  chapters_text: (Array.isArray(v.chapters) ? v.chapters : []).map((c) => `${formatTime(c.t)} ${c.title}`).join("\n"),
  links_text: (Array.isArray(v.links) ? v.links : []).map((l) => (l.title && l.title !== l.url ? `${l.title} | ${l.url}` : l.url)).join("\n"),
  is_new: v.is_new,
  is_featured: v.is_featured,
  is_available: v.is_available,
  is_preview: v.is_preview,
  sort_order: v.sort_order,
});

function VideoForm({ initial, channels, onDone }: { initial: LifeVideoInput; channels: LifeChannelRow[]; onDone: (msg: string) => void }) {
  const [form, setForm] = useState(initial);
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [src, setSrc] = useState<string | null>(null);
  const [sync, setSync] = useState(false);
  const set = <K extends keyof LifeVideoInput>(k: K, v: LifeVideoInput[K]) => setForm((f) => ({ ...f, [k]: v }));
  const onError = (text: string) => setStatus({ tone: "error", text });
  const lines = parseLyrics(form.transcript_text);

  async function onLrc(e: ChangeEvent<HTMLInputElement>, kind: "subs" | "fa") {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const parsed = parseLyrics(await file.text());
    if (!parsed.length) return onError(`No lines found in ${file.name}.`);
    if (kind === "subs") set("transcript_text", formatLyrics(parsed));
    else {
      const base = parseLyrics(form.transcript_text);
      if (!base.length) return onError("Add the Korean subtitles first, then the translation file.");
      set("transcript_text", formatLyrics(mergeTranslation(base, parsed)));
    }
  }

  return (
    <form
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        setSaving(true);
        const r = await saveLifeVideo(form);
        setSaving(false);
        if (!r.ok) return onError(err(r));
        onDone(form.id ? "Video updated." : "Video added.");
      }}
      className="flex flex-col gap-4 rounded-card bg-surface p-5 shadow-soft"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold">{form.id ? "Edit video" : "New video"}</h2>
        {form.id && (
          <button type="button" onClick={() => onDone("")} className="text-sm text-ink-soft hover:text-ink">
            Cancel edit
          </button>
        )}
      </div>
      {status && <Notice tone={status.tone}>{status.text}</Notice>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title (Persian)" value={form.title} onChange={(e) => set("title", e.target.value)} required />
        <Field label="Title (English)" value={form.title_en} onChange={(e) => set("title_en", e.target.value)} ltr />
        <Labeled label="Category">
          <select value={form.category} onChange={(e) => set("category", e.target.value as LifeCategory)} className={selectClass}>
            {LIFE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Labeled>
        <Labeled label="Channel">
          <select value={form.channel_id} onChange={(e) => set("channel_id", e.target.value)} className={selectClass}>
            <option value="">—</option>
            {channels.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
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
      <Field label="Hashtags (comma separated, e.g. SNU, StudyInKorea, Seoul)" value={form.tags_text} onChange={(e) => set("tags_text", e.target.value)} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Labeled label="Thumbnail (16:9 photo)">
          <CoverUpload image={form.thumbnail_url} onImage={(u) => set("thumbnail_url", u)} folder="life" onError={onError} onBusy={setBusy} />
        </Labeled>
        <Labeled label="Video file (mp4 / webm)" hint={form.duration_seconds ? `Length ${formatTime(form.duration_seconds)}` : undefined}>
          {form.video_path && (
            <span className="truncate text-xs text-ink-soft" dir="ltr">
              {form.video_path}
            </span>
          )}
          <FileUpload
            accept="video/mp4,video/webm,video/quicktime"
            getTicket={(file) => createLifeUploadTicket(file.name)}
            onFileChosen={(file) => {
              setSrc(URL.createObjectURL(file));
              void readMediaSeconds(file).then((s) => s && set("duration_seconds", s));
            }}
            onUploaded={(t) => set("video_path", t.path)}
            onError={onError}
            onBusy={setBusy}
          />
        </Labeled>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Labeled label="Subtitles file (.lrc)" hint="Korean lines; a Persian translation may follow | on each line.">
          <input type="file" accept=".lrc,.txt,text/plain" onChange={(e) => onLrc(e, "subs")} className={fileInputClass} />
        </Labeled>
        <Labeled label="Persian translation file (.lrc, optional)">
          <input type="file" accept=".lrc,.txt,text/plain" onChange={(e) => onLrc(e, "fa")} className={fileInputClass} />
        </Labeled>
      </div>
      <Labeled label={`Subtitles / transcript (${lines.length} lines, ${lines.filter((l) => l.t !== null).length} timed)`} hint="[mm:ss.xx] Korean | Persian — shown on the video (CC) and in the Transcript tab.">
        <textarea rows={6} value={form.transcript_text} onChange={(e) => set("transcript_text", e.target.value)} dir="ltr" className={`${textareaClass} font-mono text-[13px] leading-6`} />
      </Labeled>
      <Labeled label={`Chapters (${form.chapters_text.split("\n").filter((l) => /^\[?\d{1,2}:\d/.test(l.trim())).length})`} hint="One per line: 00:00 Introduction — 01:35 Admission …">
        <textarea rows={4} value={form.chapters_text} onChange={(e) => set("chapters_text", e.target.value)} dir="auto" className={`${textareaClass} font-mono text-[13px] leading-6`} />
      </Labeled>
      <Labeled label={`Sources & links (${form.links_text.split("\n").filter((l) => /https?:\/\//.test(l)).length})`} hint="One per line: Title | https://… (or just the URL).">
        <textarea rows={3} value={form.links_text} onChange={(e) => set("links_text", e.target.value)} dir="auto" className={`${textareaClass} font-mono text-[13px] leading-6`} />
      </Labeled>
      {sync ? (
        <LyricsSync src={src} text={form.transcript_text} onChange={(t) => set("transcript_text", t)} />
      ) : (
        <button type="button" disabled={!src || lines.length === 0} onClick={() => setSync(true)} className="self-start rounded-full border border-line px-4 py-2 text-sm font-medium disabled:opacity-40" title="Choose the video file in this form first">
          Time the subtitles with the video
        </button>
      )}
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        <Check label="“New Video” badge" checked={form.is_new} onChange={(v) => set("is_new", v)} />
        <Check label="Featured (top banner)" checked={form.is_featured} onChange={(v) => set("is_featured", v)} />
        <Check label="Available" checked={form.is_available} onChange={(v) => set("is_available", v)} />
        <Check label="Preview (admins only)" checked={form.is_preview} onChange={(v) => set("is_preview", v)} />
      </div>
      <Button type="submit" loading={saving} disabled={busy}>
        {form.id ? "Save video" : "Add video"}
      </Button>
    </form>
  );
}

/** Small editor for channels: name fields + one picture, list with edit/delete. */
function NamedItems<T extends { id: string; sort_order: number }>({
  title,
  items,
  kind,
  label,
  picture,
  toInput,
  save,
  empty,
}: {
  title: string;
  items: T[];
  kind: "channel";
  label: (t: T) => string;
  picture: (t: T) => string | null;
  toInput: (t: T | null) => { id: string | null; name: string; name_en: string; image: string | null; extra: boolean; sort_order: number };
  save: (v: { id: string | null; name: string; name_en: string; image: string | null; extra: boolean; sort_order: number }) => Promise<LifeAdminResult>;
  empty: string;
}) {
  const [form, setForm] = useState(toInput(null));
  const [round, setRound] = useState(0);
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);
  return (
    <section className="flex flex-col gap-3 rounded-card bg-surface p-5 shadow-soft">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      {status && <Notice tone={status.tone}>{status.text}</Notice>}
      <form
        key={round}
        noValidate
        className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]"
        onSubmit={async (e) => {
          e.preventDefault();
          const r = await save(form);
          if (!r.ok) return setStatus({ tone: "error", text: err(r) });
          setStatus({ tone: "success", text: "Saved." });
          setForm(toInput(null));
          setRound((x) => x + 1);
        }}
      >
        <Field label="Name (Persian)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <Field label="Name (English)" value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} ltr />
        <Field label="Order" type="number" value={String(form.sort_order)} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} ltr />
        <div className="sm:col-span-2">
          <CoverUpload image={form.image} onImage={(u) => setForm({ ...form, image: u })} folder={`life-${kind}s`} onError={(text) => setStatus({ tone: "error", text })} onBusy={setBusy} />
        </div>
        {kind === "channel" && <Check label="Verified badge" checked={form.extra} onChange={(v) => setForm({ ...form, extra: v })} />}
        <div className="sm:col-span-3">
          <Button type="submit" disabled={busy}>
            {form.id ? "Save" : "Add"}
          </Button>
        </div>
      </form>
      <ul className="flex flex-col gap-2">
        {items.map((it) => (
          <li key={it.id} className="flex items-center gap-3 rounded-2xl border border-line p-2">
            {picture(it) ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={picture(it)!} alt="" className="size-10 rounded-xl object-cover" />
            ) : (
              <span className="size-10 rounded-xl bg-cream-deep" />
            )}
            <span className="min-w-0 flex-1 truncate font-medium" dir="auto">
              {label(it)}
            </span>
            <button type="button" onClick={() => setForm(toInput(it))} className="rounded-full border border-line px-3 py-1 text-xs">
              Edit
            </button>
            <button
              type="button"
              aria-label="Delete"
              onClick={async () => {
                if (!confirm(`Delete "${label(it)}"?`)) return;
                const r = await deleteLifeItem(kind, it.id);
                if (!r.ok) setStatus({ tone: "error", text: err(r) });
              }}
              className="grid size-8 place-items-center rounded-full text-ink-faint hover:text-danger"
            >
              <TrashIcon width={16} height={16} />
            </button>
          </li>
        ))}
        {items.length === 0 && <li className="text-sm text-ink-faint">{empty}</li>}
      </ul>
    </section>
  );
}

function PlaylistForm({ initial, videos, onDone }: { initial: LifePlaylistInput; videos: LifeVideoRow[]; onDone: (msg: string) => void }) {
  const [form, setForm] = useState(initial);
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        const r = await saveLifePlaylist(form);
        if (!r.ok) return setStatus({ tone: "error", text: err(r) });
        onDone("Playlist saved.");
      }}
      className="flex flex-col gap-4 rounded-card bg-surface p-5 shadow-soft"
    >
      <h2 className="font-display text-lg font-semibold">{form.id ? "Edit playlist" : "New playlist"}</h2>
      {status && <Notice tone={status.tone}>{status.text}</Notice>}
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Title (Persian)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <Field label="Title (English)" value={form.title_en} onChange={(e) => setForm({ ...form, title_en: e.target.value })} ltr />
        <Field label="Order" type="number" value={String(form.sort_order)} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} ltr />
        <Field label="Subtitle (Persian)" value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} />
        <Field label="Subtitle (English)" value={form.subtitle_en} onChange={(e) => setForm({ ...form, subtitle_en: e.target.value })} ltr />
      </div>
      <Labeled label="Cover (optional — the first video's thumbnail otherwise)">
        <CoverUpload image={form.cover_url} onImage={(u) => setForm({ ...form, cover_url: u })} folder="life-playlists" onError={(text) => setStatus({ tone: "error", text })} onBusy={setBusy} />
      </Labeled>
      <Labeled label="Videos (tick in the order you want them)">
        <ul className="max-h-64 overflow-y-auto rounded-field border border-line p-2 text-sm">
          {videos.map((v) => {
            const at = form.video_ids.indexOf(v.id);
            return (
              <li key={v.id}>
                <label className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-cream">
                  <input type="checkbox" checked={at >= 0} onChange={() => setForm({ ...form, video_ids: at >= 0 ? form.video_ids.filter((x) => x !== v.id) : [...form.video_ids, v.id] })} className="size-4" />
                  {at >= 0 && <span className="w-5 text-xs text-ink-faint">{at + 1}</span>}
                  <span className="truncate" dir="auto">
                    {v.title}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </Labeled>
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        <Check label="Available" checked={form.is_available} onChange={(v) => setForm({ ...form, is_available: v })} />
        <Check label="“Life in Korea Guide” (the banner opens this playlist)" checked={form.is_guide} onChange={(v) => setForm({ ...form, is_guide: v })} />
      </div>
      <Button type="submit" disabled={busy}>
        {form.id ? "Save playlist" : "Create playlist"}
      </Button>
    </form>
  );
}

const EMPTY_LIST: LifePlaylistInput = { id: null, title: "", title_en: "", subtitle: "", subtitle_en: "", cover_url: null, video_ids: [], is_guide: false, is_available: true, sort_order: 0 };

const EMPTY_ARTICLE: LifeArticleInput = { id: null, category: "daily", title: "", title_en: "", summary: "", summary_en: "", body: "", body_en: "", cover_url: null, minutes: "", is_featured: false, is_available: true, is_preview: false, sort_order: 0 };
const articleInput = (a: LifeArticleRow): LifeArticleInput => ({
  id: a.id,
  category: a.category,
  title: a.title,
  title_en: a.title_en ?? "",
  summary: a.summary ?? "",
  summary_en: a.summary_en ?? "",
  body: a.body ?? "",
  body_en: a.body_en ?? "",
  cover_url: a.cover_url,
  minutes: a.minutes ? String(a.minutes) : "",
  is_featured: a.is_featured,
  is_available: a.is_available,
  is_preview: a.is_preview,
  sort_order: a.sort_order,
});

/** "Articles & info": written guides with cover, summary, body (blank line = new paragraph, "## " = heading). */
function ArticleForm({ initial, onDone }: { initial: LifeArticleInput; onDone: (msg: string) => void }) {
  const [form, setForm] = useState(initial);
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof LifeArticleInput>(k: K, v: LifeArticleInput[K]) => setForm((f) => ({ ...f, [k]: v }));
  return (
    <form
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        setSaving(true);
        const r = await saveLifeArticle(form);
        setSaving(false);
        if (!r.ok) return setStatus({ tone: "error", text: err(r) });
        onDone(form.id ? "Article updated." : "Article added.");
      }}
      className="flex flex-col gap-4 rounded-card bg-surface p-5 shadow-soft"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold">{form.id ? "Edit article" : "New article"}</h2>
        {form.id && (
          <button type="button" onClick={() => onDone("")} className="text-sm text-ink-soft hover:text-ink">
            Cancel edit
          </button>
        )}
      </div>
      {status && <Notice tone={status.tone}>{status.text}</Notice>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title (Persian)" value={form.title} onChange={(e) => set("title", e.target.value)} required />
        <Field label="Title (English)" value={form.title_en} onChange={(e) => set("title_en", e.target.value)} ltr />
        <Labeled label="Category">
          <select value={form.category} onChange={(e) => set("category", e.target.value as LifeCategory)} className={selectClass}>
            {LIFE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Labeled>
        <Field label="Reading time in minutes (empty = automatic)" type="number" value={form.minutes} onChange={(e) => set("minutes", e.target.value)} ltr />
        <Field label="Summary (Persian, one line)" value={form.summary} onChange={(e) => set("summary", e.target.value)} />
        <Field label="Summary (English)" value={form.summary_en} onChange={(e) => set("summary_en", e.target.value)} ltr />
      </div>
      <Labeled label="Cover photo">
        <CoverUpload image={form.cover_url} onImage={(u) => set("cover_url", u)} folder="life-articles" onError={(text) => setStatus({ tone: "error", text })} onBusy={setBusy} />
      </Labeled>
      <div className="grid gap-4 sm:grid-cols-2">
        <Labeled label="Body (Persian)" hint="Blank line = new paragraph. Start a line with ## for a heading.">
          <textarea rows={10} value={form.body} onChange={(e) => set("body", e.target.value)} dir="auto" className={textareaClass} />
        </Labeled>
        <Labeled label="Body (English)">
          <textarea rows={10} value={form.body_en} onChange={(e) => set("body_en", e.target.value)} dir="ltr" className={textareaClass} />
        </Labeled>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        <Check label="Featured" checked={form.is_featured} onChange={(v) => set("is_featured", v)} />
        <Check label="Available" checked={form.is_available} onChange={(v) => set("is_available", v)} />
        <Check label="Preview (admins only)" checked={form.is_preview} onChange={(v) => set("is_preview", v)} />
      </div>
      <Button type="submit" loading={saving} disabled={busy}>
        {form.id ? "Save article" : "Add article"}
      </Button>
    </form>
  );
}

export function LifeAdmin({ channels, videos, playlists, articles }: { channels: LifeChannelRow[]; videos: LifeVideoRow[]; playlists: LifePlaylistRow[]; articles: LifeArticleRow[] }) {
  const [video, setVideo] = useState(EMPTY_VIDEO);
  const [list, setList] = useState(EMPTY_LIST);
  const [article, setArticle] = useState(EMPTY_ARTICLE);
  const [round, setRound] = useState(0);
  const [status, setStatus] = useState<Status>(null);
  const done = (msg: string) => {
    setVideo(EMPTY_VIDEO);
    setList(EMPTY_LIST);
    setArticle(EMPTY_ARTICLE);
    setRound((r) => r + 1);
    setStatus(msg ? { tone: "success", text: msg } : null);
  };
  const chName = new Map(channels.map((c) => [c.id, c.name]));

  return (
    <div className="flex flex-col gap-8">
      {status && <Notice tone={status.tone}>{status.text}</Notice>}
      <VideoForm key={`v-${video.id ?? "new"}-${round}`} initial={video} channels={channels} onDone={done} />

      <section>
        <h2 className="mb-3 font-display text-xl font-semibold">Videos ({videos.length})</h2>
        <ul className="flex flex-col gap-3">
          {videos.map((v) => (
            <li key={v.id} className="flex items-center gap-3 rounded-card bg-surface p-3 shadow-soft">
              {v.thumbnail_url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={v.thumbnail_url} alt="" className="h-12 w-20 rounded-xl object-cover" />
              ) : (
                <span className="h-12 w-20 rounded-xl bg-cream-deep" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold" dir="auto">
                  {v.title}
                </p>
                <p className="text-xs text-ink-soft">
                  {v.category} · {chName.get(v.channel_id ?? "") ?? "no channel"} · {v.views} views
                  {v.duration_seconds ? ` · ${formatTime(Number(v.duration_seconds))}` : ""}
                  {!v.video_path && " · no video file"}
                  {v.is_featured && " · featured"}
                  {!v.is_available && (v.is_preview ? " · preview" : " · hidden")}
                </p>
              </div>
              <button onClick={() => setVideo(videoInput(v))} className="rounded-full border border-line px-3 py-1.5 text-xs font-medium hover:bg-cream">
                Edit
              </button>
              <button
                aria-label="Delete"
                onClick={async () => {
                  if (!confirm(`Delete "${v.title}" and its video file?`)) return;
                  const r = await deleteLifeVideo(v.id);
                  if (!r.ok) setStatus({ tone: "error", text: err(r) });
                }}
                className="grid size-8 place-items-center rounded-full text-ink-faint hover:text-danger"
              >
                <TrashIcon width={16} height={16} />
              </button>
            </li>
          ))}
          {videos.length === 0 && <li className="rounded-card border border-dashed border-line p-6 text-center text-sm text-ink-soft">No videos yet.</li>}
        </ul>
      </section>

      <NamedItems<LifeChannelRow>
        title={`Channels (${channels.length})`}
        kind="channel"
        items={channels}
        label={(c) => c.name}
        picture={(c) => c.avatar_url}
        empty="No channels yet (e.g. “Korean Life”)."
        toInput={(c) => ({ id: c?.id ?? null, name: c?.name ?? "", name_en: c?.name_en ?? "", image: c?.avatar_url ?? null, extra: c?.is_verified ?? false, sort_order: c?.sort_order ?? 0 })}
        save={(v) => saveLifeChannel({ id: v.id, name: v.name, name_en: v.name_en, avatar_url: v.image, is_verified: v.extra, sort_order: v.sort_order } satisfies LifeChannelInput)}
      />

      <ArticleForm key={`a-${article.id ?? "new"}-${round}`} initial={article} onDone={done} />
      <section>
        <h2 className="mb-3 font-display text-xl font-semibold">Articles ({articles.length})</h2>
        <ul className="flex flex-col gap-3">
          {articles.map((a) => (
            <li key={a.id} className="flex items-center gap-3 rounded-card bg-surface p-3 shadow-soft">
              {a.cover_url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={a.cover_url} alt="" className="h-12 w-20 rounded-xl object-cover" />
              ) : (
                <span className="h-12 w-20 rounded-xl bg-cream-deep" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold" dir="auto">
                  {a.title}
                </p>
                <p className="text-xs text-ink-soft">
                  {a.category} · {a.views} views{a.minutes ? ` · ${a.minutes} min` : ""}
                  {a.is_featured && " · featured"}
                  {!a.is_available && (a.is_preview ? " · preview" : " · hidden")}
                </p>
              </div>
              <button onClick={() => setArticle(articleInput(a))} className="rounded-full border border-line px-3 py-1.5 text-xs font-medium hover:bg-cream">
                Edit
              </button>
              <button
                aria-label="Delete"
                onClick={async () => {
                  if (!confirm(`Delete article "${a.title}"?`)) return;
                  const r = await deleteLifeItem("article", a.id);
                  if (!r.ok) setStatus({ tone: "error", text: err(r) });
                }}
                className="grid size-8 place-items-center rounded-full text-ink-faint hover:text-danger"
              >
                <TrashIcon width={16} height={16} />
              </button>
            </li>
          ))}
          {articles.length === 0 && <li className="rounded-card border border-dashed border-line p-6 text-center text-sm text-ink-soft">No articles yet.</li>}
        </ul>
      </section>

      <PlaylistForm key={`p-${list.id ?? "new"}-${round}`} initial={list} videos={videos} onDone={done} />
      <section>
        <h2 className="mb-3 font-display text-xl font-semibold">Playlists ({playlists.length})</h2>
        <ul className="flex flex-col gap-3">
          {playlists.map((p) => (
            <li key={p.id} className="flex items-center gap-3 rounded-card bg-surface p-3 shadow-soft">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold" dir="auto">
                  {p.title}
                </p>
                <p className="text-xs text-ink-soft">
                  {p.video_ids.length} videos{p.is_guide ? " · Life Guide" : ""}
                  {!p.is_available && " · hidden"}
                </p>
              </div>
              <button onClick={() => setList({ id: p.id, title: p.title, title_en: p.title_en ?? "", subtitle: p.subtitle ?? "", subtitle_en: p.subtitle_en ?? "", cover_url: p.cover_url, video_ids: p.video_ids, is_guide: p.is_guide, is_available: p.is_available, sort_order: p.sort_order })} className="rounded-full border border-line px-3 py-1.5 text-xs font-medium hover:bg-cream">
                Edit
              </button>
              <button
                aria-label="Delete"
                onClick={async () => {
                  if (!confirm(`Delete playlist "${p.title}"?`)) return;
                  const r = await deleteLifeItem("playlist", p.id);
                  if (!r.ok) setStatus({ tone: "error", text: err(r) });
                }}
                className="grid size-8 place-items-center rounded-full text-ink-faint hover:text-danger"
              >
                <TrashIcon width={16} height={16} />
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-ink-soft">Category photos (Daily life, Work, Study, Health, Costs, Etiquette, Facts, Technology, Transport) are set in Admin → Card photos → HaruKorea Life.</p>
      </section>
    </div>
  );
}
