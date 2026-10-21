import Image from "next/image";
import type { ComponentType, CSSProperties, ReactNode, SVGProps } from "react";

/**
 * Lesson visual language (course timeline + lesson overview): every lesson
 * gets its own soft tone, cycling course-wide, shown as a blob-shaped icon
 * tile on the card's start edge, its timeline dot, and its progress segments.
 */
export const LESSON_TONES = [
  { solid: "#9474d6", light: "#cbb8f2" },
  { solid: "#36ad8f", light: "#a8e8d4" },
  { solid: "#f2a516", light: "#ffd36a" },
  { solid: "#c4925a", light: "#ecc999" },
  { solid: "#ee7663", light: "#f9b5a6" },
  { solid: "#6b80d4", light: "#b3c1f2" },
] as const;

export type LessonTone = (typeof LESSON_TONES)[number];

const LOCKED_TONE = { solid: "#c9c7d3", light: "#e7e5ee" } as const;

export function lessonTone(index: number): LessonTone {
  return LESSON_TONES[((index % LESSON_TONES.length) + LESSON_TONES.length) % LESSON_TONES.length];
}

/** Lesson state → how many of the 3 progress segments are lit (locked/open 0, current 1, done 3). */
export function litSegmentsFor(state: { isDone: boolean; isCurrent: boolean }) {
  return state.isDone ? 3 : state.isCurrent ? 1 : 0;
}

const BODY_PATH = "M0 0H54C64 0 70 5 74 13L89 50C94 66 84 80 66 80H0Z";
const BODY_PATH_RTL = "M100 0H46C36 0 30 5 26 13L11 50C6 66 16 80 34 80H100Z";
const maskUrl = (d: string) =>
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 80' preserveAspectRatio='none'%3E%3Cpath d='${d}'/%3E%3C/svg%3E")`;

/**
 * The blob tile: a gradient body whose end edge slants away in a soft curve,
 * over a lighter "ghost" copy offset behind it. Drawn LTR and mirrored in RTL
 * so the slant always faces the card's text. With `imageUrl` the body is that
 * photo cut to the same shape (masked, not mirrored, so cover text stays readable).
 */
export function BlobTile({
  tone,
  icon: Icon,
  locked = false,
  className = "",
  iconSize = 30,
  imageUrl,
}: {
  tone: { solid: string; light: string };
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  locked?: boolean;
  className?: string;
  iconSize?: number;
  imageUrl?: string | null;
}) {
  const t = locked ? LOCKED_TONE : tone;
  const gradientId = `blob-${t.solid.slice(1)}`;
  return (
    <span className={`relative block shrink-0 ${className}`} aria-hidden="true">
      <svg viewBox="0 0 100 80" preserveAspectRatio="none" className="absolute inset-0 size-full rtl:-scale-x-100">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={t.solid} />
            <stop offset="1" stopColor={t.light} />
          </linearGradient>
        </defs>
        <path d="M0 0H62C72 0 78 5 82 13L97 50C102 66 92 80 74 80H0Z" fill={t.light} opacity="0.6" />
        <path d={BODY_PATH} fill={`url(#${gradientId})`} />
        <g fill="#fff" opacity={imageUrl ? 0 : 0.2}>
          <circle cx="12" cy="14" r="3.2" />
          <circle cx="44" cy="10" r="2" />
          <circle cx="9" cy="48" r="2.4" />
          <circle cx="60" cy="62" r="3.6" />
          <circle cx="30" cy="70" r="1.8" />
        </g>
      </svg>
      {imageUrl ? (
        <span
          className="absolute inset-0 [mask-image:var(--blob-ltr)] [mask-size:100%_100%] rtl:[mask-image:var(--blob-rtl)]"
          style={{ "--blob-ltr": maskUrl(BODY_PATH), "--blob-rtl": maskUrl(BODY_PATH_RTL) } as CSSProperties}
        >
          <Image src={imageUrl} alt="" fill sizes="144px" className="object-cover" />
        </span>
      ) : (
        <span className="absolute inset-y-0 start-0 grid w-[72%] place-items-center text-white">
          <Icon width={iconSize} height={iconSize} className="drop-shadow-[0_2px_3px_rgb(30_35_64/0.18)]" />
        </span>
      )}
    </span>
  );
}

/** The small 3-segment indicator at the card's end edge. */
export function SegmentBar({ tone, lit, total = 3, className = "" }: { tone: { solid: string }; lit: number; total?: number; className?: string }) {
  return (
    <span className={`flex shrink-0 items-center gap-1 ${className}`} aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className="h-[7px] w-4 rounded-full bg-line" style={i < lit ? { backgroundColor: tone.solid } : undefined} />
      ))}
    </span>
  );
}

/** The ringed dot that sits on the vertical timeline beside each card. */
export function TimelineDot({ tone, locked = false }: { tone: { solid: string; light: string }; locked?: boolean }) {
  const t = locked ? LOCKED_TONE : tone;
  return (
    <span
      className="relative z-10 grid size-[22px] shrink-0 place-items-center rounded-full border-[2.5px] bg-surface"
      style={{ borderColor: t.solid }}
      aria-hidden="true"
    >
      <span className="size-2.5 rounded-full" style={{ backgroundColor: t.light }} />
    </span>
  );
}

/** The white card body shared by lesson rows and material rows; the tile bleeds into its start edge. */
export function LessonCardBody({
  tone,
  icon,
  locked = false,
  title,
  subtitle,
  trailing,
  size = "md",
}: {
  tone: LessonTone;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  locked?: boolean;
  title: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  size?: "md" | "sm";
}) {
  const sm = size === "sm";
  return (
    <>
      <BlobTile tone={tone} icon={icon} locked={locked} className={sm ? "h-16 w-20" : "h-20 w-[5.5rem]"} iconSize={sm ? 22 : 30} />
      <span className="flex min-w-0 flex-1 flex-col justify-center gap-0.5">
        <span className={`line-clamp-2 leading-snug font-bold ${sm ? "text-[14px]" : "text-[16px]"} ${locked ? "text-ink-faint" : "text-ink"}`} dir="auto">
          {title}
        </span>
        {subtitle && (
          <span className="truncate text-[12px] text-ink-faint" dir="auto">
            {subtitle}
          </span>
        )}
      </span>
      {trailing}
    </>
  );
}

export const lessonCardClass = "flex min-w-0 flex-1 items-center gap-3 overflow-hidden rounded-[1.4rem] bg-surface pe-5 shadow-soft";

/** Wraps a run of timeline rows with the continuous vertical rail running behind their dots. */
export function TimelineRail({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={`relative ${className}`} style={style}>
      <span className="absolute start-[10px] top-0 bottom-0 w-[3px] rounded-full bg-line" aria-hidden="true" />
      {children}
    </div>
  );
}
