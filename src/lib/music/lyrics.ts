import type { LyricLine } from "./types";

const STAMP = /\[(\d{1,3}):(\d{1,2}(?:[.:,]\d{1,3})?)\]/g;
const META = /^\[(ar|ti|al|au|by|re|ve|length|offset|la|#)\s*:[^\]]*\]\s*$/i;

/**
 * Lyrics as the admin types or uploads them: standard LRC, one line each, `[01:23.45] 한국어 가사 | ترجمه فارسی`.
 * The timestamp is optional (untimed lines aren't synced); the Persian part after `|` is optional.
 * Also handles real-world .lrc files: header tags ([ar:], [ti:], [offset:]…), several timestamps on one line
 * (a repeated chorus), and word-level `<mm:ss.xx>` stamps (dropped).
 */
export function parseLyrics(text: string): LyricLine[] {
  const offsetTag = text.match(/^\[offset:\s*([+-]?\d+)\s*\]/im);
  const offset = offsetTag ? Number(offsetTag[1]) / 1000 : 0;
  const lines: (LyricLine & { order: number })[] = [];
  let order = 0;
  for (const raw of text.replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || META.test(line)) continue;
    const stamps: number[] = [];
    let rest = line;
    for (;;) {
      const m = rest.match(/^\[(\d{1,3}):(\d{1,2}(?:[.:,]\d{1,3})?)\]\s*/);
      if (!m) break;
      const secs = Number(m[1]) * 60 + Number(m[2].replace(/[:,]/, "."));
      if (Number.isFinite(secs)) stamps.push(Math.max(0, Math.round((secs - offset) * 100) / 100));
      rest = rest.slice(m[0].length);
    }
    rest = rest.replace(/<\d{1,3}:\d{1,2}(?:[.:,]\d{1,3})?>/g, "").replace(STAMP, "").trim();
    const [ko, ...fa] = rest.split("|");
    if (!ko.trim() && !fa.join("|").trim()) continue;
    for (const t of stamps.length ? stamps : [null]) lines.push({ t, ko: ko.trim(), fa: fa.join("|").trim(), order: order++ });
  }
  // A line with several timestamps belongs at each of them: put timed lines in time order.
  if (lines.length && lines.every((l) => l.t !== null)) lines.sort((x, y) => (x.t as number) - (y.t as number) || x.order - y.order);
  return lines.slice(0, 600).map(({ t, ko, fa }) => ({ t, ko, fa }));
}

/**
 * Puts a translation file's lines under the matching Korean lines: by timestamp when both are timed
 * (nearest line within 1 s), otherwise line by line in order.
 */
export function mergeTranslation(base: LyricLine[], translation: LyricLine[]): LyricLine[] {
  const timed = base.some((l) => l.t !== null) && translation.some((l) => l.t !== null);
  return base.map((line, i) => {
    let match: LyricLine | undefined;
    if (timed && line.t !== null) {
      let best = Infinity;
      for (const tr of translation) {
        if (tr.t === null) continue;
        const d = Math.abs(tr.t - line.t);
        if (d < best && d <= 1) {
          best = d;
          match = tr;
        }
      }
    } else match = translation[i];
    const fa = match ? [match.ko, match.fa].filter(Boolean).join(" ") : "";
    return fa ? { ...line, fa } : line;
  });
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
