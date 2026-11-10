"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { envelopeAt } from "@/lib/music/envelope";
import { useMusic } from "./MusicProvider";

/**
 * A glowing gradient ring around a round picture (the learner's avatar, a song's cover). While music plays it turns,
 * faster on loud passages, and swells and glows with the beat; paused, it rests. The beat comes from the song's
 * analysed curve (lib/music/envelope); until that's ready, or if a file can't be analysed, it breathes at a steady
 * tempo instead. Values are written straight to CSS variables every frame, so React doesn't re-render.
 */
export function RhythmHalo({ size, ring = 4, gap = 3, children, className = "" }: { size: number; ring?: number; gap?: number; children: ReactNode; className?: string }) {
  const { playing, envelope, getAudio } = useMusic();
  const ref = useRef<HTMLDivElement>(null);
  const state = useRef({ angle: 0, level: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = state.current;
      const t = getAudio()?.currentTime ?? 0;
      const target = !playing ? 0 : envelope ? envelopeAt(envelope, t) : 0.3 + 0.3 * Math.pow(Math.max(0, Math.sin(t * Math.PI * 2)), 4);
      st.level += (target - st.level) * (target > st.level ? 0.45 : 0.1); // quick attack, soft release
      if (playing && !reduce) st.angle = (st.angle + dt * (36 + 260 * st.level)) % 360;
      el.style.setProperty("--lvl", st.level.toFixed(3));
      el.style.setProperty("--rot", `${st.angle.toFixed(1)}deg`);
      if (playing || st.level > 0.002) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, envelope, getAudio]);

  const outer = size + (ring + gap) * 2;
  const vars = { "--lvl": 0, "--rot": "0deg", width: outer, height: outer } as CSSProperties;
  const mask = `radial-gradient(farthest-side, transparent calc(100% - ${ring}px), #000 calc(100% - ${ring}px + 0.5px))`;
  return (
    <div ref={ref} className={`relative grid shrink-0 place-items-center ${className}`} style={vars}>
      {/* glow that breathes with the beat */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-[18%] rounded-full blur-xl"
        style={{ background: "radial-gradient(circle, rgba(255,95,168,0.55), rgba(180,140,255,0.25) 45%, transparent 70%)", opacity: "calc(0.25 + var(--lvl) * 0.75)", transform: "scale(calc(0.85 + var(--lvl) * 0.3))" }}
      />
      {/* the turning ring */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full"
        style={{
          background: "conic-gradient(#ff4f9c, #ffb3d6, #b48cff, #ffffff, #ff8cc4, #8f7cff, #ff4f9c)",
          WebkitMask: mask,
          mask,
          transform: "rotate(var(--rot)) scale(calc(1 + var(--lvl) * 0.07))",
          filter: "drop-shadow(0 0 calc(var(--lvl) * 10px) rgba(255,95,168,0.9))",
        }}
      />
      {/* a spark riding the ring */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ transform: "rotate(calc(var(--rot) * 1.6))" }}>
        <span className="absolute top-0 left-1/2 -translate-x-1/2 rounded-full bg-white shadow-[0_0_8px_3px_rgba(255,140,200,0.9)]" style={{ width: ring + 2, height: ring + 2, opacity: "calc(0.3 + var(--lvl))" }} />
      </span>
      <div className="relative overflow-hidden rounded-full bg-white" style={{ width: size, height: size }}>
        {children}
      </div>
    </div>
  );
}
