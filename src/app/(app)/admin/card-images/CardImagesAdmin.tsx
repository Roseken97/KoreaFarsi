"use client";

import { useState, type ChangeEvent } from "react";
import { Notice } from "@/components/ui/Notice";
import { CoverMedia } from "@/components/media/CoverMedia";
import { MAX_COVER_VIDEO_MB } from "@/components/admin/VideoUpload";
import { saveCardImage } from "@/lib/card-images/admin-actions";
import { CARD_IMAGE_SLOTS, slotTakesVideo, type CardImageSlot, type CardImages, type CardVideos } from "@/lib/card-images/slots";
import { createUploadTicket } from "@/lib/products/admin-actions";
import { createClient } from "@/lib/supabase/client";
import { putWithProgress } from "../courses/[id]/useUpload";

const GROUPS = [...new Set(CARD_IMAGE_SLOTS.map((s) => s.group))];

type Kind = "image" | "video";

export function CardImagesAdmin({ images: initialImages, videos: initialVideos }: { images: CardImages; videos: CardVideos }) {
  const [media, setMedia] = useState<Record<Kind, CardImages>>({ image: initialImages, video: initialVideos });
  const [busy, setBusy] = useState<CardImageSlot | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [status, setStatus] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  async function save(slot: CardImageSlot, url: string | null, label: string, kind: Kind) {
    const result = await saveCardImage(slot, url, kind);
    if (!result.ok) return setStatus({ tone: "error", text: result.error === "forbidden" ? "This page is only available to KoreaFarsi admins." : "Couldn't save. Please try again." });
    setMedia((all) => {
      const next = { ...all[kind] };
      if (url) next[slot] = url;
      else delete next[slot];
      return { ...all, [kind]: next };
    });
    const noun = kind === "video" ? "video" : "photo";
    setStatus({ tone: "success", text: url ? `${label}: ${noun} saved.` : `${label}: ${noun} removed.` });
  }

  async function onFile(slot: CardImageSlot, label: string, kind: Kind, e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (kind === "video" && file.size > MAX_COVER_VIDEO_MB * 1024 * 1024) return setStatus({ tone: "error", text: `The video is larger than ${MAX_COVER_VIDEO_MB} MB. Please compress it first.` });
    setBusy(slot);
    setStatus(null);
    const ticket = await createUploadTicket("cover", `cards/${slot}`, file.name);
    if (!ticket.ok) {
      setBusy(null);
      return setStatus({ tone: "error", text: "Couldn't start the upload." });
    }
    try {
      await putWithProgress(ticket, file, setProgress);
    } catch (err) {
      setBusy(null);
      setProgress(null);
      return setStatus({ tone: "error", text: `Upload failed: ${err instanceof Error ? err.message : "unknown error"}` });
    }
    setProgress(null);
    const { data } = createClient().storage.from("covers").getPublicUrl(ticket.path);
    await save(slot, data.publicUrl, label, kind);
    setBusy(null);
  }

  async function onRemove(slot: CardImageSlot, label: string, kind: Kind) {
    setBusy(slot);
    await save(slot, null, label, kind);
    setBusy(null);
  }

  return (
    <div className="flex flex-col gap-8">
      {status && <Notice tone={status.tone}>{status.text}</Notice>}
      {GROUPS.map((group) => (
        <section key={group}>
          <h2 className="mb-3 font-display text-lg font-semibold">{group}</h2>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {CARD_IMAGE_SLOTS.filter((s) => s.group === group).map(({ slot, label }) => {
              const image = media.image[slot];
              const video = media.video[slot];
              const rows: { kind: Kind; noun: string; url: string | undefined; accept: string }[] = [{ kind: "image", noun: "photo", url: image, accept: "image/*" }];
              if (slotTakesVideo(slot)) rows.push({ kind: "video", noun: "video", url: video, accept: "video/mp4,video/webm,video/quicktime" });
              return (
                <li key={slot} className="flex flex-col gap-2 rounded-card bg-surface p-3 shadow-soft">
                  <div className="relative aspect-square overflow-hidden rounded-2xl bg-cream-deep">
                    {image || video ? (
                      <CoverMedia image={image} video={video} sizes="200px" />
                    ) : (
                      <span className="absolute inset-0 grid place-items-center text-xs text-ink-faint">No photo</span>
                    )}
                    {busy === slot && (
                      <span className="absolute inset-0 grid place-items-center bg-white/70 text-xs font-medium text-ink tabular-nums">{progress !== null && progress < 100 ? `${progress}%` : "Saving…"}</span>
                    )}
                  </div>
                  <span className="text-sm font-semibold">{label}</span>
                  {rows.map(({ kind, noun, url, accept }) => (
                    <div key={kind} className="flex items-center justify-between gap-2 text-xs font-medium">
                      <label className={`cursor-pointer text-violet ${busy ? "pointer-events-none opacity-50" : ""}`}>
                        {url ? `Replace ${noun}` : `Upload ${noun}`}
                        <input type="file" accept={accept} className="sr-only" disabled={busy !== null} onChange={(e) => onFile(slot, label, kind, e)} />
                      </label>
                      {url && (
                        <button type="button" disabled={busy !== null} onClick={() => onRemove(slot, label, kind)} className="text-danger disabled:opacity-50">
                          Remove
                        </button>
                      )}
                    </div>
                  ))}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
