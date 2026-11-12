"use client";

import { useState } from "react";
import { ProductCover } from "@/components/bookstore/ProductCover";
import { DownloadIcon, LibraryIcon } from "@/components/icons";
import { FileViewer, fileKind } from "@/components/media/FileViewer";
import { downloadBrandedPdf } from "@/lib/pdf/brand";
import { MotionSurface } from "@/components/motion/MotionCard";
import { getLibraryDownloadUrl } from "@/lib/library/actions";
import type { LibraryEntry } from "@/lib/library/types";
import { titles } from "@/lib/bookstore/types";
import { useI18n } from "@/lib/i18n/client";

export function LibraryCard({ entry }: { entry: LibraryEntry }) {
  const { m, locale } = useI18n();
  const t = m.library;
  const { primary, secondary } = titles(entry.product, locale);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [viewing, setViewing] = useState<string | null>(null);

  async function open(view: boolean) {
    setError("");
    setLoading(true);
    const result = await getLibraryDownloadUrl(entry.product.id).catch(
      () => ({ ok: false, error: "generic" }) as const,
    );
    setLoading(false);
    if (!result.ok) return setError(t.errors[result.error === "unauthenticated" ? "generic" : result.error]);
    // Read inside the app; downloading stays possible but is never required.
    if (view) setViewing(result.url);
    // PDFs are saved with KoreaFarsi credited on them; other book files (e.g. EPUB) download as they are.
    else if (fileKind(result.url) === "pdf") {
      setLoading(true);
      const ok = await downloadBrandedPdf(result.url, primary);
      setLoading(false);
      if (!ok) setError(t.errors.generic);
    } else window.open(result.url, "_blank", "noopener,noreferrer");
  }

  return (
    <MotionSurface hover={false} className="flex gap-4 rounded-2xl bg-surface p-3.5 shadow-soft">
      <div className="w-20 shrink-0">
        <ProductCover product={entry.product} sizes="96px" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <h3 className="line-clamp-2 font-display text-base leading-snug font-semibold">{primary}</h3>
        {secondary && (
          <p className="line-clamp-1 text-[12px] text-ink-faint">
            <bdi>{secondary}</bdi>
          </p>
        )}
        <p className="mt-1 text-[12px] text-ink-faint">
          {t.grantedOn.replace("{date}", new Date(entry.granted_at).toLocaleDateString(locale === "fa" ? "fa-IR" : "en-US"))}
        </p>

        <div className="mt-auto flex items-center gap-3 pt-3">
          <button
            onClick={() => open(true)}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-full bg-violet px-4 py-2 text-sm font-semibold text-white transition hover:bg-violet-deep disabled:opacity-50"
          >
            <LibraryIcon width={16} height={16} />
            {loading ? t.preparing : locale === "en" ? "Read" : "مطالعه"}
          </button>
          <button onClick={() => open(false)} disabled={loading} aria-label={t.download} title={t.download} className="grid size-9 place-items-center rounded-full border border-line text-ink-soft transition hover:text-ink disabled:opacity-50">
            <DownloadIcon width={16} height={16} />
          </button>
        </div>
        {error && <p className="mt-2 text-xs text-danger">{error}</p>}
        {viewing && <FileViewer url={viewing} path={viewing} title={primary} onClose={() => setViewing(null)} />}
      </div>
    </MotionSurface>
  );
}
