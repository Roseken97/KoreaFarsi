import type { LyricLine } from "./types";

/**
 * Lyrics as the admin types them, one line each: `[01:23.45] 한국어 가사 | ترجمه فارسی`.
 * The timestamp is optional (lines without one aren't synced); the Persian part after `|` is optional.
 */
export function parseLyrics(text: string): LyricLine[] {
  const lines: LyricLine[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(/^\[(\d{1,2}):(\d{1,2}(?:[.,]\d{1,3})?)\]\s*(.*)$/);
    const t = m ? Number(m[1]) * 60 + Number(m[2].replace(",", ".")) : null;
    const rest = m ? m[3] : line;
    const [ko, ...fa] = rest.split("|");
    if (!ko.trim() && !fa.join("|").trim()) continue;
    lines.push({ t: t !== null && Number.isFinite(t) ? Math.round(t * 100) / 100 : null, ko: ko.trim(), fa: fa.join("|").trim() });
  }
  return lines.slice(0, 400);
}

const pad = (n: number) => String(n).padStart(2, "0");

/** The admin text form of stored lyrics (inverse of parseLyrics). */
export function formatLyrics(lines: LyricLine[]): string {
  return lines
    .map((l) => {
      const stamp = l.t === null ? "" : `[${pad(Math.floor(l.t / 60))}:${pad(Math.floor(l.t % 60))}.${pad(Math.round((l.t % 1) * 100) % 100)}] `;
      return `${stamp}${l.ko}${l.fa ? ` | ${l.fa}` : ""}`;
    })
    .join("\n");
}

/** Index of the line being sung at `time`, or -1 before the first timed line / when nothing is timed. */
export function activeLine(lines: LyricLine[], time: number): number {
  let idx = -1;
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].t;
    if (t === null) continue;
    if (t <= time + 0.15) idx = i;
    else break;
  }
  return idx;
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  return `${pad(Math.floor(seconds / 60))}:${pad(Math.floor(seconds % 60))}`;
}
