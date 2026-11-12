"use client";

/**
 * Downloads a PDF (book, lesson file, resource) with KoreaFarsi credited on it: a short credit page first, a source
 * line at the bottom of every page and the brand in the file's details. Done in the browser, so large books don't hit
 * the server's response size limit and no second copy is stored.
 */
const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://koreafarsi.ir").replace(/^https?:\/\//, "").replace(/\/$/, "");
const BRAND = "KoreaFarsi";
const SOURCE = `Source: ${BRAND} · ${SITE}`;

/** File name without characters that break downloads. */
const safeName = (s: string) => s.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "file";

export async function downloadBrandedPdf(url: string, title: string): Promise<boolean> {
  try {
    const [{ PDFDocument, StandardFonts, rgb }, res] = await Promise.all([import("pdf-lib"), fetch(url)]);
    if (!res.ok) return false;
    const pdf = await PDFDocument.load(await res.arrayBuffer(), { ignoreEncryption: true });
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

    // the source line on every page
    for (const page of pdf.getPages()) {
      const { width } = page.getSize();
      const size = Math.max(6, Math.min(9, width / 70));
      const w = font.widthOfTextAtSize(SOURCE, size);
      page.drawRectangle({ x: (width - w) / 2 - 6, y: 4, width: w + 12, height: size + 6, color: rgb(1, 1, 1), opacity: 0.75 });
      page.drawText(SOURCE, { x: (width - w) / 2, y: 7, size, font, color: rgb(0.32, 0.27, 0.45) });
    }

    // a credit page in front, the size of the first page
    const first = pdf.getPages()[0];
    const { width, height } = first ? first.getSize() : { width: 595, height: 842 };
    const credit = pdf.insertPage(0, [width, height]);
    credit.drawRectangle({ x: 0, y: 0, width, height, color: rgb(0.98, 0.96, 0.99) });
    try {
      const logo = await fetch("/brand/logo-512.png").then((r) => (r.ok ? r.arrayBuffer() : null));
      if (logo) {
        const img = await pdf.embedPng(logo);
        const s = Math.min(width, height) * 0.22;
        credit.drawImage(img, { x: (width - s) / 2, y: height * 0.58, width: s, height: s });
      }
    } catch {
      /* the credit page still works without the logo */
    }
    const center = (text: string, y: number, size: number, f = font, color = rgb(0.17, 0.14, 0.3)) =>
      credit.drawText(text, { x: (width - f.widthOfTextAtSize(text, size)) / 2, y, size, font: f, color });
    const unit = Math.min(width, height) / 30;
    center(BRAND, height * 0.5, unit * 1.9, bold);
    center("Korean learning for Persian speakers", height * 0.5 - unit * 1.6, unit * 0.75);
    center(SITE, height * 0.5 - unit * 2.8, unit * 0.75, bold, rgb(0.42, 0.31, 0.84));
    center("This file comes from KoreaFarsi. When you share it,", height * 0.3, unit * 0.6, font, rgb(0.35, 0.33, 0.45));
    center(`please keep this page and credit the source: ${SITE}`, height * 0.3 - unit * 0.95, unit * 0.6, font, rgb(0.35, 0.33, 0.45));
    center(`© ${new Date().getFullYear()} ${BRAND}. All rights reserved.`, height * 0.12, unit * 0.5, font, rgb(0.5, 0.48, 0.58));

    pdf.setTitle(`${title} — ${BRAND}`);
    pdf.setAuthor(BRAND);
    pdf.setSubject(SOURCE);
    pdf.setCreator(`${BRAND} (${SITE})`);
    pdf.setProducer(BRAND);
    pdf.setKeywords([BRAND, SITE]);

    const bytes = await pdf.save();
    const blob = new Blob([bytes as BlobPart], { type: "application/pdf" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${BRAND} - ${safeName(title)}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
    return true;
  } catch {
    return false;
  }
}
