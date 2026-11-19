"use client";

import { useRef, useState, type PointerEvent } from "react";
import type { Pt, Stroke } from "@/lib/practice/hangul";

const TOLERANCE = 17; // in the 100×100 letter box
const pathOf = (s: Stroke) => s.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Points a stroke has to pass through, in order: its corners (a long curve is sampled). */
function checkpoints(stroke: Stroke): Pt[] {
  if (stroke.length <= 4) return stroke;
  return stroke.filter((_, i) => i % 6 === 0 || i === stroke.length - 1);
}

/** Whether a drawn line follows the stroke: starts at its start, passes its corners in order, ends at its end. */
function matches(drawn: Pt[], stroke: Stroke): boolean {
  if (drawn.length < 2) return false;
  const marks = checkpoints(stroke);
  if (dist(drawn[0], marks[0]) > TOLERANCE + 3 || dist(drawn[drawn.length - 1], marks[marks.length - 1]) > TOLERANCE + 3) return false;
  let from = 0;
  for (const mark of marks) {
    let best = -1;
    for (let i = from; i < drawn.length; i++) if (dist(drawn[i], mark) <= TOLERANCE) { best = i; break; }
    if (best < 0) return false;
    from = best;
  }
  return true;
}

/** An arrowhead at the end of a stroke, pointing the way it is drawn. */
function arrow(stroke: Stroke) {
  const [x2, y2] = stroke[stroke.length - 1];
  const [x1, y1] = stroke[stroke.length - 2];
  const a = Math.atan2(y2 - y1, x2 - x1);
  const p = (d: number, s: number): string => `${x2 - Math.cos(a + s) * d} ${y2 - Math.sin(a + s) * d}`;
  return `M${p(7, 0.5)} L${x2} ${y2} L${p(7, -0.5)}`;
}

/**
 * Tracing a letter stroke by stroke: the next stroke is shown dashed with a green start dot and an arrow; a line
 * drawn along it (in order and direction) turns it solid. `onDone` fires after the last stroke; `onMiss` on a
 * wrong line. Below, the writing guide shows the letter growing one stroke at a time.
 */
export function StrokeWriter({ strokes, letter, guideLabel, onDone, onMiss, guide = true }: { strokes: Stroke[]; letter: string; guideLabel: string; onDone: () => void; onMiss: () => void; /** false: from memory — no faint letter, no next-stroke hint, no step guide (order and direction still count). */ guide?: boolean }) {
  const box = useRef<SVGSVGElement>(null);
  const [done, setDone] = useState(0);
  const [drawing, setDrawing] = useState<Pt[] | null>(null);
  const [miss, setMiss] = useState(false);
  const current = strokes[done];

  function toBox(e: PointerEvent<SVGSVGElement>): Pt {
    const r = box.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100];
  }

  function down(e: PointerEvent<SVGSVGElement>) {
    if (!current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setMiss(false);
    setDrawing([toBox(e)]);
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    if (drawing) setDrawing([...drawing, toBox(e)]);
  }
  function up() {
    if (!drawing || !current) return;
    if (matches(drawing, current)) {
      const next = done + 1;
      setDone(next);
      if (next === strokes.length) onDone();
    } else {
      setMiss(true);
      onMiss();
    }
    setDrawing(null);
  }

  return (
    <div>
      <div className="relative mx-auto aspect-square w-full max-w-[300px] rounded-[28px] bg-gradient-to-br from-white to-(--mu-d) p-5 shadow-[0_20px_40px_-18px_color-mix(in_srgb,var(--mu-t)_80%,transparent)]">
        {/* The finished letter, top corner, like a flash card. */}
        {guide && <span lang="ko" className="absolute -top-4 -start-4 grid size-16 place-items-center rounded-2xl border border-(--mu-d) bg-gradient-to-b from-white to-[#e5d6ff] text-[34px] font-black text-[#5b2db5] shadow-lg">
          {letter}
        </span>}
        <svg
          ref={box}
          viewBox="0 0 100 100"
          className="size-full touch-none select-none"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={() => setDrawing(null)}
          role="img"
          aria-label={letter}
        >
          <rect x="1" y="1" width="98" height="98" rx="6" fill="none" stroke="var(--mu-c)" strokeDasharray="2 3" strokeWidth="0.6" />
          <path d="M50 1V99M1 50H99" stroke="var(--mu-d)" strokeDasharray="2 3" strokeWidth="0.5" />
          {guide && strokes.map((s, i) => (
            <path key={`g${i}`} d={pathOf(s)} fill="none" stroke="var(--mu-d)" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
          ))}
          {strokes.slice(0, done).map((s, i) => (
            <path key={`d${i}`} d={pathOf(s)} fill="none" stroke="var(--mu-t)" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
          ))}
          {current && guide && (
            <g>
              <path d={pathOf(current)} fill="none" stroke={miss ? "#f87171" : "var(--mu-b)"} strokeWidth="2.2" strokeDasharray="4 3" strokeLinecap="round" />
              <path d={arrow(current)} fill="none" stroke={miss ? "#f87171" : "var(--mu-t)"} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx={current[0][0]} cy={current[0][1]} r="4.5" fill="#22c55e" stroke="white" strokeWidth="1.5" />
            </g>
          )}
          {drawing && <path d={pathOf(drawing)} fill="none" stroke="var(--mu-t)" strokeOpacity="0.75" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />}
        </svg>
      </div>

      {guide && <div className="mt-5 rounded-3xl border border-(--mu-d) bg-(--mu-e) px-3 py-3">
        <p className="text-center text-[13px] font-bold text-ink-soft">{guideLabel}</p>
        <ol className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5" dir="ltr">
          {strokes.map((_, n) => (
            <li key={n} className="flex items-center gap-2">
              {n > 0 && <span className="text-ink-faint">›</span>}
              <svg viewBox="0 0 100 100" className={`${strokes.length > 4 ? "size-10" : "size-14"} rounded-xl p-1.5 ${n < done ? "bg-white" : "bg-(--mu-d)"}`} aria-hidden="true">
                {strokes.slice(0, n + 1).map((s, i) => (
                  <path key={i} d={pathOf(s)} fill="none" stroke={i === n ? "var(--mu-t)" : "var(--mu-c)"} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
                ))}
              </svg>
            </li>
          ))}
        </ol>
      </div>}
    </div>
  );
}
