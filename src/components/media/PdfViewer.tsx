"use client";

import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";

/** pdf.js renders the PDF in the page itself, so it opens on phones too (Android won't show a PDF inline otherwise). */
async function loadPdfJs() {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  // Same version as the package, copied to public/ (see package.json pdfjs-dist).
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  return pdfjs;
}

export function PdfViewer({ url, labels }: { url: string; labels: { loading: string; failed: string; page: string } }) {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [failed, setFailed] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [current, setCurrent] = useState(1);
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    let alive = true;
    let task: { destroy: () => Promise<void> } | null = null;
    void loadPdfJs()
      .then((pdfjs) => {
        // cMaps (Korean/CJK text) and the standard fonts come from public/pdfjs, copied from the same pdfjs-dist version.
        // Files on the media object storage are read through our own origin (its bucket sends no CORS headers);
        // Supabase and same-origin URLs are fetched directly.
        let src = url;
        try {
          const u = new URL(url, window.location.href);
          if (u.origin !== window.location.origin && !u.hostname.endsWith(".supabase.co")) src = `/api/media/file?u=${encodeURIComponent(u.href)}`;
        } catch {}
        const t = pdfjs.getDocument({ url: src, isEvalSupported: false, cMapUrl: "/pdfjs/cmaps/", cMapPacked: true, standardFontDataUrl: "/pdfjs/standard_fonts/" });
        task = t;
        return t.promise;
      })
      .then((d) => alive && setDoc(d))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
      void task?.destroy();
    };
  }, [url]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="flex h-full flex-col">
      <div ref={box} className="relative flex-1 overflow-auto bg-[#e9e6f0] px-2 py-3" onScroll={(e) => {
        const el = e.currentTarget;
        const pages = el.querySelectorAll<HTMLElement>("[data-page]");
        for (const p of pages) if (p.offsetTop + p.offsetHeight / 2 > el.scrollTop) return setCurrent(Number(p.dataset.page));
      }}>
        {failed && <p className="p-8 text-center text-sm text-ink-soft">{labels.failed}</p>}
        {!failed && !doc && <p className="p-8 text-center text-sm text-ink-soft">{labels.loading}</p>}
        {doc && width > 0 && (
          <div className="mx-auto flex flex-col items-center gap-3" style={{ width: `${zoom * 100}%` }}>
            {Array.from({ length: doc.numPages }, (_, i) => (
              <PdfPage key={i} doc={doc} n={i + 1} width={Math.max(200, (width - 16) * zoom)} />
            ))}
          </div>
        )}
      </div>
      {doc && (
        <div className="flex items-center justify-between gap-3 border-t border-line bg-surface px-4 py-2 text-sm" dir="ltr">
          <span className="tabular-nums text-ink-soft">{labels.page.replace("{n}", String(current)).replace("{total}", String(doc.numPages))}</span>
          <div className="flex gap-2">
            <button type="button" onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(1)))} className="grid size-9 place-items-center rounded-full border border-line text-lg">−</button>
            <button type="button" onClick={() => setZoom(1)} className="rounded-full border border-line px-3 text-xs tabular-nums">{Math.round(zoom * 100)}%</button>
            <button type="button" onClick={() => setZoom((z) => Math.min(3, +(z + 0.2).toFixed(1)))} className="grid size-9 place-items-center rounded-full border border-line text-lg">+</button>
          </div>
        </div>
      )}
    </div>
  );
}

/** One page, drawn only when it scrolls near the screen (long books stay light). */
function PdfPage({ doc, n, width }: { doc: PDFDocumentProxy; n: number; width: number }) {
  const holder = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(n <= 2);
  const [ratio, setRatio] = useState(1.414);

  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setVisible(true), { rootMargin: "800px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    let render: { cancel: () => void; promise: Promise<void> } | null = null;
    void doc.getPage(n).then((page) => {
      if (cancelled || !canvas.current) return;
      const base = page.getViewport({ scale: 1 });
      setRatio(base.height / base.width);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const viewport = page.getViewport({ scale: (width / base.width) * dpr });
      const c = canvas.current;
      c.width = Math.floor(viewport.width);
      c.height = Math.floor(viewport.height);
      const ctx = c.getContext("2d");
      if (!ctx) return;
      render = page.render({ canvasContext: ctx, viewport });
      render.promise.catch(() => {});
    });
    return () => {
      cancelled = true;
      render?.cancel();
    };
  }, [visible, doc, n, width]);

  return (
    <div ref={holder} data-page={n} className="overflow-hidden rounded-md bg-white shadow-soft" style={{ width, height: width * ratio }} onContextMenu={(e) => e.preventDefault()}>
      <canvas ref={canvas} className="block size-full" />
    </div>
  );
}
