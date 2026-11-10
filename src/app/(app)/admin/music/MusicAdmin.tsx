"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { TrashIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { readMediaSeconds } from "@/lib/media/duration";
import {
  createAudioUploadTicket,
  deletePlaylist,
  deleteTrack,
  getAdminAudioUrl,
  savePlaylist,
  saveTrack,
  type MusicAdminResult,
  type PlaylistInput,
  type TrackInput,
} from "@/lib/music/admin-actions";
import { formatLyrics, formatTime, parseLyrics } from "@/lib/music/lyrics";
import type { MusicPlaylist, MusicTrack } from "@/lib/music/types";
import { createUploadTicket } from "@/lib/products/admin-actions";
import { createClient } from "@/lib/supabase/client";

type Status = { tone: "error" | "success"; text: string } | null;

const EMPTY_TRACK: TrackInput = {
  id: null,
  title: "",
  title_fa: "",
  artist: "",
  genre: "",
  mood: "",
  cover_url: null,
  audio_path: null,
  duration_seconds: null,
  lyrics_text: "",
  is_trending: false,
  is_available: true,
  is_preview: false,
  sort_order: 0,
};

const EMPTY_PLAYLIST: PlaylistInput = { id: null, title: "", title_en: "", cover_url: null, track_ids: [], is_available: true, sort_order: 0 };

function trackInput(t: MusicTrack): TrackInput {
  return {
    id: t.id,
    title: t.title,
    title_fa: t.title_fa ?? "",
    artist: t.artist,
    genre: t.genre ?? "",
    mood: t.mood ?? "",
    cover_url: t.cover_url,
    audio_path: t.audio_path,
    duration_seconds: t.duration_seconds,
    lyrics_text: formatLyrics(Array.isArray(t.lyrics) ? t.lyrics : []),
    is_trending: t.is_trending,
    is_available: t.is_available,
    is_preview: t.is_preview,
    sort_order: t.sort_order,
  };
}

function errorText(r: MusicAdminResult) {
  if (r.ok) return "";
  return {
    forbidden: "Only admins can do this.",
    title: "A title is required.",
    migration: "The music tables don't exist yet: run supabase/migrations/0043_music.sql in the Supabase SQL editor.",
    generic: "Couldn't save. Try again.",
  }[r.error];
}

async function uploadCover(file: File, folder: string): Promise<string | null> {
  const ticket = await createUploadTicket("cover", folder, file.name);
  if (!ticket.ok) return null;
  const supabase = createClient();
  const { error } = await supabase.storage.from(ticket.bucket).uploadToSignedUrl(ticket.path, ticket.token, file);
  if (error) return null;
  return supabase.storage.from("covers").getPublicUrl(ticket.path).data.publicUrl;
}

const textareaClass = "rounded-field border border-line bg-surface px-4 py-3 text-[15px] leading-7 outline-none focus:border-teal focus:ring-4 focus:ring-teal/15";
const fileClass = "block w-full text-sm file:me-3 file:rounded-full file:border-0 file:bg-cream-deep file:px-4 file:py-2 file:text-ink disabled:opacity-50";

function Labeled({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      {hint && <span className="-mt-1 text-xs text-ink-faint">{hint}</span>}
      {children}
    </div>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-4" />
      {label}
    </label>
  );
}

/** Tap-to-sync: play the song and press "Mark" as each line starts; the line gets that timestamp. */
function LyricsSync({ src, text, onChange }: { src: string | null; text: string; onChange: (text: string) => void }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [at, setAt] = useState(0);
  const lines = parseLyrics(text);

  function mark() {
    const audio = audioRef.current;
    if (!audio || at >= lines.length) return;
    const next = lines.map((l, i) => (i === at ? { ...l, t: Math.round(audio.currentTime * 100) / 100 } : l));
    onChange(formatLyrics(next));
    setAt(at + 1);
  }

  if (!src) return <p className="text-xs text-ink-faint">Upload the audio first to time the lyrics.</p>;
  return (
    <div className="flex flex-col gap-3 rounded-card border border-line bg-cream p-4">
      <audio ref={audioRef} src={src} controls className="w-full" />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={mark} disabled={at >= lines.length} className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40">
          Mark line {Math.min(at + 1, lines.length)} of {lines.length}
        </button>
        <button type="button" onClick={() => setAt(Math.max(0, at - 1))} className="rounded-full border border-line px-4 py-2 text-sm">
          Back one line
        </button>
        <button
          type="button"
          onClick={() => {
            setAt(0);
            if (audioRef.current) audioRef.current.currentTime = 0;
          }}
          className="rounded-full border border-line px-4 py-2 text-sm"
        >
          Start over
        </button>
      </div>
      <ol className="max-h-56 overflow-y-auto text-sm">
        {lines.map((l, i) => (
          <li key={i} className={`flex gap-3 rounded-lg px-2 py-1 ${i === at ? "bg-white font-semibold" : "text-ink-soft"}`}>
            <span className="w-12 shrink-0 tabular-nums" dir="ltr">
              {l.t === null ? "--:--" : formatTime(l.t)}
            </span>
            <span lang="ko">{l.ko}</span>
          </li>
        ))}
      </ol>
      <p className="text-xs text-ink-faint">Play the song and press Mark (or the space bar while the button is focused) the moment each line starts. Save the song when you are done.</p>
    </div>
  );
}

function TrackForm({ initial, onDone }: { initial: TrackInput; onDone: () => void }) {
  const [form, setForm] = useState(initial);
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [audioSrc, setAudioSrc] = useState<string | null>(null);
  const [syncOpen, setSyncOpen] = useState(false);
  const set = <K extends keyof TrackInput>(k: K, v: TrackInput[K]) => setForm((f) => ({ ...f, [k]: v }));

  async function openSync() {
    if (!audioSrc && form.audio_path) setAudioSrc(await getAdminAudioUrl(form.audio_path));
    setSyncOpen(true);
  }

  async function onAudio(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy("Uploading audio…");
    const [seconds, ticket] = await Promise.all([readMediaSeconds(file), createAudioUploadTicket(file.name)]);
    if (!ticket.ok) {
      setBusy(null);
      return setStatus({ tone: "error", text: "Couldn't start the upload." });
    }
    const { error } = await createClient().storage.from("courses").uploadToSignedUrl(ticket.path, ticket.token, file);
    setBusy(null);
    if (error) return setStatus({ tone: "error", text: `Upload failed: ${error.message}` });
    setForm((f) => ({ ...f, audio_path: ticket.path, duration_seconds: seconds ?? f.duration_seconds }));
    setAudioSrc(URL.createObjectURL(file));
  }

  async function onCover(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy("Uploading cover…");
    const url = await uploadCover(file, "music");
    setBusy(null);
    if (!url) return setStatus({ tone: "error", text: "Cover upload failed." });
    set("cover_url", url);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    const result = await saveTrack(form);
    setSaving(false);
    if (!result.ok) return setStatus({ tone: "error", text: errorText(result) });
    setStatus({ tone: "success", text: form.id ? "Song updated." : "Song added." });
    onDone();
  }

  const timed = parseLyrics(form.lyrics_text);
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4 rounded-card bg-surface p-5 shadow-soft">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold">{form.id ? "Edit song" : "New song"}</h2>
        {form.id && (
          <button type="button" onClick={onDone} className="text-sm text-ink-soft hover:text-ink">
            Cancel edit
          </button>
        )}
      </div>
      {status && <Notice tone={status.tone}>{status.text}</Notice>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title (as released, e.g. Korean)" value={form.title} onChange={(e) => set("title", e.target.value)} required />
        <Field label="Title (Persian, optional)" value={form.title_fa} onChange={(e) => set("title_fa", e.target.value)} />
        <Field label="Artist" value={form.artist} onChange={(e) => set("artist", e.target.value)} />
        <Field label="Order (smaller first)" type="number" value={String(form.sort_order)} onChange={(e) => set("sort_order", Number(e.target.value))} ltr />
        <Field label="Genre (e.g. K-pop, Ballad, OST)" value={form.genre} onChange={(e) => set("genre", e.target.value)} />
        <Field label="Mood (e.g. Calm, Happy, Sad)" value={form.mood} onChange={(e) => set("mood", e.target.value)} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Labeled label="Audio file (mp3 / m4a)" hint={form.duration_seconds ? `Length ${formatTime(form.duration_seconds)}` : undefined}>
          {form.audio_path && (
            <span className="truncate text-xs text-ink-soft" dir="ltr">
              {form.audio_path}
            </span>
          )}
          <input type="file" accept="audio/*" onChange={onAudio} disabled={!!busy} className={fileClass} />
        </Labeled>
        <Labeled label="Cover image (square)">
          {form.cover_url && (
            <span className="flex items-center gap-2 text-xs">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={form.cover_url} alt="" className="size-10 rounded-lg object-cover" />
              <button type="button" onClick={() => set("cover_url", null)} className="font-medium text-danger">
                Remove
              </button>
            </span>
          )}
          <input type="file" accept="image/*" onChange={onCover} disabled={!!busy} className={fileClass} />
        </Labeled>
      </div>
      {busy && <span className="text-xs text-ink-faint">{busy}</span>}

      <Labeled
        label={`Lyrics (${timed.length} lines, ${timed.filter((l) => l.t !== null).length} timed)`}
        hint="One line each: [mm:ss.xx] Korean line | Persian translation — the time and the translation are optional. Use the timing tool to fill in times."
      >
        <textarea rows={10} value={form.lyrics_text} onChange={(e) => set("lyrics_text", e.target.value)} dir="ltr" className={`${textareaClass} font-mono text-[13px] leading-6`} placeholder={"[00:12.50] 너를 처음 만난 날 | روزی که اولین بار دیدمت\n[00:16.20] 하늘이 참 맑았어 | آسمان خیلی صاف بود"} />
      </Labeled>
      {syncOpen ? (
        <LyricsSync src={audioSrc} text={form.lyrics_text} onChange={(t) => set("lyrics_text", t)} />
      ) : (
        <button type="button" onClick={openSync} disabled={!form.audio_path || timed.length === 0} className="self-start rounded-full border border-line px-4 py-2 text-sm font-medium disabled:opacity-40">
          Time the lyrics with the song
        </button>
      )}

      <div className="flex flex-wrap gap-x-6 gap-y-2">
        <Check label="Trending (shown in Trending Now)" checked={form.is_trending} onChange={(v) => set("is_trending", v)} />
        <Check label="Available" checked={form.is_available} onChange={(v) => set("is_available", v)} />
        <Check label="Preview (admins only)" checked={form.is_preview} onChange={(v) => set("is_preview", v)} />
      </div>

      <Button type="submit" loading={saving} disabled={!!busy}>
        {form.id ? "Save song" : "Add song"}
      </Button>
    </form>
  );
}

function PlaylistForm({ initial, tracks, onDone }: { initial: PlaylistInput; tracks: MusicTrack[]; onDone: () => void }) {
  const [form, setForm] = useState(initial);
  const [status, setStatus] = useState<Status>(null);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof PlaylistInput>(k: K, v: PlaylistInput[K]) => setForm((f) => ({ ...f, [k]: v }));

  function toggle(id: string) {
    set("track_ids", form.track_ids.includes(id) ? form.track_ids.filter((x) => x !== id) : [...form.track_ids, id]);
  }
  function move(id: string, dir: -1 | 1) {
    const ids = [...form.track_ids];
    const i = ids.indexOf(id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    set("track_ids", ids);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    const result = await savePlaylist(form);
    setSaving(false);
    if (!result.ok) return setStatus({ tone: "error", text: errorText(result) });
    setStatus({ tone: "success", text: "Playlist saved." });
    onDone();
  }

  const byId = new Map(tracks.map((t) => [t.id, t]));
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4 rounded-card bg-surface p-5 shadow-soft">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold">{form.id ? "Edit playlist" : "New playlist"}</h2>
        {form.id && (
          <button type="button" onClick={onDone} className="text-sm text-ink-soft hover:text-ink">
            Cancel edit
          </button>
        )}
      </div>
      {status && <Notice tone={status.tone}>{status.text}</Notice>}
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Title (Persian)" value={form.title} onChange={(e) => set("title", e.target.value)} required />
        <Field label="Title (English)" value={form.title_en} onChange={(e) => set("title_en", e.target.value)} ltr />
        <Field label="Order" type="number" value={String(form.sort_order)} onChange={(e) => set("sort_order", Number(e.target.value))} ltr />
      </div>
      <Labeled label="Cover image">
        {form.cover_url && (
          <span className="flex items-center gap-2 text-xs">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={form.cover_url} alt="" className="size-10 rounded-lg object-cover" />
            <button type="button" onClick={() => set("cover_url", null)} className="font-medium text-danger">
              Remove
            </button>
          </span>
        )}
        <input
          type="file"
          accept="image/*"
          disabled={busy}
          className={fileClass}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            setBusy(true);
            const url = await uploadCover(file, "music-playlists");
            setBusy(false);
            if (url) set("cover_url", url);
            else setStatus({ tone: "error", text: "Cover upload failed." });
          }}
        />
      </Labeled>

      <div className="grid gap-4 sm:grid-cols-2">
        <Labeled label="Songs (tick to add)">
          <ul className="max-h-64 overflow-y-auto rounded-field border border-line p-2 text-sm">
            {tracks.map((t) => (
              <li key={t.id}>
                <label className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-cream">
                  <input type="checkbox" checked={form.track_ids.includes(t.id)} onChange={() => toggle(t.id)} className="size-4" />
                  <span className="truncate" dir="auto">
                    {t.title} <span className="text-ink-faint">· {t.artist}</span>
                  </span>
                </label>
              </li>
            ))}
            {tracks.length === 0 && <li className="p-2 text-ink-faint">Add songs first.</li>}
          </ul>
        </Labeled>
        <Labeled label="Order in the playlist">
          <ol className="max-h-64 overflow-y-auto rounded-field border border-line p-2 text-sm">
            {form.track_ids.map((id, i) => (
              <li key={id} className="flex items-center gap-2 px-2 py-1">
                <span className="w-5 text-ink-faint">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate" dir="auto">
                  {byId.get(id)?.title ?? "(deleted song)"}
                </span>
                <button type="button" onClick={() => move(id, -1)} className="rounded px-1.5 text-ink-soft hover:bg-cream" aria-label="Move up">
                  ↑
                </button>
                <button type="button" onClick={() => move(id, 1)} className="rounded px-1.5 text-ink-soft hover:bg-cream" aria-label="Move down">
                  ↓
                </button>
              </li>
            ))}
          </ol>
        </Labeled>
      </div>
      <Check label="Available" checked={form.is_available} onChange={(v) => set("is_available", v)} />
      <Button type="submit" loading={saving} disabled={busy}>
        {form.id ? "Save playlist" : "Create playlist"}
      </Button>
    </form>
  );
}

export function MusicAdmin({ tracks, playlists }: { tracks: MusicTrack[]; playlists: MusicPlaylist[] }) {
  const [track, setTrack] = useState<TrackInput>(EMPTY_TRACK);
  const [playlist, setPlaylist] = useState<PlaylistInput>(EMPTY_PLAYLIST);
  const [status, setStatus] = useState<Status>(null);
  // Forms remount (fresh state) whenever another item is opened or a save finishes.
  const [round, setRound] = useState(0);

  return (
    <div className="flex flex-col gap-8">
      {status && <Notice tone={status.tone}>{status.text}</Notice>}
      <TrackForm
        key={`t-${track.id ?? "new"}-${round}`}
        initial={track}
        onDone={() => {
          setTrack(EMPTY_TRACK);
          setRound((r) => r + 1);
        }}
      />

      <section>
        <h2 className="mb-3 font-display text-xl font-semibold">Songs ({tracks.length})</h2>
        {tracks.length === 0 ? (
          <p className="rounded-card border border-dashed border-line p-6 text-center text-sm text-ink-soft">No songs yet. Add the first one above.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {tracks.map((t) => (
              <li key={t.id} className="flex items-center gap-3 rounded-card bg-surface p-3 shadow-soft">
                {t.cover_url ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={t.cover_url} alt="" className="size-12 rounded-xl object-cover" />
                ) : (
                  <span className="size-12 rounded-xl bg-blush-soft" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold" dir="auto">
                    {t.title} <span className="font-normal text-ink-faint">· {t.artist}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-ink-soft">
                    {[t.genre, t.mood].filter(Boolean).join(" · ") || "—"} · {Array.isArray(t.lyrics) ? t.lyrics.length : 0} lyric lines
                    {!t.audio_path && " · no audio"}
                    {t.is_trending && " · trending"}
                    {!t.is_available && (t.is_preview ? " · preview" : " · hidden")}
                  </p>
                </div>
                <button onClick={() => setTrack(trackInput(t))} className="rounded-full border border-line px-3 py-1.5 text-xs font-medium hover:bg-cream">
                  Edit
                </button>
                <button
                  onClick={async () => {
                    if (!confirm(`Delete "${t.title}" and its audio file?`)) return;
                    const r = await deleteTrack(t.id);
                    if (!r.ok) setStatus({ tone: "error", text: errorText(r) });
                  }}
                  aria-label="Delete"
                  className="grid size-8 place-items-center rounded-full text-ink-faint hover:bg-danger-soft hover:text-danger"
                >
                  <TrashIcon width={16} height={16} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <PlaylistForm
        key={`p-${playlist.id ?? "new"}-${round}`}
        initial={playlist}
        tracks={tracks}
        onDone={() => {
          setPlaylist(EMPTY_PLAYLIST);
          setRound((r) => r + 1);
        }}
      />

      <section>
        <h2 className="mb-3 font-display text-xl font-semibold">Playlists ({playlists.length})</h2>
        <p className="mb-3 text-xs text-ink-soft">Each learner also gets their own “Favorites” playlist automatically.</p>
        <ul className="flex flex-col gap-3">
          {playlists.map((p) => (
            <li key={p.id} className="flex items-center gap-3 rounded-card bg-surface p-3 shadow-soft">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold" dir="auto">
                  {p.title}
                </p>
                <p className="text-xs text-ink-soft">
                  {p.track_ids.length} songs{!p.is_available && " · hidden"}
                </p>
              </div>
              <button
                onClick={() => setPlaylist({ id: p.id, title: p.title, title_en: p.title_en ?? "", cover_url: p.cover_url, track_ids: p.track_ids, is_available: p.is_available, sort_order: p.sort_order })}
                className="rounded-full border border-line px-3 py-1.5 text-xs font-medium hover:bg-cream"
              >
                Edit
              </button>
              <button
                onClick={async () => {
                  if (!confirm(`Delete playlist "${p.title}"?`)) return;
                  const r = await deletePlaylist(p.id);
                  if (!r.ok) setStatus({ tone: "error", text: errorText(r) });
                }}
                aria-label="Delete"
                className="grid size-8 place-items-center rounded-full text-ink-faint hover:bg-danger-soft hover:text-danger"
              >
                <TrashIcon width={16} height={16} />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
