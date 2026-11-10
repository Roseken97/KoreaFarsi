"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { envelopeAt } from "@/lib/music/envelope";
import { useMusic } from "./MusicProvider";

/**
 * Runs `onFrame` every animation frame while music plays (and a moment after it stops, to settle), with the
 * song's current beat level 0–1. The level comes from the analysed curve (lib/music/envelope); until that is
 * ready, or if a file can't be analysed, a steady pulse stands in. Callers write to the DOM directly, so
 * nothing re-renders per frame.
 */
function useRhythm(onFrame: (f: { dt: number; level: number }) => void) {
  const { playing, envelope, getAudio } = useMusic();
  const cb = useRef(onFrame);
  useEffect(() => {
    cb.current = onFrame;
  });
  const level = useRef(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = getAudio()?.currentTime ?? 0;
      const target = !playing ? 0 : envelope ? envelopeAt(envelope, t) : 0.3 + 0.3 * Math.pow(Math.max(0, Math.sin(t * Math.PI * 2)), 4);
      level.current += (target - level.current) * (target > level.current ? 0.45 : 0.08); // quick attack, soft release
      cb.current({ dt: playing ? dt : dt * level.current * 2, level: level.current });
      if (playing || level.current > 0.003) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, envelope, getAudio]);
}

/** Closed smooth curve through points (Catmull-Rom as cubic Béziers). */
function smoothPath(pts: [number, number][]) {
  const n = pts.length;
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return `${d}Z`;
}

/* Three translucent petals (reference): different lobes, speeds and offsets, so they drift against each other. */
const BLOBS = [
  { base: 84, amp: 0.13, lobes: 3, speed: 0.55, p0: 0.3, fill: "a", dx: -4, dy: 2 },
  { base: 88, amp: 0.11, lobes: 4, speed: -0.4, p0: 2.1, fill: "b", dx: 5, dy: -3 },
  { base: 80, amp: 0.09, lobes: 5, speed: 0.75, p0: 4.2, fill: "c", dx: 0, dy: 4 },
];
const POINTS = 14;

function blobPath(b: (typeof BLOBS)[number], phase: number, level: number) {
  const pts: [number, number][] = [];
  for (let i = 0; i < POINTS; i++) {
    const a = (i / POINTS) * Math.PI * 2;
    const wave = Math.sin(b.lobes * a + phase * b.speed + b.p0) * 0.6 + Math.sin((b.lobes + 2) * a - phase * b.speed * 1.3 + b.p0) * 0.4;
    const kick = level * 0.14 * (0.55 + 0.45 * Math.sin(3 * a + phase * 0.8 + b.p0));
    const r = b.base * (1 + b.amp * wave + kick);
    pts.push([b.dx + Math.cos(a) * r, b.dy + Math.sin(a) * r]);
  }
  return smoothPath(pts);
}

/** Soft pink petals behind a round picture that sway and swell with the song's beat (still while paused). */
export function BlobAura({ size, className = "" }: { size: number; className?: string }) {
  const paths = useRef<(SVGPathElement | null)[]>([]);
  const dots = useRef<SVGGElement>(null);
  const phase = useRef(0);
  // Unique gradient ids per instance, so each one picks up the colours of its own palette.
  const uid = useId().replace(/:/g, "");

  useRhythm(({ dt, level }) => {
    phase.current += dt * (0.5 + 3.2 * level);
    BLOBS.forEach((b, i) => paths.current[i]?.setAttribute("d", blobPath(b, phase.current, level)));
    dots.current?.setAttribute("opacity", (0.45 + level * 0.55).toFixed(2));
    dots.current?.setAttribute("transform", `scale(${(1 + level * 0.06).toFixed(3)})`);
  });

  return (
    <svg viewBox="-100 -100 200 200" width={size} height={size} className={`pointer-events-none ${className}`} aria-hidden="true">
      <defs>
        <radialGradient id={`${uid}-a`} r="0.7">
          <stop offset="0.55" style={{ stopColor: "var(--mu-c)" }} stopOpacity="0.55" />
          <stop offset="1" style={{ stopColor: "var(--mu-d)" }} stopOpacity="0.25" />
        </radialGradient>
        <radialGradient id={`${uid}-b`} r="0.7">
          <stop offset="0.5" style={{ stopColor: "var(--mu-c)" }} stopOpacity="0.45" />
          <stop offset="1" style={{ stopColor: "var(--mu-e)" }} stopOpacity="0.18" />
        </radialGradient>
        <radialGradient id={`${uid}-c`} r="0.7">
          <stop offset="0.6" style={{ stopColor: "var(--mu-b)" }} stopOpacity="0.32" />
          <stop offset="1" style={{ stopColor: "var(--mu-d)" }} stopOpacity="0.1" />
        </radialGradient>
      </defs>
      {BLOBS.map((b, i) => (
        <path key={i} ref={(el) => void (paths.current[i] = el)} d={blobPath(b, 0, 0)} fill={`url(#${uid}-${b.fill})`} />
      ))}
      <g ref={dots} style={{ fill: "var(--mu-b)" }} opacity="0.45">
        {[
          [-80, -62],
          [78, -70],
          [-92, 8],
          [92, 30],
          [-56, 84],
          [58, 80],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 2 ? 2.4 : 3} />
        ))}
      </g>
    </svg>
  );
}

/**
 * The reference's ring: a still, glossy pink circle with a thin grey arc set slightly off-centre,
 * over the moving petals. `aura` sets how far the petals reach beyond the picture.
 */
export function RhythmHalo({ size, ring = 5, aura = 1.55, children, className = "" }: { size: number; ring?: number; aura?: number; children: ReactNode; className?: string }) {
  const box = Math.round(size * aura);
  const outer = size + ring * 2 + 8;
  return (
    <div className={`relative grid shrink-0 place-items-center ${className}`} style={{ width: outer, height: outer }}>
      {/* the petals reach past the ring without taking layout space */}
      <BlobAura size={box} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
      {/* thin grey arc, offset up-left like the reference */}
      <span
        aria-hidden="true"
        className="absolute rounded-full"
        style={{
          width: size + ring * 2 + 8,
          height: size + ring * 2 + 8,
          transform: "translate(-4%, -3%) rotate(-28deg)",
          border: `${Math.max(1, ring * 0.3)}px solid`,
          borderColor: "rgba(120,120,135,0.55) transparent transparent rgba(120,120,135,0.55)",
        }}
      />
      {/* glossy pink ring */}
      <div
        className="relative rounded-full"
        style={{
          padding: ring,
          background: "linear-gradient(150deg,var(--mu-c) 0%,var(--mu-b) 45%,var(--mu-a) 70%,var(--mu-c) 100%)",
          boxShadow: "0 0 18px color-mix(in srgb, var(--mu-a) 35%, transparent), inset 0 0 6px rgba(255,255,255,0.6)",
        }}
      >
        <div className="relative overflow-hidden rounded-full bg-white shadow-[inset_0_0_10px_color-mix(in_srgb,_var(--mu-a)_25%,_transparent)]" style={{ width: size, height: size }}>
          {children}
        </div>
      </div>
    </div>
  );
}
