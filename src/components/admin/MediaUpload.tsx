"use client";

import { useState, type ChangeEvent } from "react";
import { createUploadTicket } from "@/lib/products/admin-actions";
import { verifyMediaUpload } from "@/lib/media/admin-actions";
import { createClient } from "@/lib/supabase/client";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase/env";

/**
 * One upload system for every admin page: files go straight from the browser to a signed Supabase URL with
 * XMLHttpRequest (fetch can't report upload progress), and every picker shows the same bar with a percentage.
 */

export type UploadTicket = { bucket: string; path: string; token: string; contentType?: string };

/** PUTs a file to a signed upload URL and reports 0–100. Same request the storage client sends. */
export function putWithProgress(ticket: UploadTicket, file: File, onProgress: (percent: number) => void, baseUrl: string = SUPABASE_URL) {
  // Files moved to the media object storage (Liara) come with the signed PUT URL itself as the token: the raw file
  // is sent to it. Otherwise it's a Supabase signed upload.
  const direct = /^https?:\/\//.test(ticket.token);
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    if (direct) {
      xhr.open("PUT", ticket.token);
      if (ticket.contentType || file.type) xhr.setRequestHeader("Content-Type", ticket.contentType || file.type);
    } else {
      xhr.open("PUT", `${baseUrl}/storage/v1/object/upload/sign/${ticket.bucket}/${ticket.path}?token=${encodeURIComponent(ticket.token)}`);
      xhr.setRequestHeader("apikey", SUPABASE_ANON_KEY);
      xhr.setRequestHeader("Authorization", `Bearer ${SUPABASE_ANON_KEY}`);
      xhr.setRequestHeader("x-upsert", "false");
    }
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.min(100, Math.round((e.loaded / e.total) * 100)));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve();
      let message = `HTTP ${xhr.status}`;
      try {
        message = JSON.parse(xhr.responseText).message ?? message;
      } catch {}
      reject(new Error(message));
    };
    xhr.onerror = () => {
      // A direct upload can succeed while the browser may not read the bucket's reply (CORS): check on the server.
      if (!direct) return reject(new Error("network error"));
      verifyMediaUpload(ticket.path, file.size).then(
        (ok) => (ok ? (onProgress(100), resolve()) : reject(new Error("network error"))),
        () => reject(new Error("network error")),
      );
    };
    xhr.onabort = () => reject(new Error("cancelled"));
    if (direct) return xhr.send(file);
    const body = new FormData();
    body.append("cacheControl", "3600");
    body.append("", file);
    xhr.send(body);
  });
}

/** The shared progress bar: file name and percentage. */
export function UploadProgress({ progress, fileName }: { progress: number | null; fileName: string }) {
  if (progress === null) return null;
  return (
    <div className="flex flex-col gap-1" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label={fileName}>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-violet transition-[width] duration-150" style={{ width: `${progress}%` }} />
      </div>
      <div className="flex items-center justify-between gap-2 text-[11px] text-ink-faint">
        <span className="min-w-0 truncate" dir="ltr">
          {fileName}
        </span>
        <span className="shrink-0 font-semibold text-ink-soft tabular-nums">{progress}%</span>
      </div>
    </div>
  );
}

/**
 * Runs one upload at a time with progress. `getTicket` asks the server for a signed upload URL;
 * `upload` resolves to the stored path, or null after reporting the error.
 */
export function useProgressUpload(onError: (text: string) => void, onBusy?: (busy: boolean) => void) {
  const [progress, setProgressState] = useState<number | null>(null);
  const [fileName, setFileName] = useState("");
  const setProgress = (p: number | null) => {
    setProgressState(p);
    onBusy?.(p !== null);
  };

  async function upload(file: File, getTicket: () => Promise<({ ok: true } & UploadTicket) | { ok: false }>): Promise<UploadTicket | null> {
    setFileName(file.name);
    setProgress(0);
    const ticket = await getTicket();
    if (!ticket.ok) {
      setProgress(null);
      onError("Couldn't start the upload.");
      return null;
    }
    try {
      await putWithProgress(ticket, file, (p) => setProgressState(p));
      setProgress(null);
      return ticket;
    } catch (err) {
      setProgress(null);
      onError(`Upload failed: ${err instanceof Error ? err.message : "unknown error"}`);
      return null;
    }
  }

  return { upload, progress, fileName, uploading: progress !== null };
}

export const fileInputClass = "block w-full text-sm file:me-3 file:rounded-full file:border-0 file:bg-cream-deep file:px-4 file:py-2 file:text-ink disabled:opacity-50";

/** Bigger files make covers slow to start on phones. */
export const MAX_COVER_VIDEO_MB = 50;
export const COVER_MEDIA_HINT = `A photo, or a video (MP4/WebM up to ${MAX_COVER_VIDEO_MB} MB) that plays muted on a loop. Upload both and the photo becomes the video's poster.`;

const isVideo = (f: File) => f.type.startsWith("video/") || /\.(mp4|webm|mov|m4v)$/i.test(f.name);

/**
 * Cover picker for photos and videos in one place (announcements, courses, products, HaruKorea, onboarding, music).
 * Pick a photo and it fills `image`; pick a video and it fills `video`; both can be set. Public "covers" bucket.
 */
export function CoverUpload({
  image,
  video,
  onImage,
  onVideo,
  folder,
  onError,
  onBusy,
}: {
  image: string | null;
  video?: string | null;
  onImage: (url: string | null) => void;
  /** Leave out to accept photos only. */
  onVideo?: (url: string | null) => void;
  folder: string;
  onError: (text: string) => void;
  onBusy?: (busy: boolean) => void;
}) {
  const { upload, progress, fileName, uploading } = useProgressUpload(onError, onBusy);
  const allowVideo = !!onVideo;

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const asVideo = isVideo(file);
    if (asVideo && !allowVideo) return onError("Only photos can be used here.");
    if (!asVideo && !file.type.startsWith("image/")) return onError("Choose a photo or a video file.");
    if (asVideo && file.size > MAX_COVER_VIDEO_MB * 1024 * 1024) return onError(`The video is larger than ${MAX_COVER_VIDEO_MB} MB. Please compress it first.`);
    const ticket = await upload(file, () => createUploadTicket("cover", folder, file.name));
    if (!ticket) return;
    const url = createClient().storage.from("covers").getPublicUrl(ticket.path).data.publicUrl;
    if (asVideo) onVideo?.(url);
    else onImage(url);
  }

  return (
    <div className="flex flex-col gap-2">
      {(image || video) && (
        <div className="flex flex-wrap gap-2">
          {image && (
            <span className="flex items-center gap-2 rounded-field border border-line bg-cream p-1.5 pe-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image} alt="" className="h-12 w-16 rounded-lg bg-cream-deep object-cover" />
              <span className="text-xs text-ink-soft">Photo</span>
              <button type="button" onClick={() => onImage(null)} className="text-xs font-medium text-danger">
                Remove
              </button>
            </span>
          )}
          {video && (
            <span className="flex items-center gap-2 rounded-field border border-line bg-cream p-1.5 pe-3">
              <video src={video} muted playsInline preload="metadata" className="h-12 w-16 rounded-lg bg-cream-deep object-cover" />
              <span className="text-xs text-ink-soft">Video</span>
              <button type="button" onClick={() => onVideo?.(null)} className="text-xs font-medium text-danger">
                Remove
              </button>
            </span>
          )}
        </div>
      )}
      <input
        type="file"
        accept={allowVideo ? "image/*,video/mp4,video/webm,video/quicktime" : "image/*"}
        onChange={onFile}
        disabled={uploading}
        className={fileInputClass}
      />
      <UploadProgress progress={progress} fileName={fileName} />
      <span className="text-[11px] leading-4 text-ink-faint">{allowVideo ? COVER_MEDIA_HINT : "A photo (JPG, PNG or WebP)."}</span>
    </div>
  );
}

/** A plain file picker with the same progress bar (audio, PDFs, downloads). Resolves the stored path via `onUploaded`. */
export function FileUpload({
  accept,
  getTicket,
  onUploaded,
  onError,
  onBusy,
  onFileChosen,
}: {
  accept?: string;
  getTicket: (file: File) => Promise<({ ok: true } & UploadTicket) | { ok: false }>;
  onUploaded: (ticket: UploadTicket, file: File) => void;
  onError: (text: string) => void;
  onBusy?: (busy: boolean) => void;
  /** Runs before the upload starts (e.g. to read a song's length). */
  onFileChosen?: (file: File) => void;
}) {
  const { upload, progress, fileName, uploading } = useProgressUpload(onError, onBusy);
  return (
    <div className="flex flex-col gap-2">
      <input
        type="file"
        accept={accept}
        disabled={uploading}
        className={fileInputClass}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          onFileChosen?.(file);
          const ticket = await upload(file, () => getTicket(file));
          if (ticket) onUploaded(ticket, file);
        }}
      />
      <UploadProgress progress={progress} fileName={fileName} />
    </div>
  );
}
