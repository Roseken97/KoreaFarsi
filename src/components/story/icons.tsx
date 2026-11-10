import type { ReactNode, SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };
function I({ size = 24, children, ...p }: P & { children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
      {children}
    </svg>
  );
}

/** Mugunghwa-like flower (All). */
export const FlowerI = (p: P) => (
  <I {...p}>
    <circle cx="12" cy="12" r="2.2" />
    <path d="M12 9.8C10.5 7 10.8 4.5 12 3.5c1.2 1 1.5 3.5 0 6.3zM14.1 11.3c1.6-2.7 4-3.6 5.4-3 .1 1.6-1.7 3.4-5.4 3zM13.4 14c3.1.4 4.7 2.4 4.6 3.9-1.5.6-3.8-.4-4.6-3.9zM10.6 14c-.8 3.5-3.1 4.5-4.6 3.9-.1-1.5 1.5-3.5 4.6-3.9zM9.9 11.3c-3.7.4-5.5-1.4-5.4-3 1.4-.6 3.8.3 5.4 3z" />
  </I>
);
/** Standing book (Novel). */
export const NovelI = (p: P) => (
  <I {...p}>
    <rect x="5" y="3.5" width="14" height="17" rx="2" />
    <path d="M9 3.5v17M12 8h4M12 11h4" />
  </I>
);
/** Open book (Short stories). */
export const OpenBookI = (p: P) => (
  <I {...p}>
    <path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z" />
    <path d="M12 6.5v13" />
  </I>
);
/** Stacked tablets (Classics). */
export const ClassicI = (p: P) => (
  <I {...p}>
    <rect x="5" y="3.5" width="14" height="17" rx="2" />
    <rect x="8.5" y="7" width="7" height="6" rx="1" />
    <path d="M8.5 16.5h7" />
  </I>
);
/** Smiling face (Kids & teens). */
export const SmileI = (p: P) => (
  <I {...p}>
    <circle cx="12" cy="12.5" r="8" />
    <path d="M9 11v.01M15 11v.01M9 15c1.6 1.6 4.4 1.6 6 0M9.5 4.8 8 3M14.5 4.8 16 3" />
  </I>
);
export const GearI = (p: P) => (
  <I {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 2.8v2.4M12 18.8v2.4M4.2 7.4l2 1.2M17.8 15.4l2 1.2M4.2 16.6l2-1.2M17.8 8.6l2-1.2" />
    <circle cx="12" cy="12" r="7" />
  </I>
);
/** Sound bars (Audio only). */
export const WaveI = (p: P) => (
  <I {...p}>
    <path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2" />
  </I>
);
export const ArrowI = ({ left = false, ...p }: P & { left?: boolean }) => (
  <I {...p}>
    <path d={left ? "m15 6-6 6 6 6" : "m9 6 6 6-6 6"} />
  </I>
);
