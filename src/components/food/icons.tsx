import type { ReactNode, SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };
function I({ size = 24, children, ...p }: P & { children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
      {children}
    </svg>
  );
}

/** Bowl of noodles with chopsticks (All / Mukbang). */
export const BowlI = (p: P) => (
  <I {...p}>
    <path d="M3.5 12h17a8.5 8.5 0 0 1-17 0z" />
    <path d="M8 12c0-2 1-3 1-5M11 12c0-2 1-3 1-5M14 12c0-2 1-3 1-5M15 4.5l5-2M15.5 7l5.5-1" />
  </I>
);
export const MukbangI = (p: P) => (
  <I {...p}>
    <path d="M4 13h16a8 8 0 0 1-16 0z" />
    <path d="M7 13c.5-2 2-3 5-3s4.5 1 5 3M9 8.5c0-1 .8-1.5.8-2.5M12 8.5c0-1 .8-1.5.8-2.5M15 8.5c0-1 .8-1.5.8-2.5" />
  </I>
);
export const ChefI = (p: P) => (
  <I {...p}>
    <path d="M7 14.5a4 4 0 0 1-1.2-7.7A4.5 4.5 0 0 1 12 4a4.5 4.5 0 0 1 6.2 2.8A4 4 0 0 1 17 14.5" />
    <path d="M7 13.5V20h10v-6.5M7 17h10" />
  </I>
);
export const CakeI = (p: P) => (
  <I {...p}>
    <path d="M4 12h16v8H4zM4 15.5c1.3 0 1.3-1 2.7-1s1.3 1 2.6 1 1.3-1 2.7-1 1.3 1 2.6 1 1.4-1 2.7-1 1.4 1 2.7 1" />
    <path d="M6 12V9.5h12V12M9 9.5V7M12 9.5V6.5M15 9.5V7" />
  </I>
);
export const StoreI = (p: P) => (
  <I {...p}>
    <path d="M4 9.5 5.5 4h13L20 9.5M4 9.5h16M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0" />
    <path d="M5.5 11.5V20h13v-8.5M10 20v-4.5h4V20" />
  </I>
);
export const EyeI = (p: P) => (
  <I {...p}>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
    <circle cx="12" cy="12" r="2.8" />
  </I>
);
export const TagI = (p: P) => (
  <I {...p}>
    <path d="M3.5 12.5V4.5h8l9 9-8 8z" />
    <circle cx="8" cy="9" r="1.4" />
  </I>
);
export const ThumbI = ({ down, ...p }: P & { down?: boolean }) => (
  <I {...p} style={down ? { transform: "scaleY(-1)" } : undefined}>
    <path d="M7.5 10.5v9h-3v-9zM7.5 10.5 11 4c1.4 0 2.3 1.1 2 2.5l-.6 3h5.3c1.2 0 2 1.1 1.8 2.2l-1.2 6.2a2 2 0 0 1-2 1.6H7.5" />
  </I>
);
export const VideoListI = (p: P) => (
  <I {...p}>
    <rect x="3" y="5" width="18" height="14" rx="3" />
    <path d="m10 9.5 5 2.5-5 2.5z" fill="currentColor" />
  </I>
);
