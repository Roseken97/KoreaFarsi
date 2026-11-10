import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };

function Line({ size = 22, children, ...p }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
      {children}
    </svg>
  );
}

export const PlayGlyph = ({ size = 22, ...p }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
    <path d="M8 5.6v12.8a1 1 0 0 0 1.5.86l10.2-6.4a1 1 0 0 0 0-1.72L9.5 4.74A1 1 0 0 0 8 5.6z" />
  </svg>
);
export const PauseGlyph = ({ size = 22, ...p }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
    <rect x="6.5" y="5" width="4" height="14" rx="1.4" />
    <rect x="13.5" y="5" width="4" height="14" rx="1.4" />
  </svg>
);
export const NextGlyph = ({ size = 22, ...p }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
    <path d="M5 6.2v11.6a1 1 0 0 0 1.55.83l8.4-5.8a1 1 0 0 0 0-1.66l-8.4-5.8A1 1 0 0 0 5 6.2z" />
    <rect x="16.5" y="5" width="3" height="14" rx="1.2" />
  </svg>
);
export const PrevGlyph = (p: P) => <NextGlyph {...p} style={{ transform: "scaleX(-1)" }} />;
export const ShuffleGlyph = (p: P) => (
  <Line {...p}>
    <path d="M3 7h3.5c2 0 3.2 1 4.3 2.7l2.4 4.6c1.1 1.7 2.3 2.7 4.3 2.7H21M3 17h3.5c1.6 0 2.7-.6 3.6-1.7M14 8.7c.9-1.1 2-1.7 3.5-1.7H21M18.5 4.5 21 7l-2.5 2.5M18.5 14.5 21 17l-2.5 2.5" />
  </Line>
);
export const RepeatGlyph = ({ one, ...p }: P & { one?: boolean }) => (
  <Line {...p}>
    <path d="M17 3.5 20 6.5l-3 3M4 11.5V10a3.5 3.5 0 0 1 3.5-3.5H20M7 20.5l-3-3 3-3M20 12.5V14a3.5 3.5 0 0 1-3.5 3.5H4" />
    {one && <text x="12" y="14.6" textAnchor="middle" fontSize="7" fontWeight="800" fill="currentColor" stroke="none">1</text>}
  </Line>
);
export const QueueGlyph = (p: P) => (
  <Line {...p}>
    <path d="M3.5 6h11M3.5 11h11M3.5 16h6.5" />
    <circle cx="17" cy="17.5" r="2.5" />
    <path d="M19.5 17.5V6.5l2 .8" />
  </Line>
);
export const ShareGlyph = (p: P) => (
  <Line {...p}>
    <circle cx="18" cy="5.5" r="2.5" />
    <circle cx="6" cy="12" r="2.5" />
    <circle cx="18" cy="18.5" r="2.5" />
    <path d="M8.2 10.8 15.8 6.7M8.2 13.2l7.6 4.1" />
  </Line>
);
export const HeartGlyph = ({ filled, ...p }: P & { filled?: boolean }) => (
  <Line {...p} fill={filled ? "currentColor" : "none"}>
    <path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z" />
  </Line>
);
export const ChevronDownGlyph = (p: P) => (
  <Line {...p}>
    <path d="m6 9 6 6 6-6" />
  </Line>
);
export const TranslateGlyph = (p: P) => (
  <Line {...p}>
    <path d="M4 5h8M8 3v2M5.5 5c.5 3 2.6 5.6 5.5 7M10.5 5c-.6 3.3-2.8 6.1-6 7.5" />
    <path d="m13 21 4-9 4 9M14.6 17.5h4.8" />
  </Line>
);

/* Glossy category icons (reference: pink headphones, violet mic, purple radio, coral disc, mint star). */
function Glossy({ id, from, to, children, size = 34 }: { id: string; from: string; to: string; children: React.ReactNode; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={from} />
          <stop offset="100%" stopColor={to} />
        </linearGradient>
      </defs>
      {children}
    </svg>
  );
}

export const AllMusicArt = () => (
  <Glossy id="mc-all" from="#ff8fc7" to="#e8458f">
    <path d="M6 18v-3a10 10 0 0 1 20 0v3" fill="none" stroke="url(#mc-all)" strokeWidth="3" strokeLinecap="round" />
    <rect x="3.5" y="16.5" width="7" height="10" rx="3.5" fill="url(#mc-all)" />
    <rect x="21.5" y="16.5" width="7" height="10" rx="3.5" fill="url(#mc-all)" />
  </Glossy>
);
export const ArtistArt = () => (
  <Glossy id="mc-artist" from="#c4a1ff" to="#7c4ddc">
    <circle cx="20.5" cy="10.5" r="6.5" fill="none" stroke="url(#mc-artist)" strokeWidth="2.6" />
    <path d="M16 15 6.5 25.5a2 2 0 0 0 2.8 2.8L19.8 18.8" fill="none" stroke="url(#mc-artist)" strokeWidth="2.8" strokeLinecap="round" />
    <path d="M17 8.5l6 6" stroke="url(#mc-artist)" strokeWidth="1.6" opacity=".6" />
  </Glossy>
);
export const RadioArt = () => (
  <Glossy id="mc-radio" from="#b27cff" to="#7a3fe0">
    <circle cx="16" cy="16" r="3.6" fill="url(#mc-radio)" />
    <path d="M10.5 10.5a7.8 7.8 0 0 0 0 11M21.5 10.5a7.8 7.8 0 0 1 0 11M6.8 6.8a13 13 0 0 0 0 18.4M25.2 6.8a13 13 0 0 1 0 18.4" fill="none" stroke="url(#mc-radio)" strokeWidth="2.6" strokeLinecap="round" />
  </Glossy>
);
export const GenreArt = () => (
  <Glossy id="mc-genre" from="#ffb08a" to="#f2566b">
    <circle cx="16" cy="16" r="12.5" fill="url(#mc-genre)" />
    <circle cx="16" cy="16" r="4.2" fill="#fff" opacity=".9" />
    <circle cx="16" cy="16" r="1.5" fill="#f2566b" />
    <path d="M9 11a8.5 8.5 0 0 1 5-3.6" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity=".7" fill="none" />
  </Glossy>
);
export const MoodArt = () => (
  <Glossy id="mc-mood" from="#7fe0c4" to="#38b2ac">
    <path d="M16 4l3.6 7.4 8.1 1.2-5.9 5.7 1.4 8.1L16 22.6l-7.2 3.8 1.4-8.1-5.9-5.7 8.1-1.2z" fill="none" stroke="url(#mc-mood)" strokeWidth="2.6" strokeLinejoin="round" />
  </Glossy>
);

/** Circular arrow with "15" inside: skip back (or forward when `forward`). */
export const Skip15Glyph = ({ forward, label = "15", ...p }: P & { forward?: boolean; label?: string }) => (
  <Line {...p}>
    <g style={forward ? undefined : { transform: "scaleX(-1)", transformOrigin: "12px 12px" }}>
      <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" />
      <path d="M19.8 3.8v3.6h-3.6" />
    </g>
    <text x="12" y="15.2" textAnchor="middle" fontSize="7.2" fontWeight="800" fill="currentColor" stroke="none">
      {label}
    </text>
  </Line>
);
