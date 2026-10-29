"use client";

import { useState, type ChangeEvent } from "react";
import { putWithProgress } from "@/app/(app)/admin/courses/[id]/useUpload";
import { createUploadTicket } from "@/lib/products/admin-actions";
import { createClient } from "@/lib/supabase/client";

/** Bigger files make covers slow to start on phones. */
export const MAX_COVER_VIDEO_MB = 50;

export const COVER_VIDEO_HINT = `MP4 or WebM, up to ${MAX_COVER_VIDEO_MB} MB; plays muted on a loop, the photo becomes its poster`;

/** Shown when a video was set but its column doesn't exist yet. */
export const VIDEO_MIGRATION_TEXT = "Videos need a one-time database update: run supabase/migrations/0036_cover_videos.sql in Supabase → SQL Editor, then save again.";

/**
 * Upload / preview / remove for an optional cover video, stored as a public URL in the "covers" bucket under `folder`.
 * Reports busy while uploading so the form can hold its Save button.
 */
export function VideoUpload({
  value,
  onChange,
  folder,
  onError,
  onBusy,
}: {
  value: string | null;
  onChange: (url: string | null) => void;
  folder: string;
  onError: (text: string) => void;
  onBusy?: (busy: boolean) => void;
}) {
  const [progress, setProgress] = useState<number | null>(null);

  function setBusy(p: number | null) {
    setProgress(p);
    onBusy?.(p !== null);
  }

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > MAX_COVER_VIDEO_MB * 1024 * 1024) return onError(`The video is larger than ${MAX_COVER_VIDEO_MB} MB. Please compress it first.`);
    setBusy(0);
    const ticket = await createUploadTicket("cover", folder, file.name);
    if (!ticket.ok) {
      setBusy(null);
      return onError("Couldn't start the upload.");
    }
    try {
      await putWithProgress(ticket, file, setProgress);
    } catch (err) {
      setBusy(null);
      return onError(`Upload failed: ${err instanceof Error ? err.message : "unknown error"}`);
    }
    setBusy(null);
    const { data } = createClient().storage.from("covers").getPublicUrl(ticket.path);
    onChange(data.publicUrl);
  }

  return (
    <>
      {value ? (
        <div className="flex items-center gap-3 rounded-field border border-line bg-cream p-2">
          <video src={value} muted playsInline preload="metadata" className="h-14 w-24 shrink-0 rounded-xl bg-cream-deep object-cover" />
          <span className="min-w-0 flex-1 truncate text-xs text-ink-soft" dir="ltr">
            {value}
          </span>
          <button type="button" onClick={() => onChange(null)} className="shrink-0 text-xs font-medium text-danger">
            Remove
          </button>
        </div>
      ) : (
        <input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={onFile} disabled={progress !== null} className="block w-full text-sm file:me-3 file:rounded-full file:border-0 file:bg-cream-deep file:px-4 file:py-2 file:text-ink disabled:opacity-50" />
      )}
      {progress !== null && (
        <div className="flex items-center gap-2" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-cream-deep">
            <span className="block h-full rounded-full bg-teal transition-[width]" style={{ width: `${progress}%` }} />
          </span>
          <span className="w-10 text-end text-xs text-ink-soft tabular-nums">{progress}%</span>
        </div>
      )}
    </>
  );
}
