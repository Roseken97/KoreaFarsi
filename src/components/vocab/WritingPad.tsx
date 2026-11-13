"use client";

import { useEffect, useRef, useState } from "react";
import { I } from "./ui";

type Stroke = { erase: boolean; points: [number, number][] };

/** A square-ruled pad for writing a Korean word by hand over a faint model (reference "نوشتن کلمه"). Not graded. */
export function WritingPad({ word }: { word: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Stroke[]>([]);
  const current = useRef<Stroke | null>(null);
  const [erase, setErase] = useState(false);
  const [guide, setGuide] = useState(true);
  const [, setTick] = useState(0);

  function draw() {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    for (const s of [...strokes.current, ...(current.current ? [current.current] : [])]) {
      ctx.globalCompositeOperation = s.erase ? "destination-out" : "source-over";
      ctx.strokeStyle = "#7c3aed";
      ctx.lineWidth = s.erase ? 26 : 9;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      s.points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
    ctx.globalCompositeOperation = "source-over";
  }

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const r = c.getBoundingClientRect();
    c.width = r.width * dpr;
    c.height = r.height * dpr;
    c.getContext("2d")?.scale(dpr, dpr);
  }, []);

  const pos = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-[3/2] overflow-hidden rounded-[20px] bg-white ring-1 ring-[#e6e1f7]">
        {/* ruled squares, like Korean writing paper */}
        <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,transparent_calc(50%-0.5px),#ddd6fe_calc(50%-0.5px),#ddd6fe_calc(50%+0.5px),transparent_calc(50%+0.5px)),linear-gradient(to_bottom,transparent_calc(50%-0.5px),#ede9fe_calc(50%-0.5px),#ede9fe_calc(50%+0.5px),transparent_calc(50%+0.5px))]" />
        {guide && (
          <span lang="ko" className="pointer-events-none absolute inset-0 grid place-items-center font-display text-[min(30vw,8rem)] font-medium text-[#1e1b4b]/10 select-none">
            {word}
          </span>
        )}
        <canvas
          ref={canvas}
          className="absolute inset-0 size-full touch-none"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            current.current = { erase, points: [pos(e)] };
            draw();
          }}
          onPointerMove={(e) => {
            if (!current.current) return;
            current.current.points.push(pos(e));
            draw();
          }}
          onPointerUp={() => {
            if (current.current) strokes.current.push(current.current);
            current.current = null;
            setTick((t) => t + 1);
          }}
        />
      </div>
      <div className="flex items-center justify-between px-2">
        <Tool on={!erase} label="قلم" onClick={() => setErase(false)}><I.pencil size={20} /></Tool>
        <Tool on={erase} label="پاک‌کن" onClick={() => setErase(true)}><I.eraser size={20} /></Tool>
        <Tool label="برگرداندن" onClick={() => { strokes.current.pop(); draw(); setTick((t) => t + 1); }}><I.undo size={20} /></Tool>
        <Tool on={guide} label="نمایش الگو" onClick={() => setGuide(!guide)}><I.eye size={20} /></Tool>
      </div>
    </div>
  );
}

function Tool({ on = false, label, onClick, children }: { on?: boolean; label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} aria-pressed={on} onClick={onClick} className={`grid size-12 place-items-center rounded-full transition active:scale-90 ${on ? "bg-[#ede9fe] text-[#6d28d9]" : "bg-white text-[#1e1b4b] ring-1 ring-[#ece8fb]"}`}>
      {children}
    </button>
  );
}
