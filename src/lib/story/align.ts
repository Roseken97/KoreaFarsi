/** One recognised word with its start time in seconds (speech-to-text output). */
export type TimedWord = { text: string; start: number };

/** Letters and digits only, lower-cased: punctuation, spacing and quotes don't take part in matching. */
export function normalizeForMatch(s: string): string {
  return s.replace(/[\s\p{P}\p{S}]/gu, "").toLowerCase();
}

/**
 * Finds the time each text line starts at, by matching the line's opening letters against the recognised words in
 * order. Lines that can't be found are filled in between their neighbours, so every line ends up with a time.
 */
export function alignLines(lines: string[], words: TimedWord[], duration: number): number[] {
  // One long string of the recognised letters, each remembering when its word started.
  let joined = "";
  const starts: number[] = [];
  for (const w of words) {
    const n = normalizeForMatch(w.text);
    for (let k = 0; k < n.length; k++) {
      joined += n[k];
      starts.push(w.start);
    }
  }

  const found: (number | null)[] = [];
  let cursor = 0;
  for (const line of lines) {
    const n = normalizeForMatch(line);
    if (!n) {
      found.push(null);
      continue;
    }
    // Match the first few letters: recognition is rarely exact on the whole line.
    let at = -1;
    for (const len of [Math.min(6, n.length), Math.min(3, n.length)]) {
      at = joined.indexOf(n.slice(0, len), cursor);
      if (at >= 0) break;
    }
    if (at < 0) {
      found.push(null);
      continue;
    }
    found.push(starts[at]);
    cursor = at + n.length;
  }
  return fillGaps(found, duration);
}

/** Lines without a match take the time between the nearest matched lines (or the ends of the narration). */
export function fillGaps(times: (number | null)[], duration: number): number[] {
  const out = times.map((t) => (t === null ? NaN : t));
  for (let i = 0; i < out.length; i++) {
    if (!Number.isNaN(out[i])) continue;
    let a = i - 1;
    while (a >= 0 && Number.isNaN(out[a])) a--;
    let b = i + 1;
    while (b < out.length && Number.isNaN(times[b] as number | null)) b++;
    const from = a >= 0 ? out[a] : 0;
    const to = b < out.length ? (times[b] as number) : duration || from + 3;
    const steps = b - a;
    out[i] = from + ((to - from) * (i - a)) / Math.max(1, steps);
  }
  return out.map((t) => Math.round(t * 100) / 100);
}
