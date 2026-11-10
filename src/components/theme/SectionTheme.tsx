"use client";

import { usePathname } from "next/navigation";
import { useCallback, useState, type CSSProperties, type ReactNode } from "react";
import { MUSIC_PALETTES, nextPalette, paletteVars } from "@/lib/music/palettes";

/** Stable first pick per page (same on server and client, so no hydration flash). */
export function pathPalette(path: string): number {
  let h = 0;
  for (const ch of path) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % MUSIC_PALETTES.length;
}

/**
 * The music section's pastel palette, re-rolled on every page change: a random set (never the one just shown).
 * Returns the palette index; the first page starts on a stable pick from its path.
 */
export function useRoutePalette(enabled = true): [number, (fn: (p: number) => number) => void] {
  const path = usePathname();
  const [state, setState] = useState(() => ({ path, i: pathPalette(path) }));
  if (enabled && state.path !== path) setState((s) => ({ path, i: nextPalette(s.i) }));
  const set = useCallback((fn: (p: number) => number) => setState((s) => ({ ...s, i: fn(s.i) })), []);
  return [state.i, set];
}

/** Wraps a HaruKorea section so its colours come from a random pastel palette, like Music (CSS vars --mu-*). */
export function SectionTheme({ children }: { children: ReactNode }) {
  const [i] = useRoutePalette();
  return (
    <div className="music-theme" style={paletteVars(i) as CSSProperties}>
      {children}
    </div>
  );
}
