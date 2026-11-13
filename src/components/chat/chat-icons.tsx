import type { ReactNode, SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };
function I({ size = 22, children, ...p }: P & { children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
      {children}
    </svg>
  );
}
export const BackI = (p: P) => <I {...p}><path d="m15 5-7 7 7 7" /></I>;
export const SpeakerI = (p: P) => <I {...p}><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" /><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" /></I>;
export const MoreI = (p: P) => <I {...p}><circle cx="5.5" cy="12" r="1.3" fill="currentColor" /><circle cx="12" cy="12" r="1.3" fill="currentColor" /><circle cx="18.5" cy="12" r="1.3" fill="currentColor" /></I>;
export const PlusI = (p: P) => <I {...p}><path d="M12 5v14M5 12h14" /></I>;
export const SendI = (p: P) => <I {...p}><path d="M5 12h13M13 6l6 6-6 6" /></I>;
export const ChatBubbleI = (p: P) => <I {...p}><path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-7l-4 3v-3H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5z" /><path d="M8 10.5h.01M12 10.5h.01M16 10.5h.01" /></I>;
export const BookI = (p: P) => <I {...p}><path d="M3.5 5.5C6 4.5 9 4.5 12 6.5c3-2 6-2 8.5-1v13c-2.5-1-5.5-1-8.5.5-3-1.5-6-1.5-8.5-.5z" /><path d="M12 6.5v13" /></I>;
export const LayersI = (p: P) => <I {...p}><path d="m12 3 9 5-9 5-9-5z" /><path d="m3 12.5 9 5 9-5M3 16.5l9 5 9-5" /></I>;
export const CopyI = (p: P) => <I {...p}><rect x="8.5" y="8.5" width="11" height="11" rx="2.5" /><path d="M15.5 8.5V6A2.5 2.5 0 0 0 13 3.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5" /></I>;
export const ShareI = (p: P) => <I {...p}><circle cx="18" cy="5.5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="18.5" r="2.5" /><path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1" /></I>;
export const BookmarkI = (p: P) => <I {...p}><path d="M6.5 3.5h11v17l-5.5-4-5.5 4z" /></I>;
export const ThumbUpI = (p: P) => <I {...p}><path d="M7 11v9H4.5v-9zM7 11l4-7.5c1.5 0 2.5 1 2.3 2.8L13 10h6a2 2 0 0 1 2 2.3l-1.2 6.2A2.5 2.5 0 0 1 17.3 21H7" /></I>;
export const ThumbDownI = (p: P) => <I {...p}><path d="M17 13V4h2.5v9zM17 13l-4 7.5c-1.5 0-2.5-1-2.3-2.8L11 14H5a2 2 0 0 1-2-2.3l1.2-6.2A2.5 2.5 0 0 1 6.7 3H17" /></I>;
export const MicI = (p: P) => <I {...p}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" /></I>;
export const MenuI = (p: P) => <I {...p}><path d="M4 7h16M4 12h16M4 17h16" /></I>;
export const InfoI = (p: P) => <I {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5M12 7.8h.01" /></I>;
export const DoubleCheckI = (p: P) => <I {...p}><path d="m2.5 12.5 4 4 8-9M10.5 15.5l1 1 8-9" /></I>;
export const RefreshI = (p: P) => <I {...p}><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4h-4" /></I>;
/** A filled purple circle with a white tick, for the answer's checklist. */
export const CheckDot = ({ size = 22 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="11" fill="#8b5cf6" />
    <path d="m7.5 12.3 3 3 6-6.3" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export const PlaneI = (p: P) => <I {...p}><path d="M21 3 10 14M21 3l-7 18-4-7-7-4z" /></I>;
export const SlidersI = (p: P) => <I {...p}><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></I>;
