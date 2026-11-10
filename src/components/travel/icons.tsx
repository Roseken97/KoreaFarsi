import type { ReactNode, SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };
function I({ size = 24, children, ...p }: P & { children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
      {children}
    </svg>
  );
}

export const CompassI = (p: P) => (
  <I {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="m15.5 8.5-2 5-5 2 2-5z" />
  </I>
);
export const PinI = (p: P) => (
  <I {...p}>
    <path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z" />
    <circle cx="12" cy="10" r="2.4" />
  </I>
);
export const CameraI = (p: P) => (
  <I {...p}>
    <path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z" />
    <circle cx="12" cy="13.2" r="3.3" />
  </I>
);
export const BookI = (p: P) => (
  <I {...p}>
    <path d="M3.5 5.5c3-1 6-1 8.5.8v13c-2.5-1.8-5.5-1.8-8.5-.8zM20.5 5.5c-3-1-6-1-8.5.8v13c2.5-1.8 5.5-1.8 8.5-.8z" />
  </I>
);
export const BulbI = (p: P) => (
  <I {...p}>
    <path d="M9 17.5h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" />
  </I>
);
export const PlaneI = (p: P) => (
  <I {...p}>
    <path d="m3 12.5 7.5 1.5L14 21l2-1-1.5-6.5L20 10a1.6 1.6 0 0 0-1.2-3L13 9.5 6.5 4.5 4.5 5.5 9 10.5 4 11z" />
  </I>
);
export const CalendarI = (p: P) => (
  <I {...p}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </I>
);
export const CalendarPlusI = (p: P) => (
  <I {...p}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
    <path d="M3.5 10h17M8 3v4M16 3v4M12 13v5M9.5 15.5h5" />
  </I>
);
export const CoinsI = (p: P) => (
  <I {...p}>
    <ellipse cx="9" cy="7" rx="5.5" ry="2.5" />
    <path d="M3.5 7v4c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5V7M3.5 11v4c0 1.4 2.5 2.5 5.5 2.5M14.5 12.5c3 0 6 1 6 2.5v3c0 1.4-2.7 2.5-6 2.5s-6-1.1-6-2.5v-3" />
  </I>
);
export const BagI = (p: P) => (
  <I {...p}>
    <rect x="4" y="7.5" width="16" height="13" rx="3" />
    <path d="M9 7.5V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5v2M8 20.5V7.5M16 20.5V7.5" />
  </I>
);
export const IdCardI = (p: P) => (
  <I {...p}>
    <rect x="3" y="5" width="18" height="14" rx="3" />
    <circle cx="9" cy="11" r="2" />
    <path d="M6 16c.6-1.4 1.7-2 3-2s2.4.6 3 2M14.5 10h4M14.5 13.5h4" />
  </I>
);
export const MapI = (p: P) => (
  <I {...p}>
    <path d="M9 4.5 3.5 6.5v13L9 17.5l6 2 5.5-2v-13L15 6.5z" />
    <path d="M9 4.5v13M15 6.5v13" />
  </I>
);
export const CheckBoxI = ({ on, ...p }: P & { on?: boolean }) => (
  <I {...p}>
    <rect x="4" y="4" width="16" height="16" rx="5" fill={on ? "currentColor" : "none"} />
    {on && <path d="m8 12.5 3 3 5-6" stroke="#fff" />}
  </I>
);
