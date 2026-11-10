"use client";

import Link from "next/link";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { CoverUpload, FileUpload, fileInputClass } from "@/components/admin/MediaUpload";
import { TrashIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { readMediaSeconds } from "@/lib/media/duration";
import { formatLyrics, formatTime, mergeTranslation, parseLyrics } from "@/lib/music/lyrics";
import {
  createPodcastUploadTicket,
  deleteEpisode,
  deletePodcastPlaylist,
  getAdminPodcastAudioUrl,
  saveEpisode,
  savePodcastPlaylist,
  type EpisodeInput,
  type PodcastAdminResult,
  type PodcastPlaylistInput,
  type PodcastProductOption,
} from "@/lib/podcast/admin-actions";
import { PODCAST_LEVELS, type PodcastEpisodeRow, type PodcastLevel, type PodcastPlaylist } from "@/lib/podcast/types";
import { Check, Labeled, LyricsSync, textareaClass } from "../music/MusicAdmin";

type Status = { tone: "error" | "success"; text: string } | null;

const EMPTY: EpisodeInput = {
  id: null,
  title: "",
  title_en: "",
  host: "",
  host_image_url: null,
  description: "",
  description_en: "",
  category: "",
  level: "",
  cover_url: null,
  cover_video_url: null,
  audio_path: null,
  duration_seconds: null,
  transcript_text: "",
  is_premium: false,
  product_id: "",
  is_featured: false,
  is_available: true,
  is_preview: false,
  sort_order: 0,
};
const EMPTY_LIST: PodcastPlaylistInput = { id: null, title: "", title_en: "", cover_url: null, cover_video_url: null, episode_ids: [], is_available: true, sort_order: 0 };

function toInput(e: PodcastEpisodeRow): EpisodeInput {
  return {
    id: e.id,
    title: e.title,
    title_en: e.title_en ?? "",
    host: e.host,
    host_image_url: e.host_image_url,
    description: e.description ?? "",
    description_en: e.description_en ?? "",
    category: e.category ?? "",
    level: e.level ?? "",
    cover_url: e.cover_url,
    cover_video_url: e.cover_video_url,
    audio_path: e.audio_path,
    duration_seconds: e.duration_seconds === null ? null : Number(e.duration_seconds),
    transcript_text: formatLyrics(Array.isArray(e.transcript) ? e.transcript : []),
    is_premium: e.is_premium,
    product_id: e.product_id ?? "",
    is_featured: e.is_featured,
    is_available: e.is_available,
    is_preview: e.is_preview,
    sort_order: e.sort_order,
  };
}

function errorText(r: PodcastAdminResult) {
  if (r.ok) return "";
  return {
    forbidden: "Only admins can do this.",
    title: "A title is required.",
    product: "A premium episode needs its shop product: create one in Products with category “podcast”, then pick it here.",
    migration: "The podcast tables don't exist yet: run supabase/migrations/0045_podcasts.sql in the Supabase SQL editor.",
    generic: "Couldn't save. Try again.",
  }[r.error];
}

const selectClass = "h-13 rounded-field border border-line bg-surface px-4 text-[15px] outline-none focus:border-teal focus:ring-4 focus:ring-teal/15";

function EpisodeForm({ initial, products, onDone }: { initial: EpisodeInput; products: PodcastProductOption[]; onDone: (msg: string) => void }) {
  const [form, setForm] = useState(initial);
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [audioSrc, setAudioSrc] = useState<string | null>(null);
  const [syncOpen, setSyncOpen] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const set = <K extends keyof EpisodeInput>(k: K, v: EpisodeInput[K]) => setForm((f) => ({ ...f, [k]: v }));
  const onError = (text: string) => setStatus({ tone: "error", text });

  async function onLrc(e: ChangeEvent<HTMLInputElement>, kind: "transcript" | "translation") {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const lines = parseLyrics(await file.text());
    if (!lines.length) return onError(`No lines found in ${file.name}.`);
    if (kind === "transcript") {
      set("transcript_text", formatLyrics(lines));
      setNote(`${file.name}: ${lines.length} lines, ${lines.filter((l) => l.t !== null).length} timed.`);
    } else {
      const base = parseLyrics(form.transcript_text);
      if (!base.length) return onError("Add the Korean transcript first, then the translation file.");
      set("transcript_text", formatLyrics(mergeTranslation(base, lines)));
      setNote(`${file.name}: translation merged.`);
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    const r = await saveEpisode(form);
    setSaving(false);
    if (!r.ok) return onError(errorText(r));
    onDone(form.id ? "Episode updated." : "Episode added.");
  }

  const lines = parseLyrics(form.transcript_text);
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4 rounded-card bg-surface p-5 shadow-soft">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold">{form.id ? "Edit episode" : "New episode"}</h2>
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
        <Field label="Host / speaker" value={form.host} onChange={(e) => set("host", e.target.value)} />
        <Field label="Topic (e.g. Daily life, Travel, K-drama)" value={form.category} onChange={(e) => set("category", e.target.value)} />
        <Labeled label="Level">
          <select value={form.level} onChange={(e) => set("level", e.target.value as PodcastLevel | "")} className={selectClass}>
            <option value="">—</option>
            {PODCAST_LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </Labeled>
        <Field label="Order (smaller first)" type="number" value={String(form.sort_order)} onChange={(e) => set("sort_order", Number(e.target.value))} ltr />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Labeled label="About (Persian)">
          <textarea rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} dir="auto" className={textareaClass} />
        </Labeled>
        <Labeled label="About (English)">
          <textarea rows={3} value={form.description_en} onChange={(e) => set("description_en", e.target.value)} dir="ltr" className={textareaClass} />
        </Labeled>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Labeled label="Cover photo or video (square)">
          <CoverUpload image={form.cover_url} video={form.cover_video_url} onImage={(u) => set("cover_url", u)} onVideo={(u) => set("cover_video_url", u)} folder="podcasts" onError={onError} onBusy={setBusy} />
        </Labeled>
        <Labeled label="Host photo (round, optional — the cover is used otherwise)">
          <CoverUpload image={form.host_image_url} onImage={(u) => set("host_image_url", u)} folder="podcast-hosts" onError={onError} onBusy={setBusy} />
        </Labeled>
      </div>

      <Labeled label="Audio file (mp3 / m4a)" hint={form.duration_seconds ? `Length ${formatTime(form.duration_seconds)}` : undefined}>
        {form.audio_path && (
          <span className="truncate text-xs text-ink-soft" dir="ltr">
            {form.audio_path}
          </span>
        )}
        <FileUpload
          accept="audio/*"
          getTicket={(file) => createPodcastUploadTicket(file.name)}
          onFileChosen={(file) => {
            setAudioSrc(URL.createObjectURL(file));
            void readMediaSeconds(file).then((s) => s && set("duration_seconds", s));
          }}
          onUploaded={(ticket) => set("audio_path", ticket.path)}
          onError={onError}
          onBusy={setBusy}
        />
      </Labeled>

      <div className="grid gap-4 sm:grid-cols-2">
        <Labeled label="Transcript file (.lrc)" hint="Replaces the transcript below. Lines may carry a Persian translation after |.">
          <input type="file" accept=".lrc,.txt,text/plain" onChange={(e) => onLrc(e, "transcript")} className={fileInputClass} />
        </Labeled>
        <Labeled label="Persian translation file (.lrc, optional)" hint="Matched to the Korean lines by time (or by order).">
          <input type="file" accept=".lrc,.txt,text/plain" onChange={(e) => onLrc(e, "translation")} className={fileInputClass} />
        </Labeled>
      </div>
      {note && <span className="-mt-2 text-xs text-ink-soft">{note}</span>}
      <Labeled label={`Transcript (${lines.length} lines, ${lines.filter((l) => l.t !== null).length} timed)`} hint="One line each: [mm:ss.xx] Korean | Persian. Shown to learners who can play the episode.">
        <textarea rows={8} value={form.transcript_text} onChange={(e) => set("transcript_text", e.target.value)} dir="ltr" className={`${textareaClass} font-mono text-[13px] leading-6`} />
      </Labeled>
      {syncOpen ? (
        <LyricsSync src={audioSrc} text={form.transcript_text} onChange={(t) => set("transcript_text", t)} />
      ) : (
        <button
          type="button"
          disabled={!form.audio_path || lines.length === 0}
          onClick={async () => {
            if (!audioSrc && form.audio_path) setAudioSrc(await getAdminPodcastAudioUrl(form.audio_path));
            setSyncOpen(true);
          }}
          className="self-start rounded-full border border-line px-4 py-2 text-sm font-medium disabled:opacity-40"
        >
          Time the transcript with the audio
        </button>
      )}

      <div className="flex flex-col gap-3 rounded-card border border-line p-4">
        <Check label="Premium (paid) episode" checked={form.is_premium} onChange={(v) => set("is_premium", v)} />
        {form.is_premium && (
          <Labeled label="Shop product that unlocks it (its price is shown on the Buy button)">
            <select value={form.product_id} onChange={(e) => set("product_id", e.target.value)} className={selectClass}>
              <option value="">— choose —</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({p.slug}) · {p.price.toLocaleString()}
                </option>
              ))}
            </select>
            <span className="text-xs text-ink-faint">
              No product yet? Create one in{" "}
              <Link href="/admin/products" className="underline">
                Products
              </Link>{" "}
              with category “podcast”. After a learner pays, approve the order in Orders and the episode unlocks for them.
            </span>
          </Labeled>
        )}
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-2">
        <Check label="Featured (in the cover flow)" checked={form.is_featured} onChange={(v) => set("is_featured", v)} />
        <Check label="Available" checked={form.is_available} onChange={(v) => set("is_available", v)} />
        <Check label="Preview (admins only)" checked={form.is_preview} onChange={(v) => set("is_preview", v)} />
      </div>

      <Button type="submit" loading={saving} disabled={busy}>
        {form.id ? "Save episode" : "Add episode"}
      </Button>
    </form>
  );
}

function PlaylistForm({ initial, episodes, onDone }: { initial: PodcastPlaylistInput; episodes: PodcastEpisodeRow[]; onDone: (msg: string) => void }) {
  const [form, setForm] = useState(initial);
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof PodcastPlaylistInput>(k: K, v: PodcastPlaylistInput[K]) => setForm((f) => ({ ...f, [k]: v }));
  const byId = new Map(episodes.map((e) => [e.id, e]));
  const move = (id: string, d: -1 | 1) => {
    const ids = [...form.episode_ids];
    const i = ids.indexOf(id);
    if (i + d < 0 || i + d >= ids.length) return;
    [ids[i], ids[i + d]] = [ids[i + d], ids[i]];
    set("episode_ids", ids);
  };
  return (
    <form
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        setSaving(true);
        const r = await savePodcastPlaylist(form);
        setSaving(false);
        if (!r.ok) return setStatus({ tone: "error", text: errorText(r) });
        onDone("Playlist saved.");
      }}
      className="flex flex-col gap-4 rounded-card bg-surface p-5 shadow-soft"
    >
      <h2 className="font-display text-lg font-semibold">{form.id ? "Edit playlist" : "New playlist"}</h2>
      {status && <Notice tone={status.tone}>{status.text}</Notice>}
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Title (Persian)" value={form.title} onChange={(e) => set("title", e.target.value)} required />
        <Field label="Title (English)" value={form.title_en} onChange={(e) => set("title_en", e.target.value)} ltr />
        <Field label="Order" type="number" value={String(form.sort_order)} onChange={(e) => set("sort_order", Number(e.target.value))} ltr />
      </div>
      <Labeled label="Cover photo or video">
        <CoverUpload image={form.cover_url} video={form.cover_video_url} onImage={(u) => set("cover_url", u)} onVideo={(u) => set("cover_video_url", u)} folder="podcast-playlists" onError={(text) => setStatus({ tone: "error", text })} onBusy={setBusy} />
      </Labeled>
      <div className="grid gap-4 sm:grid-cols-2">
        <Labeled label="Episodes (tick to add)">
          <ul className="max-h-64 overflow-y-auto rounded-field border border-line p-2 text-sm">
            {episodes.map((ep) => (
              <li key={ep.id}>
                <label className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-cream">
                  <input
                    type="checkbox"
                    checked={form.episode_ids.includes(ep.id)}
                    onChange={() => set("episode_ids", form.episode_ids.includes(ep.id) ? form.episode_ids.filter((x) => x !== ep.id) : [...form.episode_ids, ep.id])}
                    className="size-4"
                  />
                  <span className="truncate" dir="auto">
                    {ep.title}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </Labeled>
        <Labeled label="Order in the playlist">
          <ol className="max-h-64 overflow-y-auto rounded-field border border-line p-2 text-sm">
            {form.episode_ids.map((id, i) => (
              <li key={id} className="flex items-center gap-2 px-2 py-1">
                <span className="w-5 text-ink-faint">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate" dir="auto">
                  {byId.get(id)?.title ?? "(deleted)"}
                </span>
                <button type="button" onClick={() => move(id, -1)} className="px-1.5 text-ink-soft" aria-label="Move up">
                  ↑
                </button>
                <button type="button" onClick={() => move(id, 1)} className="px-1.5 text-ink-soft" aria-label="Move down">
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

export function PodcastsAdmin({ episodes, playlists, products }: { episodes: PodcastEpisodeRow[]; playlists: PodcastPlaylist[]; products: PodcastProductOption[] }) {
  const [episode, setEpisode] = useState<EpisodeInput>(EMPTY);
  const [list, setList] = useState<PodcastPlaylistInput>(EMPTY_LIST);
  const [round, setRound] = useState(0);
  const [status, setStatus] = useState<Status>(null);
  const done = (msg: string) => {
    setEpisode(EMPTY);
    setList(EMPTY_LIST);
    setRound((r) => r + 1);
    setStatus(msg ? { tone: "success", text: msg } : null);
  };
  const productTitle = new Map(products.map((p) => [p.id, p]));

  return (
    <div className="flex flex-col gap-8">
      {status && <Notice tone={status.tone}>{status.text}</Notice>}
      <EpisodeForm key={`e-${episode.id ?? "new"}-${round}`} initial={episode} products={products} onDone={done} />

      <section>
        <h2 className="mb-3 font-display text-xl font-semibold">Episodes ({episodes.length})</h2>
        <ul className="flex flex-col gap-3">
          {episodes.map((ep) => (
            <li key={ep.id} className="flex items-center gap-3 rounded-card bg-surface p-3 shadow-soft">
              {ep.cover_url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={ep.cover_url} alt="" className="size-12 rounded-xl object-cover" />
              ) : (
                <span className="size-12 rounded-xl bg-lavender-soft" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold" dir="auto">
                  {ep.title} <span className="font-normal text-ink-faint">· {ep.host}</span>
                </p>
                <p className="mt-0.5 text-xs text-ink-soft">
                  {ep.is_premium ? `premium · ${productTitle.get(ep.product_id ?? "")?.slug ?? "no product!"}` : "free"}
                  {ep.duration_seconds ? ` · ${formatTime(Number(ep.duration_seconds))}` : ""}
                  {!ep.audio_path && " · no audio"}
                  {ep.is_featured && " · featured"}
                  {!ep.is_available && (ep.is_preview ? " · preview" : " · hidden")}
                </p>
              </div>
              <button onClick={() => setEpisode(toInput(ep))} className="rounded-full border border-line px-3 py-1.5 text-xs font-medium hover:bg-cream">
                Edit
              </button>
              <button
                onClick={async () => {
                  if (!confirm(`Delete "${ep.title}" and its audio?`)) return;
                  const r = await deleteEpisode(ep.id);
                  if (!r.ok) setStatus({ tone: "error", text: errorText(r) });
                }}
                aria-label="Delete"
                className="grid size-8 place-items-center rounded-full text-ink-faint hover:bg-danger-soft hover:text-danger"
              >
                <TrashIcon width={16} height={16} />
              </button>
            </li>
          ))}
          {episodes.length === 0 && <li className="rounded-card border border-dashed border-line p-6 text-center text-sm text-ink-soft">No episodes yet.</li>}
        </ul>
      </section>

      <PlaylistForm key={`p-${list.id ?? "new"}-${round}`} initial={list} episodes={episodes} onDone={done} />

      <section>
        <h2 className="mb-3 font-display text-xl font-semibold">Playlists ({playlists.length})</h2>
        <p className="mb-3 text-xs text-ink-soft">Each learner also gets their own “Saved” playlist automatically.</p>
        <ul className="flex flex-col gap-3">
          {playlists.map((pl) => (
            <li key={pl.id} className="flex items-center gap-3 rounded-card bg-surface p-3 shadow-soft">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold" dir="auto">
                  {pl.title}
                </p>
                <p className="text-xs text-ink-soft">{pl.episode_ids.length} episodes</p>
              </div>
              <button
                onClick={() => setList({ id: pl.id, title: pl.title, title_en: pl.title_en ?? "", cover_url: pl.cover_url, cover_video_url: pl.cover_video_url, episode_ids: pl.episode_ids, is_available: pl.is_available, sort_order: pl.sort_order })}
                className="rounded-full border border-line px-3 py-1.5 text-xs font-medium hover:bg-cream"
              >
                Edit
              </button>
              <button
                onClick={async () => {
                  if (!confirm(`Delete playlist "${pl.title}"?`)) return;
                  const r = await deletePodcastPlaylist(pl.id);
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
