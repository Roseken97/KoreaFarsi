import type { CSSProperties, ReactNode } from "react";

/** The staged practice's fixed blue-lavender look (the shared practice parts read these --mu-* colours). */
export const STAGED_VARS = { "--mu-a": "#2f6bff", "--mu-b": "#5f93ff", "--mu-c": "#c9d8ff", "--mu-d": "#e4ecff", "--mu-e": "#f3f6ff", "--mu-t": "#1f4fd6" } as CSSProperties;

export function StagedTheme({ children }: { children: ReactNode }) {
  return <div style={STAGED_VARS}>{children}</div>;
}

export type StageInfo = { n: 1 | 2 | 3; fa: [string, string]; en: [string, string]; badge: string; card: string; ring: string };

/** The three stages: title + subtitle in both languages, and each one's colours (from the design). */
export const STAGE_INFO: StageInfo[] = [
  { n: 1, fa: ["آماده‌سازی و مرور", "همه‌ی حروف، یکی‌یکی با بازخورد"], en: ["Warm-up & review", "Every letter, one by one, with feedback"], badge: "bg-[#14b8b0]", card: "from-[#e3f7fb] via-[#eef6ff] to-white", ring: "#14b8b0" },
  { n: 2, fa: ["تمرین ترکیبی", "بدون راهنما"], en: ["Mixed practice", "No guide"], badge: "bg-[#7c5cf0]", card: "from-[#ece6ff] via-[#f3efff] to-white", ring: "#7c5cf0" },
  { n: 3, fa: ["چالش و ارزیابی", "آزمون نهایی و سنجش تسلط"], en: ["Challenge & assessment", "Final test of mastery"], badge: "bg-[#f0607e]", card: "from-[#ffe6ee] via-[#fff1f5] to-white", ring: "#f0607e" },
];

const S = { viewBox: "0 0 120 100", "aria-hidden": true } as const;

/** Glossy headphones over a sound wave (stage 1). */
export function HeadphonesArt({ className = "" }: { className?: string }) {
  return (
    <svg {...S} className={className}>
      <defs>
        <linearGradient id="hp-a" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7aa6ff" />
          <stop offset="1" stopColor="#1f4fd6" />
        </linearGradient>
      </defs>
      <path d="M26 62V50a34 34 0 0 1 68 0v12" fill="none" stroke="url(#hp-a)" strokeWidth="8" strokeLinecap="round" />
      <rect x="14" y="52" width="22" height="34" rx="10" fill="url(#hp-a)" />
      <rect x="84" y="52" width="22" height="34" rx="10" fill="url(#hp-a)" />
      <rect x="22" y="56" width="8" height="26" rx="4" fill="#fff" opacity=".85" />
      <rect x="90" y="56" width="8" height="26" rx="4" fill="#fff" opacity=".85" />
      <g stroke="#4f7dff" strokeWidth="3" strokeLinecap="round">
        {[10, 18, 26, 16, 22, 10].map((h, i) => (
          <line key={i} x1={46 + i * 5.5} x2={46 + i * 5.5} y1={69 - h / 2} y2={69 + h / 2} />
        ))}
      </g>
    </svg>
  );
}

/** Two puzzle pieces (stage 2). */
export function PuzzleArt({ className = "" }: { className?: string }) {
  const piece = "M0 0h14a7 7 0 1 1 14 0h14v14a7 7 0 1 1 0 14v14H28a7 7 0 1 0-14 0H0V28a7 7 0 1 0 0-14z";
  return (
    <svg {...S} className={className}>
      <defs>
        <linearGradient id="pz-a" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5aa0ff" />
          <stop offset="1" stopColor="#2563eb" />
        </linearGradient>
        <linearGradient id="pz-b" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c4a5ff" />
          <stop offset="1" stopColor="#7c3aed" />
        </linearGradient>
      </defs>
      <path d={piece} transform="translate(22 14)" fill="url(#pz-a)" />
      <path d={piece} transform="translate(56 44) scale(.9)" fill="url(#pz-b)" />
    </svg>
  );
}

/** A gold trophy with laurels (stage 3). */
export function TrophyArt({ className = "" }: { className?: string }) {
  return (
    <svg {...S} className={className}>
      <defs>
        <linearGradient id="tr-a" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe08a" />
          <stop offset="1" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
      <path d="M40 12h40v20a20 20 0 0 1-40 0z" fill="url(#tr-a)" />
      <path d="M40 18H28a10 10 0 0 0 12 16M80 18h12a10 10 0 0 1-12 16" fill="none" stroke="#f5b324" strokeWidth="4" />
      <path d="M60 22l3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6-4.5-4 6-1z" fill="#fff6d6" />
      <rect x="55" y="52" width="10" height="12" fill="#f5b324" />
      <rect x="44" y="64" width="32" height="10" rx="3" fill="url(#tr-a)" />
      <rect x="40" y="74" width="40" height="8" rx="3" fill="#374151" />
      <g fill="#f2b33d">
        {[0, 1, 2, 3].map((i) => (
          <ellipse key={`l${i}`} cx={22 - i} cy={30 + i * 11} rx="5" ry="3" transform={`rotate(-40 ${22 - i} ${30 + i * 11})`} />
        ))}
        {[0, 1, 2, 3].map((i) => (
          <ellipse key={`r${i}`} cx={98 + i} cy={30 + i * 11} rx="5" ry="3" transform={`rotate(40 ${98 + i} ${30 + i * 11})`} />
        ))}
      </g>
    </svg>
  );
}

export const STAGE_ART = [HeadphonesArt, PuzzleArt, TrophyArt];
