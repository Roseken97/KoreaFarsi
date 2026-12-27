"use client";

import { useState } from "react";
import { ProductCover } from "@/components/bookstore/ProductCover";
import { ApprovedArt } from "@/components/approved-dlgn/art";
import { FileViewer, fileKind } from "@/components/media/FileViewer";
import { downloadBrandedPdf } from "@/lib/pdf/brand";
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
    <article className="lib-book-card">
      <div className="lib-cover-panel"><ProductCover product={entry.product} sizes="78px" className="lib-real-cover" mini/></div>
      <div className="lib-book-info"><h3>{primary}</h3>{secondary && <small dir="auto">{secondary}</small>}
        <span className="lib-date">{t.grantedOn.replace("{date}", new Date(entry.granted_at).toLocaleDateString(locale === "fa" ? "fa-IR" : "en-US"))}</span>
        <div className="lib-book-actions"><button type="button" onClick={()=>open(true)} disabled={loading} className="lib-read"><ApprovedArt name="library1"/><span>{loading ? t.preparing : locale === "en" ? "Read" : "مطالعه"}</span></button><button type="button" onClick={()=>open(false)} disabled={loading} aria-label={t.download} title={t.download} className="lib-download"><ApprovedArt name="library2"/></button></div>
        {error && <p role="alert" className="text-xs text-danger">{error}</p>}
        {viewing && <FileViewer url={viewing} path={viewing} title={primary} onClose={() => setViewing(null)} />}
      </div>
    </article>
  );
}
