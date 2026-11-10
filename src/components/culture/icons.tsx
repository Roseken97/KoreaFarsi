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
/** Open book (History). */
export const BookOpenI = (p: P) => (
  <I {...p}>
    <path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z" />
    <path d="M12 6.5v13" />
  </I>
);
/** Palace gate with curved roof (Heritage). */
export const PalaceI = (p: P) => (
  <I {...p}>
    <path d="M2.5 9.5C6 9 8.5 7.5 12 4.5c3.5 3 6 4.5 9.5 5" />
    <path d="M5 9.2V20M19 9.2V20M3.5 20h17M8.5 20v-6h7v6M5 12.5h14" />
  </I>
);
/** Hanbok jeogori with goreum ribbon (Traditions). */
export const HanbokI = (p: P) => (
  <I {...p}>
    <path d="M9 3.5 12 7l3-3.5M9 3.5 4 6.5l1.5 4 2-1V20h9V9.5l2 1 1.5-4-5-3" />
    <path d="M12 7v5m0 0-2.5 4M12 12l2 4.5" />
  </I>
);
/** Painter's palette (Arts & Media). */
export const PaletteI = (p: P) => (
  <I {...p}>
    <path d="M12 3a9 9 0 0 0 0 18c1.4 0 2-1 1.5-2.2-.6-1.4.3-2.8 1.8-2.8H17a4 4 0 0 0 4-4c0-5-4-9-9-9z" />
    <circle cx="7.5" cy="11" r="1.2" />
    <circle cx="10" cy="7" r="1.2" />
    <circle cx="14.5" cy="7" r="1.2" />
  </I>
);
/** Rice bowl with steam (Cuisine). */
export const RiceBowlI = (p: P) => (
  <I {...p}>
    <path d="M3.5 12h17a8.5 8.5 0 0 1-17 0z" />
    <path d="M6.5 12c.5-2 2.6-3.2 5.5-3.2s5 1.2 5.5 3.2M9 6c0-1 .8-1.4.8-2.4M12.5 6c0-1 .8-1.4.8-2.4" />
  </I>
);
/** Tower and buildings (Modern Life). */
export const CityI = (p: P) => (
  <I {...p}>
    <path d="M3 21h18M5 21v-8h4v8M15 21V10h4v11M12 21V8M10.5 8h3M12 8V3" />
    <path d="M10.6 5.5h2.8" />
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
/** Calendar with a guide mark (Culture Guide). */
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
