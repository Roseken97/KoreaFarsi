"use client";

import { useEffect, useState } from "react";
import { ChevronIcon, DownloadIcon } from "@/components/icons";
import { FileViewer } from "@/components/media/FileViewer";
import { PdfViewer } from "@/components/media/PdfViewer";
import { Notice } from "@/components/ui/Notice";
import { getLessonPartUrl, type PartUrlResult } from "@/lib/courses/actions";
import { partKind, type LessonPart } from "@/lib/courses/types";
import { useI18n } from "@/lib/i18n/client";
import { mediaFallback } from "@/components/media/mediaFallback";

/** Shows the file of the active lesson part: a video or audio player, an image, or a button to open a PDF or other file. */
export function PartDisplay({ lessonId, part, isLastStep, finished, onFinished }: { lessonId: string; part: LessonPart; isLastStep: boolean; finished: boolean; onFinished: () => void }) {
  const { m, locale } = useI18n();
  const t = m.courses.lesson;
  const title = (locale === "en" ? part.title_en || part.title : part.title) || part.title;
  const [result, setResult] = useState<PartUrlResult | null>(null);
  const [full, setFull] = useState(false);
  const kind = partKind(part.file_path);

  useEffect(() => {
    let cancelled = false;
    if (!part.file_path) return;
    getLessonPartUrl(lessonId, part.id)
      .catch((): PartUrlResult => ({ ok: false, error: "generic" }))
      .then((r) => {
        if (!cancelled) setResult(r);
      });
    return () => {
      cancelled = true;
    };
  }, [lessonId, part.id, part.file_path]);

  // "Continue" under parts with no end of their own; on the last part it finishes the lesson ("I've finished this part").
  const next = finished ? null : (
    <button onClick={onFinished} className="mt-3 flex items-center gap-1 text-sm font-semibold text-teal-deep">
      {isLastStep ? t.finishSection : t.continueSection}
      <ChevronIcon width={14} height={14} className="rtl:-scale-x-100" />
    </button>
  );

  // Tapping a different part remounts this component (keyed by part id), so `result` always belongs to `part`.
  const frame = "grid aspect-video w-full place-items-center rounded-card bg-cream-deep";
  if (!part.file_path) {
    // Nothing uploaded yet: let the learner move past it rather than locking the lesson.
    return (
      <div>
        <div className={frame}>
          <Notice>{t.partEmpty}</Notice>
        </div>
        {part.description?.trim() && <p className="mt-3 rounded-xl bg-sage-soft px-4 py-3 text-sm leading-7 text-ink-soft whitespace-pre-line" dir="auto">{part.description}</p>}
        {next}
      </div>
    );
  }
  if (!result) {
    return (
      <div className={frame}>
        <p className="text-sm text-ink-soft">{t.partLoading}</p>
      </div>
    );
  }
  if (!result.ok) {
    return (
      <div className={frame}>
        <Notice tone={result.error === "generic" ? "error" : "info"}>
          {result.error === "unauthenticated" ? t.errors.unauthenticated : result.error === "forbidden" ? t.errors.forbidden : result.error === "generic" ? t.errors.generic : t.partEmpty}
        </Notice>
      </div>
    );
  }

  return (
    <div>
      {kind === "video" ? (
        <video src={result.url} onError={mediaFallback} controls controlsList="nodownload" disablePictureInPicture onContextMenu={(e) => e.preventDefault()} onEnded={onFinished} className="aspect-video w-full rounded-card bg-ink shadow-soft" />
      ) : kind === "audio" ? (
        <div className="rounded-card bg-surface p-4 shadow-soft">
          <audio src={result.url} onError={mediaFallback} controls controlsList="nodownload" onContextMenu={(e) => e.preventDefault()} onEnded={onFinished} className="w-full" />
        </div>
      ) : kind === "image" ? (
        // eslint-disable-next-line @next/next/no-img-element -- a short-lived signed URL, not a build-time asset
        <img src={result.url} alt={title} draggable={false} onContextMenu={(e) => e.preventDefault()} className="w-full rounded-card bg-surface shadow-soft select-none" />
      ) : kind === "pdf" ? (
        // Read the PDF right in the lesson; full screen for comfortable reading. No download needed.
        <div className="overflow-hidden rounded-card bg-surface shadow-soft">
          <div className="h-[70vh]">
            <PdfViewer url={result.url} labels={{ loading: t.partLoading, failed: t.errors.generic, page: locale === "en" ? "Page {n} of {total}" : "صفحه {n} از {total}" }} />
          </div>
          <button type="button" onClick={() => setFull(true)} className="flex w-full items-center justify-center gap-2 border-t border-line p-3 text-sm font-semibold text-teal-deep">
            {locale === "en" ? "Full screen · download" : "تمام‌صفحه و دانلود"}
          </button>
          {full && <FileViewer url={result.url} path={part.file_path ?? "file.pdf"} title={title} onClose={() => setFull(false)} />}
        </div>
      ) : (
        <a href={result.url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-card bg-surface p-5 text-sm font-semibold text-teal-deep shadow-soft">
          <DownloadIcon width={18} height={18} />
          {t.partOpen}
        </a>
      )}
      {part.description?.trim() && <p className="mt-3 rounded-xl bg-sage-soft px-4 py-3 text-sm leading-7 text-ink-soft whitespace-pre-line" dir="auto">{part.description}</p>}
      {kind !== "video" && kind !== "audio" && next}
    </div>
  );
}
