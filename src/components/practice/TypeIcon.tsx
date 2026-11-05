import type { ExerciseType } from "@/lib/practice/exercises";

/** A glossy little icon for each kind of exercise (lesson intro grid, completion checklist). */
export function TypeIcon({ type, size = 30 }: { type: ExerciseType; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 32 32", "aria-hidden": true } as const;
  const grad = (
    <defs>
      <linearGradient id={`ti-${type}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="100%" stopColor="#c9a6ff" />
      </linearGradient>
    </defs>
  );
  const fill = `url(#ti-${type})`;
  switch (type) {
    case "listen":
      return (
        <svg {...common}>
          {grad}
          <path d="M6 18v-3a10 10 0 0 1 20 0v3" fill="none" stroke={fill} strokeWidth="3" />
          <rect x="4" y="17" width="6" height="9" rx="3" fill={fill} />
          <rect x="22" y="17" width="6" height="9" rx="3" fill={fill} />
        </svg>
      );
    case "speak":
      return (
        <svg {...common}>
          {grad}
          <rect x="11" y="3" width="10" height="16" rx="5" fill={fill} />
          <path d="M7 14a9 9 0 0 0 18 0M16 23v5M11 28h10" fill="none" stroke={fill} strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case "write":
      return (
        <svg {...common}>
          {grad}
          <text x="16" y="23" textAnchor="middle" fontSize="17" fontWeight="700" fill={fill} fontFamily="sans-serif">
            Aa
          </text>
        </svg>
      );
    case "combine":
      return (
        <svg {...common}>
          {grad}
          <path d="M5 8h7a3 3 0 1 1 6 0h6v7a3 3 0 1 0 0 6v6H5z" fill={fill} />
        </svg>
      );
    case "meaning":
      return (
        <svg {...common}>
          {grad}
          <rect x="4" y="5" width="24" height="22" rx="5" fill={fill} />
          <path d="M16 10l1.8 3.7 4 .6-2.9 2.8.7 4L16 19.2l-3.6 1.9.7-4-2.9-2.8 4-.6z" fill="#7c4ddc" />
        </svg>
      );
    case "quiz":
      return (
        <svg {...common}>
          {grad}
          <path d="M16 3l3.9 8 8.8 1.3-6.4 6.2 1.5 8.7L16 23.1 8.2 27.2l1.5-8.7-6.4-6.2 8.8-1.3z" fill={fill} />
        </svg>
      );
  }
}
