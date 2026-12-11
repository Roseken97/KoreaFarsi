"use client";

import { useState } from "react";
import { createVideoUploadTicket } from "@/lib/courses/admin-actions";
import { putWithProgress } from "@/components/admin/MediaUpload";

export { putWithProgress, UploadProgress } from "@/components/admin/MediaUpload";

/** Uploads one file at a time into the course's storage folder and reports 0-100 progress. */
export function useUpload(courseSlug: string, onError: (text: string) => void) {
  const [progress, setProgress] = useState<number | null>(null);
  const [fileName, setFileName] = useState("");

  /** Resolves to the stored path, or null when it failed (the error has been reported). */
  async function upload(file: File, label = "file"): Promise<string | null> {
    setFileName(file.name);
    setProgress(0);
    const ticket = await createVideoUploadTicket(courseSlug, file.name, file.type || undefined);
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
