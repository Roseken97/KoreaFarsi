"use client";

import { useState } from "react";
import { createVideoUploadTicket } from "@/lib/courses/admin-actions";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase/env";

/**
 * PUTs a file to a signed Supabase upload URL with XMLHttpRequest, because fetch (and the storage
 * client built on it) can't report upload progress. Same request the storage client sends.
 */
export function putWithProgress(ticket: { bucket: string; path: string; token: string }, file: File, onProgress: (percent: number) => void, baseUrl: string = SUPABASE_URL) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", `${baseUrl}/storage/v1/object/upload/sign/${ticket.bucket}/${ticket.path}?token=${encodeURIComponent(ticket.token)}`);
    xhr.setRequestHeader("apikey", SUPABASE_ANON_KEY);
    xhr.setRequestHeader("Authorization", `Bearer ${SUPABASE_ANON_KEY}`);
    xhr.setRequestHeader("x-upsert", "false");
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
    xhr.onerror = () => reject(new Error("network error"));
    xhr.onabort = () => reject(new Error("cancelled"));
    const body = new FormData();
    body.append("cacheControl", "3600");
    body.append("", file);
    xhr.send(body);
  });
}

/** Uploads one file at a time into the course's storage folder and reports 0-100 progress. */
export function useUpload(courseSlug: string, onError: (text: string) => void) {
  const [progress, setProgress] = useState<number | null>(null);
  const [fileName, setFileName] = useState("");

  /** Resolves to the stored path, or null when it failed (the error has been reported). */
  async function upload(file: File, label = "file"): Promise<string | null> {
    setFileName(file.name);
    setProgress(0);
    const ticket = await createVideoUploadTicket(courseSlug, file.name);
    if (!ticket.ok) {
      setProgress(null);
      onError(`Couldn't start the ${label} upload.`);
      return null;
    }
    try {
      await putWithProgress(ticket, file, setProgress);
      setProgress(null);
      return ticket.path;
    } catch (err) {
      setProgress(null);
      onError(`${label[0].toUpperCase()}${label.slice(1)} upload failed: ${err instanceof Error ? err.message : "unknown error"}`);
      return null;
    }
  }

  return { upload, progress, fileName, uploading: progress !== null };
}

/** A small progress bar with the file name and a percentage. */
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
        <span className="shrink-0 font-semibold tabular-nums text-ink-soft">{progress}%</span>
      </div>
    </div>
  );
}
