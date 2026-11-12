"use client";

import { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "@/lib/i18n/client";
import { PdfViewer } from "./PdfViewer";

export type FileKind = "pdf" | "image" | "audio" | "video" | "other";

/** What kind of file a storage path (or URL) is, from its extension. */
export function fileKind(pathOrUrl: string): FileKind {
  const ext = pathOrUrl.split("?")[0].split(".").pop()?.toLowerCase() ?? "";
  if (ext === "pdf") return "pdf";
  if (["jpg", "jpeg", "png", "webp", "gif", "avif"].includes(ext)) return "image";
  if (["mp3", "wav", "m4a", "aac", "ogg", "oga", "opus"].includes(ext)) return "audio";
  if (["mp4", "webm", "mov", "m4v"].includes(ext)) return "video";
  return "other";
}

const noop = () => () => {};

const COPY = {
  fa: { close: "بستن", loading: "در حال باز کردن…", failed: "فایل باز نشد. دوباره امتحان کن.", page: "صفحه {n} از {total}", other: "این نوع فایل داخل اپ نمایش داده نمی‌شود.", open: "باز کردن فایل" },
  en: { close: "Close", loading: "Opening…", failed: "The file didn't open. Try again.", page: "Page {n} of {total}", other: "This kind of file can't be shown in the app.", open: "Open the file" },
};

/** Opens a file inside the app — PDF pages, pictures, audio and video — so the learner never has to download it. */
export function FileViewer({ url, path, title, onClose }: { url: string; path: string; title: string; onClose: () => void }) {
  const { locale } = useI18n();
  const c = locale === "en" ? COPY.en : COPY.fa;
  const kind = fileKind(path);
  // Portals need the browser's document: render nothing on the server and on the first client pass.
  const mounted = useSyncExternalStore(noop, () => true, () => false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  if (!mounted) return null;
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-[95] flex flex-col bg-surface pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        <p className="min-w-0 flex-1 truncate font-semibold" dir="auto">
          {title}
        </p>
        <button type="button" onClick={onClose} className="rounded-full border border-line px-4 py-1.5 text-sm font-medium hover:bg-cream">
          {c.close}
        </button>
      </header>
      <div className="min-h-0 flex-1">
        {kind === "pdf" && <PdfViewer url={url} labels={{ loading: c.loading, failed: c.failed, page: c.page }} />}
        {kind === "image" && (
          <div className="grid h-full place-items-center overflow-auto bg-[#e9e6f0] p-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- a short-lived signed URL */}
            <img src={url} alt={title} className="max-h-full max-w-full rounded-md object-contain shadow-soft" onContextMenu={(e) => e.preventDefault()} />
          </div>
        )}
        {kind === "audio" && (
          <div className="grid h-full place-items-center p-6">
            <audio src={url} controls autoPlay controlsList="nodownload" className="w-full max-w-md" />
          </div>
        )}
        {kind === "video" && (
          <div className="grid h-full place-items-center bg-black">
            <video src={url} controls autoPlay playsInline controlsList="nodownload" className="max-h-full w-full" onContextMenu={(e) => e.preventDefault()} />
          </div>
        )}
        {kind === "other" && (
          <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
            <p className="text-sm text-ink-soft">{c.other}</p>
            <a href={url} target="_blank" rel="noopener noreferrer" className="rounded-full bg-violet px-5 py-2 text-sm font-semibold text-white">
              {c.open}
            </a>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
