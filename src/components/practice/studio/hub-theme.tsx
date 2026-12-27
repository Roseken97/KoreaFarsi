import type { CSSProperties, ReactNode } from "react";

/** The staged practice's fixed blue-lavender look (the shared practice parts read these --mu-* colours). */
export const STAGED_VARS = { "--mu-a": "#2f6bff", "--mu-b": "#5f93ff", "--mu-c": "#c9d8ff", "--mu-d": "#e4ecff", "--mu-e": "#f3f6ff", "--mu-t": "#1f4fd6" } as CSSProperties;

export function StagedTheme({ children }: { children: ReactNode }) {
  return <div style={STAGED_VARS}>{children}</div>;
}

export type StageInfo = { n: 1 | 2 | 3; fa: [string, string]; en: [string, string]; badge: string; card: string; ring: string };

/** The three stages: title + subtitle in both languages, and each one's colours (from the design). */
export const STAGE_INFO: StageInfo[] = [
  { n: 1, fa: ["آماده‌سازی و مرور", "شناخت و مرور با بازخورد"], en: ["Warm-up & review", "Recognition and review with feedback"], badge: "bg-[#14b8b0]", card: "from-[#e3f7fb] via-[#eef6ff] to-white", ring: "#14b8b0" },
  { n: 2, fa: ["تمرین ترکیبی", "کاربرد مطالب با راهنمای کمتر"], en: ["Mixed practice", "Apply what you learned"], badge: "bg-[#7c5cf0]", card: "from-[#ece6ff] via-[#f3efff] to-white", ring: "#7c5cf0" },
  { n: 3, fa: ["چالش و ارزیابی", "ارزیابی مستقل مطالب"], en: ["Challenge & assessment", "Independent assessment"], badge: "bg-[#f0607e]", card: "from-[#ffe6ee] via-[#fff1f5] to-white", ring: "#f0607e" },
];

const S = { viewBox: "0 0 120 100", "aria-hidden": true } as const;

/** Glossy headphones over a sound wave (stage 1). */
export function HeadphonesArt({ className = "" }: { className?: string }) {
  return (
    <svg {...S} className={className}>
      <defs>
        <linearGradient id="hp-a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e4f9ff"/><stop offset=".34" stopColor="#80b7ff"/><stop offset="1" stopColor="#3655c6"/></linearGradient>
        <linearGradient id="hp-b" x1="0" y1="0" x2=".8" y2="1"><stop offset="0" stopColor="#b8e3ff"/><stop offset=".6" stopColor="#6290f4"/><stop offset="1" stopColor="#3b5ab5"/></linearGradient>
      </defs>
      <ellipse cx="60" cy="91" rx="43" ry="5" fill="#435b9c" opacity=".14"/>
      <path d="M25 65V49a35 35 0 0 1 70 0v16" fill="none" stroke="#3653ad" strokeWidth="13" strokeLinecap="round" opacity=".75" transform="translate(0 3)"/>
      <path d="M25 65V49a35 35 0 0 1 70 0v16" fill="none" stroke="url(#hp-a)" strokeWidth="12" strokeLinecap="round"/>
      <path d="M27 44a34 34 0 0 1 64 -9" fill="none" stroke="#fff" strokeWidth="2.8" opacity=".6" strokeLinecap="round"/>
      {[14,84].map((x)=><g key={x}><rect x={x} y="51" width="23" height="36" rx="11" fill="#4966bd" transform="translate(0 3)"/><rect x={x} y="50" width="23" height="36" rx="11" fill="url(#hp-b)"/><rect x={x+5} y="54" width="9" height="27" rx="4.5" fill="#f3fbff" opacity=".88"/><path d={`M${x+4} 60q1-5 5-6`} fill="none" stroke="white" opacity=".7" strokeWidth="2" strokeLinecap="round"/></g>)}
      <g stroke="#6785e2" strokeWidth="3.5" strokeLinecap="round">{[10,18,26,16,22,10].map((h,i)=><line key={i} x1={46+i*5.5} x2={46+i*5.5} y1={66-h/2} y2={66+h/2}/>)}</g>
      <circle cx="105" cy="22" r="3" fill="#fff" opacity=".95"/>
    </svg>
  );
}

/** Two softly shaded jigsaw pieces, with a small raised edge rather than a flat pictogram. */
export function PuzzleArt({ className = "" }: { className?: string }) {
  const piece = "M0 0h14a7 7 0 1 1 14 0h14v14a7 7 0 1 1 0 14v14H28a7 7 0 1 0-14 0H0V28a7 7 0 1 0 0-14z";
  return (
    <svg {...S} className={className}>
      <defs>
        <linearGradient id="pz-a" x1="0" y1="0" x2=".9" y2="1"><stop offset="0" stopColor="#ddf5ff"/><stop offset=".32" stopColor="#80b9ff"/><stop offset="1" stopColor="#4a6ce0"/></linearGradient>
        <linearGradient id="pz-b" x1="0" y1="0" x2=".9" y2="1"><stop offset="0" stopColor="#f4dcff"/><stop offset=".37" stopColor="#b99bf4"/><stop offset="1" stopColor="#7951c4"/></linearGradient>
      </defs>
      <ellipse cx="62" cy="91" rx="39" ry="5" fill="#6048ad" opacity=".13"/>
      <g transform="translate(22 16) rotate(-8 21 21)"><path d={piece} fill="#435eb9" transform="translate(0 4)"/><path d={piece} fill="url(#pz-a)" stroke="#fff" strokeOpacity=".35" strokeWidth="1.1"/><path d="M4 5h9" fill="none" stroke="#f9fdff" strokeOpacity=".8" strokeWidth="2.2" strokeLinecap="round"/></g>
      <g transform="translate(58 43) rotate(8 21 21) scale(.93)"><path d={piece} fill="#6944ab" transform="translate(0 4)"/><path d={piece} fill="url(#pz-b)" stroke="#fff" strokeOpacity=".35" strokeWidth="1.1"/><path d="M4 5h9" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="2.2" strokeLinecap="round"/></g>
      <path d="m99 15 1.7 5.3 5.3 1.7-5.3 1.7L99 29l-1.7-5.3L92 22l5.3-1.7z" fill="#fff" opacity=".95"/>
    </svg>
  );
}

/** Glossy golden trophy: compact soft-3D stage art. */
export function TrophyArt({ className = "" }: { className?: string }) {
  return (
    <svg {...S} className={className}>
      <defs>
        <linearGradient id="tr-a" x1="0" y1="0" x2=".8" y2="1"><stop offset="0" stopColor="#fff7c5"/><stop offset=".36" stopColor="#ffdc74"/><stop offset=".7" stopColor="#f3ac37"/><stop offset="1" stopColor="#d68b24"/></linearGradient>
        <linearGradient id="tr-base" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b8add7"/><stop offset="1" stopColor="#615782"/></linearGradient>
      </defs>
      <ellipse cx="60" cy="88" rx="35" ry="5" fill="#a16b4b" opacity=".17"/>
      <path d="M40 23H29q-13 0-10 11 3 12 20 9M80 23h11q13 0 10 11-3 12-20 9" fill="none" stroke="#dfa03d" strokeWidth="7" strokeLinecap="round"/>
      <path d="M41 20H29q-11 0-10 9M79 20h12q11 0 10 9" fill="none" stroke="#ffedac" strokeWidth="2.3" strokeLinecap="round"/>
      <path d="M38 13h44v20a22 22 0 0 1-44 0z" fill="#be8338" transform="translate(0 3)"/>
      <path d="M38 12h44v20a22 22 0 0 1-44 0z" fill="url(#tr-a)" stroke="#fff0b0" strokeWidth="1.3"/>
      <path d="M42 16h31" fill="none" stroke="#fff" strokeOpacity=".63" strokeWidth="2" strokeLinecap="round"/>
      <path d="M60 22l3.4 6.8 7.5 1-5.4 5.2 1.3 7.3-6.8-3.5-6.8 3.5 1.3-7.3-5.4-5.2 7.5-1z" fill="#fff8d8" stroke="#efbd62" strokeWidth=".8"/>
      <rect x="55" y="52" width="10" height="13" rx="3" fill="url(#tr-a)"/>
      <rect x="43" y="64" width="34" height="10" rx="4.5" fill="url(#tr-a)"/>
      <rect x="39" y="75" width="42" height="10" rx="4" fill="url(#tr-base)"/>
      <path d="m16 13 1.6 4.4 4.4 1.6-4.4 1.6L16 25l-1.6-4.4L10 19l4.4-1.6zM103 54l1.5 4.5L109 60l-4.5 1.5L103 66l-1.5-4.5L97 60l4.5-1.5z" fill="#fff5c3"/>
    </svg>
  );
}

export const STAGE_ART = [HeadphonesArt, PuzzleArt, TrophyArt];
