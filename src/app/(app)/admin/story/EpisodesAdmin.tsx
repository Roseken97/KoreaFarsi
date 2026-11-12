"use client";

import { useCallback, useEffect, useState } from "react";
import { CoverUpload, FileUpload } from "@/components/admin/MediaUpload";
import { TrashIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { readMediaSeconds } from "@/lib/media/duration";
import { formatTime } from "@/lib/music/lyrics";
import {
  createStoryEpisodes,
  createStoryPages,
  createStoryUploadTicket,
  deleteStoryEpisodeItem,
  listStoryEpisodes,
  saveStoryEpisode,
  saveStoryPage,
} from "@/lib/story/admin-actions";
import type { StoryEpisodeRow, StoryPageRow } from "@/lib/story/types";
import { Check, Labeled, textareaClass } from "../music/MusicAdmin";

const MIN_EPISODES = 10;
const MIN_PAGES = 20;
type Status = { tone: "error" | "success"; text: string } | null;

/** The episodes of one chapter: at least 10 slots, each with at least 20 pages (text, optional 16:9 picture, own voice). */
export function EpisodesAdmin({ chapterId, bookTitle, chapterLabel, onClose }: { chapterId: string; bookTitle: string; chapterLabel: string; onClose: () => void }) {
  const [episodes, setEpisodes] = useState<StoryEpisodeRow[] | null>(null);
  const [pages, setPages] = useState<StoryPageRow[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await listStoryEpisodes(chapterId);
    if (!r.ok) return setStatus({ tone: "error", text: "Couldn't load episodes. Did you run migration 0056_story_episodes.sql?" });
    setEpisodes(r.episodes);
    setPages(r.pages);
  }, [chapterId]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function addEpisodes() {
    setBusy(true);
    const r = await createStoryEpisodes(chapterId, MIN_EPISODES);
    setBusy(false);
    setStatus(r.ok ? { tone: "success", text: `${MIN_EPISODES} episodes added.` } : { tone: "error", text: "Couldn't add episodes." });
    await load();
  }

  return (
    <section className="flex flex-col gap-4 rounded-card border border-line bg-surface p-4 shadow-soft">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-lg font-semibold" dir="auto">
          <span lang="ko">{bookTitle}</span> › {chapterLabel} › Episodes
        </h3>
        <button type="button" onClick={onClose} className="rounded-full border border-line px-3 py-1.5 text-xs font-medium hover:bg-cream">
          Close
        </button>
      </div>
      {status && <Notice tone={status.tone}>{status.text}</Notice>}
      {episodes === null && !status && <p className="text-sm text-ink-soft">Loading…</p>}

      {episodes && (
        <>
          <p className="text-sm text-ink-soft">
            {episodes.length} episodes ({episodes.filter((e) => e.page_count > 0).length} with content). Plan at least {MIN_EPISODES} per chapter and {MIN_PAGES} short pages per episode. Learners only see episodes that have content.
          </p>
          <ul className="flex flex-col gap-2">
            {episodes.map((e) => (
              <li key={e.id} className="rounded-2xl border border-line">
                <button type="button" onClick={() => setOpen(open === e.id ? null : e.id)} className="flex w-full items-center gap-3 p-3 text-start">
                  <span className="grid size-9 place-items-center rounded-full bg-cream-deep text-sm font-bold">{e.number}</span>
                  <span className="min-w-0 flex-1 truncate font-semibold" dir="auto">
                    {[e.title, e.title_fa].filter(Boolean).join(" · ") || `Episode ${e.number}`}
                  </span>
                  <span className={`text-xs ${e.page_count >= MIN_PAGES ? "text-teal" : "text-ink-soft"}`}>
                    {e.page_count}/{MIN_PAGES} pages{e.is_available ? "" : " · hidden"}
                  </span>
                </button>
                {open === e.id && <EpisodeEditor key={e.id} label={`${chapterLabel} › ${[e.title, e.title_fa].filter(Boolean).join(" · ") || `Episode ${e.number}`}`} episode={e} pages={pages.filter((p) => p.episode_id === e.id)} reload={load} onStatus={setStatus} />}
              </li>
            ))}
          </ul>
          <Button type="button" onClick={addEpisodes} loading={busy} className="self-start">
            {episodes.length === 0 ? `Create ${MIN_EPISODES} episodes` : `Add ${MIN_EPISODES} more episodes`}
          </Button>
        </>
      )}
    </section>
  );
}

function EpisodeEditor({ label, episode, pages, reload, onStatus }: { label: string; episode: StoryEpisodeRow; pages: StoryPageRow[]; reload: () => Promise<void>; onStatus: (s: Status) => void }) {
  const [title, setTitle] = useState(episode.title ?? "");
  const [titleFa, setTitleFa] = useState(episode.title_fa ?? "");
  const [available, setAvailable] = useState(episode.is_available);
  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState(false);

  async function save() {
    setSaving(true);
    const r = await saveStoryEpisode({ id: episode.id, title, title_fa: titleFa, is_available: available });
    setSaving(false);
    onStatus(r.ok ? { tone: "success", text: "Episode saved." } : { tone: "error", text: "Couldn't save the episode." });
    await reload();
  }
  async function addPages() {
    setAdding(true);
    const r = await createStoryPages(episode.id, pages.length === 0 ? MIN_PAGES : 10);
    setAdding(false);
    if (!r.ok) onStatus({ tone: "error", text: "Couldn't add pages." });
    await reload();
  }

  return (
    <div className="flex flex-col gap-4 border-t border-line p-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Title (Korean)" value={title} onChange={(e) => setTitle(e.target.value)} />
        <Field label="Title (Persian)" value={titleFa} onChange={(e) => setTitleFa(e.target.value)} />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Check label="Available" checked={available} onChange={setAvailable} />
        <Button type="button" onClick={save} loading={saving} className="h-10 px-5 text-sm">
          Save episode
        </Button>
        <button
          type="button"
          onClick={async () => {
            if (!confirm(`Delete episode ${episode.number} with all its pages and voice files?`)) return;
            const r = await deleteStoryEpisodeItem("episode", episode.id);
            onStatus(r.ok ? { tone: "success", text: "Episode deleted." } : { tone: "error", text: "Couldn't delete." });
            await reload();
          }}
          className="ms-auto grid size-8 place-items-center rounded-full text-ink-faint hover:text-danger"
          aria-label="Delete episode"
        >
          <TrashIcon width={16} height={16} />
        </button>
      </div>

      <h4 className="text-[13px] font-semibold text-ink-soft" dir="auto">
        {label} › Pages ({pages.length})
      </h4>
      <ul className="flex flex-col gap-3 border-s-2 border-line ps-3">
        {pages.map((p) => (
          <PageEditor key={p.id} page={p} reload={reload} onStatus={onStatus} />
        ))}
      </ul>
      <Button type="button" onClick={addPages} loading={adding} className="self-start">
        {pages.length === 0 ? `Create ${MIN_PAGES} pages` : "Add 10 more pages"}
      </Button>
    </div>
  );
}

function PageEditor({ page, reload, onStatus }: { page: StoryPageRow; reload: () => Promise<void>; onStatus: (s: Status) => void }) {
  const [ko, setKo] = useState(page.text_ko ?? "");
  const [fa, setFa] = useState(page.text_fa ?? "");
  const [image, setImage] = useState<string | null>(page.image_url);
  const [audio, setAudio] = useState<string | null>(page.audio_path);
  const [seconds, setSeconds] = useState<number | null>(page.duration_seconds === null ? null : Number(page.duration_seconds));
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const err = (text: string) => onStatus({ tone: "error", text });

  async function save() {
    setSaving(true);
    const r = await saveStoryPage({ id: page.id, text_ko: ko, text_fa: fa, image_url: image, audio_path: audio, duration_seconds: seconds });
    setSaving(false);
    onStatus(r.ok ? { tone: "success", text: `Page ${page.position} saved.` } : { tone: "error", text: "Couldn't save the page." });
    if (r.ok) await reload();
  }

  return (
    <li className="flex flex-col gap-3 rounded-2xl bg-cream/60 p-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-bold">Page {page.position}</span>
        <button
          type="button"
          aria-label="Delete page"
          onClick={async () => {
            if (!confirm(`Delete page ${page.position}?`)) return;
            await deleteStoryEpisodeItem("page", page.id);
            await reload();
          }}
          className="grid size-8 place-items-center rounded-full text-ink-faint hover:text-danger"
        >
          <TrashIcon width={16} height={16} />
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Labeled label="Korean text">
          <textarea rows={3} value={ko} onChange={(e) => setKo(e.target.value)} lang="ko" className={textareaClass} />
        </Labeled>
        <Labeled label="Persian translation">
          <textarea rows={3} value={fa} onChange={(e) => setFa(e.target.value)} dir="rtl" className={textareaClass} />
        </Labeled>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Labeled label="Voice of this page (mp3 / m4a / wav)" hint={seconds ? `Length ${formatTime(seconds)}` : undefined}>
          {audio && (
            <span className="truncate text-xs text-ink-soft" dir="ltr">
              {audio}
            </span>
          )}
          <FileUpload
            accept="audio/*"
            getTicket={(file) => createStoryUploadTicket(file.name)}
            onFileChosen={(file) => void readMediaSeconds(file).then((s) => s && setSeconds(s))}
            onUploaded={(t) => setAudio(t.path)}
            onError={err}
            onBusy={setBusy}
          />
        </Labeled>
        <Labeled label="16:9 picture (optional)">
          <CoverUpload image={image} onImage={setImage} folder="story" onError={err} onBusy={setBusy} />
        </Labeled>
      </div>
      <Button type="button" onClick={save} loading={saving} disabled={busy} className="h-10 self-start px-5 text-sm">
        Save page
      </Button>
    </li>
  );
}
