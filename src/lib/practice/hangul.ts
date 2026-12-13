/**
 * Hangul letters for the practice lessons: how each one sounds (a Persian approximation and the romanization),
 * the syllable a speaker reads it as, and its strokes in writing order.
 *
 * Strokes are drawn in a 100×100 box, each a polyline from where the pen starts to where it lifts, so the
 * writing exercise can check the order and the direction of every stroke. The Persian sounds are teaching
 * approximations — edit them here and every exercise follows.
 */

export type Pt = [number, number];
export type Stroke = Pt[];

export type Letter = {
  /** The jamo itself, e.g. "ㅏ". */
  char: string;
  kind: "vowel" | "consonant";
  /** Revised Romanization, shown in brackets: [a]. */
  roman: string;
  /** Persian approximation of the sound, used as the answer in "pick the sound" questions. */
  fa: string;
  /** What the text-to-speech engine reads: the vowel with silent ㅇ, or the consonant with ㅏ. */
  say: string;
  strokes: Stroke[];
};

/** A circle as a stroke, starting at the top and going counter-clockwise, as ㅇ is written. */
function circle(cx: number, cy: number, r: number): Stroke {
  const pts: Stroke = [];
  for (let i = 0; i <= 24; i++) {
    const a = -Math.PI / 2 - (i / 24) * Math.PI * 2;
    pts.push([Math.round((cx + Math.cos(a) * r) * 10) / 10, Math.round((cy + Math.sin(a) * r) * 10) / 10]);
  }
  return pts;
}

/** Moves and squeezes a letter's strokes into part of the box (for double consonants). */
function fit(strokes: Stroke[], x0: number, x1: number): Stroke[] {
  return strokes.map((s) => s.map(([x, y]) => [x0 + (x / 100) * (x1 - x0), y] as Pt));
}

const V = (char: string, roman: string, fa: string, say: string, strokes: Stroke[]): Letter => ({ char, kind: "vowel", roman, fa, say, strokes });
const C = (char: string, roman: string, fa: string, say: string, strokes: Stroke[]): Letter => ({ char, kind: "consonant", roman, fa, say, strokes });

const G: Stroke[] = [[[20, 20], [75, 20], [75, 85]]];
const S: Stroke[] = [[[52, 18], [20, 85]], [[44, 46], [82, 85]]];
const D: Stroke[] = [[[20, 20], [80, 20]], [[20, 20], [20, 80], [84, 80]]];
const B: Stroke[] = [[[25, 15], [25, 85]], [[75, 15], [75, 85]], [[25, 50], [75, 50]], [[25, 85], [75, 85]]];
const J: Stroke[] = [[[20, 20], [80, 20]], [[56, 20], [20, 85]], [[47, 50], [82, 85]]];

export const LETTERS: Record<string, Letter> = Object.fromEntries(
  [
    // Simple vowels
    V("ㅏ", "a", "آ", "아", [[[40, 10], [40, 90]], [[40, 50], [66, 50]]]),
    V("ㅓ", "eo", "اُ (باز)", "어", [[[34, 50], [60, 50]], [[60, 10], [60, 90]]]),
    V("ㅗ", "o", "اُ", "오", [[[50, 34], [50, 62]], [[15, 62], [85, 62]]]),
    V("ㅜ", "u", "او", "우", [[[15, 40], [85, 40]], [[50, 40], [50, 70]]]),
    V("ㅡ", "eu", "اِ (بسته)", "으", [[[15, 50], [85, 50]]]),
    V("ㅣ", "i", "ای", "이", [[[50, 10], [50, 90]]]),
    // Combined vowels
    V("ㅑ", "ya", "یا", "야", [[[38, 10], [38, 90]], [[38, 37], [64, 37]], [[38, 63], [64, 63]]]),
    V("ㅕ", "yeo", "یُ (باز)", "여", [[[32, 37], [60, 37]], [[32, 63], [60, 63]], [[60, 10], [60, 90]]]),
    V("ㅛ", "yo", "یُ", "요", [[[38, 34], [38, 62]], [[62, 34], [62, 62]], [[15, 62], [85, 62]]]),
    V("ㅠ", "yu", "یو", "유", [[[15, 40], [85, 40]], [[38, 40], [38, 70]], [[62, 40], [62, 70]]]),
    V("ㅐ", "ae", "اِ", "애", [[[32, 10], [32, 90]], [[32, 50], [54, 50]], [[60, 10], [60, 90]]]),
    V("ㅔ", "e", "اِ", "에", [[[26, 50], [48, 50]], [[48, 10], [48, 90]], [[66, 10], [66, 90]]]),
    V("ㅒ", "yae", "یِ", "얘", [[[32, 10], [32, 90]], [[32, 37], [54, 37]], [[32, 63], [54, 63]], [[66, 10], [66, 90]]]),
    V("ㅖ", "ye", "یِ", "예", [[[26, 50], [48, 50]], [[48, 37], [48, 10], [48, 90]], [[66, 37], [66, 10], [66, 90]]]),
    V("ㅘ", "wa", "وا", "와", [[[50, 34], [50, 62]], [[15, 62], [85, 62]], [[40, 10], [40, 90]], [[40, 50], [66, 50]]]),
    V("ㅙ", "wae", "وِه", "왜", [[[50, 34], [50, 62]], [[15, 62], [85, 62]], [[32, 10], [32, 90]], [[32, 50], [54, 50]], [[66, 10], [66, 90]]]),
    V("ㅚ", "oe", "وِه", "외", [[[50, 34], [50, 62]], [[15, 62], [85, 62]], [[50, 10], [50, 90]]]),
    V("ㅝ", "wo", "وُ", "워", [[[34, 50], [60, 50]], [[60, 10], [60, 90]], [[15, 40], [85, 40]], [[50, 40], [50, 70]]]),
    V("ㅞ", "we", "وِه", "웨", [[[34, 50], [60, 50]], [[60, 10], [60, 90]], [[26, 50], [48, 50]], [[48, 10], [48, 90]], [[66, 10], [66, 90]]]),
    V("ㅟ", "wi", "وی", "위", [[[15, 40], [85, 40]], [[50, 40], [50, 70]], [[50, 10], [50, 90]]]),
    V("ㅢ", "ui", "اوی/ای", "의", [[[15, 50], [85, 50]], [[50, 10], [50, 90]]]),
    // Basic consonants
    C("ㄱ", "g/k", "گ", "가", G),
    C("ㄴ", "n", "ن", "나", [[[25, 15], [25, 80], [85, 80]]]),
    C("ㄷ", "d/t", "د", "다", D),
    C("ㄹ", "r/l", "ر / ل", "라", [[[20, 15], [78, 15], [78, 48]], [[20, 48], [78, 48]], [[20, 48], [20, 85], [82, 85]]]),
    C("ㅁ", "m", "م", "마", [[[20, 20], [20, 80]], [[20, 20], [80, 20], [80, 80]], [[20, 80], [80, 80]]]),
    C("ㅂ", "b/p", "ب", "바", B),
    C("ㅅ", "s", "س", "사", S),
    C("ㅇ", "-/ng", "بی‌صدا / نگ", "아", [circle(50, 52, 30)]),
    C("ㅈ", "j", "ج", "자", J),
    C("ㅊ", "ch", "چ", "차", [[[46, 6], [56, 14]], ...J.map((s) => s.map(([x, y]) => [x, 22 + y * 0.78] as Pt))]),
    C("ㅋ", "k", "ک", "카", [...G, [[20, 52], [75, 52]]]),
    C("ㅌ", "t", "ت", "타", [[[20, 15], [80, 15]], [[20, 48], [78, 48]], [[20, 15], [20, 85], [84, 85]]]),
    C("ㅍ", "p", "پ", "파", [[[15, 18], [85, 18]], [[35, 18], [35, 80]], [[65, 18], [65, 80]], [[15, 80], [85, 80]]]),
    C("ㅎ", "h", "ه", "하", [[[44, 6], [56, 14]], [[20, 26], [80, 26]], circle(50, 62, 20)]),
    // Double consonants
    C("ㄲ", "kk", "گّ (سفت)", "까", [...fit(G, 4, 50), ...fit(G, 52, 98)]),
    C("ㄸ", "tt", "دّ (سفت)", "따", [...fit(D, 4, 50), ...fit(D, 52, 98)]),
    C("ㅃ", "pp", "بّ (سفت)", "빠", [...fit(B, 4, 50), ...fit(B, 52, 98)]),
    C("ㅆ", "ss", "سّ (سفت)", "싸", [...fit(S, 4, 50), ...fit(S, 52, 98)]),
    C("ㅉ", "jj", "جّ (سفت)", "짜", [...fit(J, 4, 50), ...fit(J, 52, 98)]),
  ].map((l) => [l.char, l]),
);

/** Hangul syllable from a leading consonant and a vowel (no final consonant). */
export function syllable(initial: string, vowel: string): string {
  const L = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ".indexOf(initial);
  const V = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ".indexOf(vowel);
  if (L < 0 || V < 0) return initial + vowel;
  return String.fromCharCode(0xac00 + (L * 21 + V) * 28);
}
