import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from "react";

/**
 * Practice section look (from the mockup): a deep violet night, frosted glass cards with a hairline edge, and
 * glowing lavender pill buttons. Shared by the hub, the lesson intro and the exercise player.
 */

/** Full-bleed dark page: undoes the app shell's padding so the gradient reaches every edge. */
export function PracticeScreen({ children, bare = false }: { children: ReactNode; bare?: boolean }) {
  return (
    <div
      className={`-mx-4 -mt-6 min-h-dvh overflow-hidden bg-[radial-gradient(120%_50%_at_50%_0%,var(--mu-e)_0%,#faf7ff_55%,#ffffff_100%)] px-4 pt-5 text-ink ${bare ? "-mb-32 pb-10" : "-mb-32 pb-36"}`}
    >
      <div className="mx-auto w-full max-w-md">{children}</div>
    </div>
  );
}

export const glass = "rounded-3xl border border-(--mu-d) bg-gradient-to-br from-(--mu-c) to-(--mu-d) text-ink shadow-[0_14px_30px_-18px_color-mix(in_srgb,var(--mu-t)_60%,transparent),inset_0_1px_0_rgba(255,255,255,0.5)]";
export const glassActive =
  "rounded-3xl border border-[var(--mu-d)]/70 bg-gradient-to-br from-[var(--mu-b)] to-[var(--mu-a)] text-white shadow-[0_0_24px_color-mix(in_srgb,var(--mu-b)_45%,transparent),inset_0_1px_0_rgba(255,255,255,0.18)]";

const pill =
  "inline-flex h-14 w-full items-center justify-center gap-2 rounded-full px-6 text-[17px] font-bold transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45";
const pillPrimary = `${pill} bg-gradient-to-b from-[var(--mu-b)] to-[var(--mu-a)] text-white shadow-[0_10px_28px_-8px_color-mix(in_srgb,var(--mu-a)_75%,transparent),inset_0_1px_0_rgba(255,255,255,0.45)]`;
const pillGhost = `${pill} border border-(--mu-d) bg-(--mu-e) text-white`;

export function PillButton({ ghost = false, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { ghost?: boolean }) {
  return <button type="button" className={`${ghost ? pillGhost : pillPrimary} ${className}`} {...props} />;
}

export function PillLink({ ghost = false, className = "", ...props }: ComponentProps<typeof Link> & { ghost?: boolean }) {
  return <Link className={`${ghost ? pillGhost : pillPrimary} ${className}`} {...props} />;
}

/** Round frosted icon button (back, bell, …). */
export const roundButton = "grid size-11 shrink-0 place-items-center rounded-full border border-(--mu-d) bg-white text-ink shadow-[0_8px_18px_-12px_color-mix(in_srgb,var(--mu-t)_50%,transparent)] transition hover:bg-(--mu-e)";

/** Back arrow that points the way back in either reading direction. */
export function BackArrow({ className = "" }: { className?: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`rtl:-scale-x-100 ${className}`} aria-hidden="true">
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </svg>
  );
}

/** Game controller, the practice section's symbol. */
export function GamepadIcon({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id="pad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="var(--mu-d)" />
        </linearGradient>
      </defs>
      <path d="M14 13h20c6 0 10 5 11 12l1 7c1 5-4 8-8 5l-5-4H15l-5 4c-4 3-9 0-8-5l1-7c1-7 5-12 11-12z" fill="url(#pad)" />
      <path d="M15 20v8M11 24h8" stroke="var(--mu-a)" strokeWidth="3" strokeLinecap="round" />
      <circle cx="32" cy="21" r="2.3" fill="var(--mu-b)" />
      <circle cx="36.5" cy="25" r="2.3" fill="var(--mu-a)" />
      <circle cx="27.5" cy="25" r="2.3" fill="var(--mu-a)" />
      <circle cx="32" cy="29" r="2.3" fill="var(--mu-b)" />
    </svg>
  );
}

/** Circular progress ring with a label in the middle. */
export function Ring({ value, size = 72, stroke = 6, color = "var(--mu-c)", children }: { value: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${c * Math.max(0, Math.min(1, value))} ${c}`}
          style={{ filter: `drop-shadow(0 0 6px ${color})`, transition: "stroke-dasharray 0.8s ease" }}
        />
      </svg>
      <span className="relative">{children}</span>
    </span>
  );
}

/** Speaker glyph used on the sound buttons. */
export function SoundIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 10v4h4l5 4V6L8 10H4z" fill="currentColor" />
      <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />
    </svg>
  );
}

/** Small waveform bars, animated while `active`. */
export function Waveform({ active = false, className = "" }: { active?: boolean; className?: string }) {
  const bars = [0.4, 0.75, 1, 0.6, 0.9, 0.5, 0.7];
  return (
    <span className={`flex h-8 items-center gap-[3px] ${className}`} aria-hidden="true">
      {bars.map((h, i) => (
        <span
          key={i}
          className={`w-[3px] rounded-full bg-current ${active ? "animate-[kf-wave_0.9s_ease-in-out_infinite]" : ""}`}
          style={{ height: `${h * 100}%`, animationDelay: `${i * 0.09}s` }}
        />
      ))}
    </span>
  );
}

/** Hangul (jamo, compatibility jamo, syllables); a run may contain spaces and + = / , between its letters. */
const KO = "\\u1100-\\u11ff\\u3130-\\u318f\\uac00-\\ud7af";
const KO_RUN = new RegExp(`(\\(?[${KO}](?:[${KO}\\s+=/,·-]*[${KO}])?\\)?)`);

/** Persian text with Korean in it: each run of Hangul (with its brackets) is isolated left-to-right, so "(ㅏ ㅓ ㅗ)" keeps its order. */
export function MixedText({ text }: { text: string }) {
  return (
    <>
      {text.split(KO_RUN).map((part, i) =>
        i % 2 ? (
          <bdi key={i} dir="ltr" lang="ko">
            {part}
          </bdi>
        ) : (
          part
        ),
      )}
    </>
  );
}
