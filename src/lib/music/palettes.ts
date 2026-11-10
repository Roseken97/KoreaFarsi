/**
 * Pastel colour sets for the music section (app palette: blush, lavender, mint, peach, periwinkle, butter, coral).
 * Each new song picks one at random; the player, halo, lyrics and buttons read them as CSS variables:
 * a = accent, b = lighter accent, c = soft, d = softer, e = background tint, t = accent text.
 */
export type MusicPalette = { name: string; a: string; b: string; c: string; d: string; e: string; t: string };

export const MUSIC_PALETTES: MusicPalette[] = [
  { name: "blush", a: "#ec4f9c", b: "#ff8cc4", c: "#ffc2dc", d: "#ffe3ef", e: "#fdf1f7", t: "#d23f88" },
  { name: "lavender", a: "#9466e6", b: "#bd9cfa", c: "#d8c7fc", d: "#ece4ff", e: "#f6f2ff", t: "#7a4dcc" },
  { name: "mint", a: "#26a98c", b: "#6fd3b9", c: "#aaeedd", d: "#dcf8f0", e: "#effcf8", t: "#16876e" },
  { name: "peach", a: "#ee7a52", b: "#f9a684", c: "#fccdb4", d: "#ffeadf", e: "#fff5ef", t: "#cc5e3a" },
  { name: "periwinkle", a: "#5b7fe6", b: "#8ea9f5", c: "#bfd0fa", d: "#e2e9ff", e: "#f2f5ff", t: "#4466cc" },
  { name: "butter", a: "#d9a21f", b: "#f2c75a", c: "#f8de99", d: "#fff3d2", e: "#fffaec", t: "#a97a0e" },
  { name: "coral", a: "#e85d78", b: "#f798a8", c: "#fbc6cf", d: "#ffe6ea", e: "#fff4f6", t: "#c4445f" },
];

/** A random palette index, never the same as `previous`. */
export function nextPalette(previous: number): number {
  const n = MUSIC_PALETTES.length;
  const step = 1 + Math.floor(Math.random() * (n - 1));
  return (previous + step) % n;
}

export function paletteVars(i: number): Record<string, string> {
  const p = MUSIC_PALETTES[i] ?? MUSIC_PALETTES[0];
  return { "--mu-a": p.a, "--mu-b": p.b, "--mu-c": p.c, "--mu-d": p.d, "--mu-e": p.e, "--mu-t": p.t };
}
