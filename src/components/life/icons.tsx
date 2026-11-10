import type { ReactNode, SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };
function I({ size = 24, children, ...p }: P & { children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
      {children}
    </svg>
  );
}

/** Stacked layers (All). */
export const LayersI = (p: P) => (
  <I {...p}>
    <path d="m12 3 9 5-9 5-9-5z" />
    <path d="m3 12.5 9 5 9-5M3 16.5l9 5 9-5" />
  </I>
);
/** Lines with a play mark (Playlists). */
export const PlaylistI = (p: P) => (
  <I {...p}>
    <path d="M4 6h13M4 11h13M4 16h7" />
    <path d="m15 14.5 5 3-5 3z" fill="currentColor" stroke="none" />
  </I>
);
/** Text lines (Transcript). */
export const TranscriptI = (p: P) => (
  <I {...p}>
    <rect x="4" y="3.5" width="16" height="17" rx="3" />
    <path d="M8 8.5h8M8 12h8M8 15.5h5" />
  </I>
);
/** Calendar with a guide mark (Life Guide). */
export const GuideI = (p: P) => (
  <I {...p}>
    <rect x="3.5" y="5" width="17" height="15" rx="3" />
    <path d="M8 3v4M16 3v4M3.5 10h17M8.5 14.5h.01M12 14.5h.01M15.5 14.5c0 1.5-1 2.5-2.5 2.5" />
  </I>
);
export const EyeI = (p: P) => (
  <I {...p}>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
    <circle cx="12" cy="12" r="2.8" />
  </I>
);
export const FlameI = ({ size = 22 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12.5 2.5c.6 3.3-1.5 5.1-3 6.8C8 11 7 12.6 7 15a5 5 0 0 0 10 0c0-2-.8-3.4-1.8-4.6-.2 1.3-.9 2.2-1.9 2.6.7-3.4-.2-7.2-.8-10.5z" />
  </svg>
);

/** House (All). */
export const HomeI = (p: P) => (
  <I {...p}>
    <path d="M3.5 11 12 4l8.5 7" />
    <path d="M5.5 9.5V20h13V9.5M10 20v-5.5h4V20" />
  </I>
);
/** Apartment blocks (Daily life). */
export const BuildingsI = (p: P) => (
  <I {...p}>
    <path d="M3 21h18M5 21V8l5-3v16M10 21V10h9v11" />
    <path d="M7 10v.01M7 13v.01M7 16v.01M13 13h3M13 16h3" />
  </I>
);
/** Briefcase (Work & jobs). */
export const BriefcaseI = (p: P) => (
  <I {...p}>
    <rect x="3" y="7" width="18" height="13" rx="2.5" />
    <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18M11 12.5v2h2v-2" />
  </I>
);
/** Graduation cap (Universities & study). */
export const CapI = (p: P) => (
  <I {...p}>
    <path d="m12 4.5 10 4.5-10 4.5L2 9z" />
    <path d="M6 11v4.5c0 1.5 2.7 3 6 3s6-1.5 6-3V11M22 9v5" />
  </I>
);
/** Heart with pulse (Health). */
export const HeartPulseI = (p: P) => (
  <I {...p}>
    <path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z" />
    <path d="M4.8 12.5H9l1.5-2.5 2 4.5 1.5-2h5.2" />
  </I>
);
/** Coins and wallet (Costs & money). */
export const WalletI = (p: P) => (
  <I {...p}>
    <path d="M4 7.5h14.5a1.5 1.5 0 0 1 1.5 1.5v9.5a1.5 1.5 0 0 1-1.5 1.5H5.5A1.5 1.5 0 0 1 4 18.5V6a2 2 0 0 1 2-2h10" />
    <path d="M20 12h-4a1.75 1.75 0 0 0 0 3.5h4" />
  </I>
);
/** Two people (Social etiquette). */
export const PeopleI = (p: P) => (
  <I {...p}>
    <circle cx="9" cy="8" r="3.2" />
    <path d="M3 20c.5-3.6 3-5.8 6-5.8s5.5 2.2 6 5.8" />
    <path d="M15.5 4.9a3.2 3.2 0 0 1 0 6.2M17.5 14.6c2 .7 3.2 2.6 3.5 5.4" />
  </I>
);
/** Light bulb (Fun facts). */
export const BulbI = (p: P) => (
  <I {...p}>
    <path d="M9 17.5h6M10 20.5h4M12 3.5a6 6 0 0 0-3.6 10.8c.6.5.9 1.2.9 2V17h5.4v-.7c0-.8.3-1.5.9-2A6 6 0 0 0 12 3.5z" />
  </I>
);
/** Info circle (Useful info). */
export const InfoI = (p: P) => (
  <I {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5.5M12 7.5v.01" />
  </I>
);
/** Phone (Technology). */
export const PhoneI = (p: P) => (
  <I {...p}>
    <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
    <path d="M10.5 18.5h3" />
  </I>
);
/** Subway train (Transport). */
export const TrainI = (p: P) => (
  <I {...p}>
    <rect x="5" y="3" width="14" height="14" rx="3.5" />
    <path d="M5 10.5h14M8.5 14h.01M15.5 14h.01M8 20.5 9.5 17M16 20.5 14.5 17" />
  </I>
);
/** Link (Sources & links). */
export const LinkI = (p: P) => (
  <I {...p}>
    <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2" />
    <path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2" />
  </I>
);
/** Document (Articles). */
export const ArticleI = (p: P) => (
  <I {...p}>
    <path d="M6 3.5h8.5L19 8v12.5H6z" />
    <path d="M14 3.5V8h5M9 12h7M9 15.5h7M9 9h3" />
  </I>
);
/** Clock (reading time). */
export const ClockI = (p: P) => (
  <I {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </I>
);
