import type { ReactNode, SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };

function I({ size = 22, children, ...p }: P & { children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
      {children}
    </svg>
  );
}

export const MicI = (p: P) => (
  <I {...p}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6" />
  </I>
);
export const SearchI = (p: P) => (
  <I {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m20 20-4.2-4.2" />
  </I>
);
export const ListI = (p: P) => (
  <I {...p}>
    <path d="M9 6h11M9 12h11M9 18h11" />
    <circle cx="4.5" cy="6" r="1" fill="currentColor" />
    <circle cx="4.5" cy="12" r="1" fill="currentColor" />
    <circle cx="4.5" cy="18" r="1" fill="currentColor" />
  </I>
);
export const LayersI = (p: P) => (
  <I {...p}>
    <path d="M12 3 3 8l9 5 9-5-9-5z" />
    <path d="m3 13 9 5 9-5" />
  </I>
);
export const CapI = (p: P) => (
  <I {...p}>
    <path d="M2.5 9 12 4.5 21.5 9 12 13.5 2.5 9z" />
    <path d="M6.5 11v4.5c0 1.4 2.5 2.8 5.5 2.8s5.5-1.4 5.5-2.8V11M21.5 9v5" />
  </I>
);
export const HangulI = (p: P) => (
  <I {...p}>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <text x="12" y="16.3" textAnchor="middle" fontSize="10" fontWeight="800" fill="currentColor" stroke="none" fontFamily="'Noto Sans KR',sans-serif">
      가
    </text>
  </I>
);
export const HeartI = ({ filled, ...p }: P & { filled?: boolean }) => (
  <I {...p} fill={filled ? "currentColor" : "none"}>
    <path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z" />
  </I>
);
export const LanternI = (p: P) => (
  <I {...p}>
    <path d="M12 2.5v2M8.5 4.5h7l1.5 2H7z" />
    <path d="M7.5 6.5c-1 4-1 7 0 10h9c1-3 1-6 0-10" />
    <path d="M8.5 16.5h7l-1 2h-5zM12 18.5V21" />
  </I>
);
export const BriefcaseI = (p: P) => (
  <I {...p}>
    <rect x="3" y="7" width="18" height="13" rx="3" />
    <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18M11 12.5v2h2v-2" />
  </I>
);
export const StarI = (p: P) => (
  <svg width={p.size ?? 22} height={p.size ?? 22} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
  </svg>
);
export const FlameI = (p: P) => (
  <svg width={p.size ?? 22} height={p.size ?? 22} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12.5 2.5c.6 3.3-1.5 5.1-3 6.8C8 11 7 12.6 7 15a5 5 0 0 0 10 0c0-2-.8-3.4-1.8-4.6-.2 1.3-.9 2.2-1.9 2.6.7-3.4-.2-7.2-.8-10.5z" />
  </svg>
);
export const ClockI = (p: P) => (
  <I {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </I>
);
export const BookmarkI = ({ filled, ...p }: P & { filled?: boolean }) => (
  <I {...p} fill={filled ? "currentColor" : "none"}>
    <path d="M6.5 3.5h11v17l-5.5-4-5.5 4z" />
  </I>
);
export const CrownI = (p: P) => (
  <svg width={p.size ?? 22} height={p.size ?? 22} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M3 8.5 7.5 12 12 5l4.5 7L21 8.5 19 19H5z" />
  </svg>
);
export const CartI = (p: P) => (
  <I {...p}>
    <path d="M3 4h2l2.2 10.5h10.6L20 7H6.2" />
    <circle cx="9" cy="19" r="1.4" />
    <circle cx="17" cy="19" r="1.4" />
  </I>
);
export const DownloadI = (p: P) => (
  <I {...p}>
    <path d="M12 4v11M7 10.5l5 5 5-5M4.5 19.5h15" />
  </I>
);
export const ShareI = (p: P) => (
  <I {...p}>
    <circle cx="18" cy="5.5" r="2.5" />
    <circle cx="6" cy="12" r="2.5" />
    <circle cx="18" cy="18.5" r="2.5" />
    <path d="M8.2 10.8 15.8 6.7M8.2 13.2l7.6 4.1" />
  </I>
);
export const PlaylistAddI = (p: P) => (
  <I {...p}>
    <path d="M4 6h12M4 11h12M4 16h7M18 13v7M14.5 16.5h7" />
  </I>
);
export const MoreI = (p: P) => (
  <svg width={p.size ?? 22} height={p.size ?? 22} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <circle cx="5" cy="12" r="1.8" />
    <circle cx="12" cy="12" r="1.8" />
    <circle cx="19" cy="12" r="1.8" />
  </svg>
);
export const BackI = (p: P) => (
  <I {...p} className={`rtl:-scale-x-100 ${p.className ?? ""}`}>
    <path d="M15 5.5 8.5 12l6.5 6.5" />
  </I>
);
export const ChevronI = (p: P) => (
  <I {...p} className={`rtl:-scale-x-100 ${p.className ?? ""}`}>
    <path d="m9 6 6 6-6 6" />
  </I>
);
export const CheckI = (p: P) => (
  <I {...p}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </I>
);
export const PlusI = (p: P) => (
  <I {...p}>
    <path d="M12 5v14M5 12h14" />
  </I>
);
export const MoonI = (p: P) => (
  <I {...p}>
    <path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10z" />
  </I>
);
export const CcI = (p: P) => (
  <I {...p}>
    <rect x="3" y="5" width="18" height="14" rx="3.5" />
    <path d="M10.5 10.2a2.4 2.4 0 1 0 0 3.6M17 10.2a2.4 2.4 0 1 0 0 3.6" />
  </I>
);
export const ExpandI = (p: P) => (
  <I {...p}>
    <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
  </I>
);
export const VerifiedI = (p: P) => (
  <svg width={p.size ?? 18} height={p.size ?? 18} viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#4f7cff" stroke="#fff" strokeWidth="2" />
    <path d="m7.5 12.3 3 3 6-6.3" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export const VideoI = (p: P) => (
  <I {...p}>
    <rect x="3" y="5" width="18" height="14" rx="3.5" />
    <path d="m10 9.5 5 2.5-5 2.5z" fill="currentColor" />
  </I>
);
export const HeadphonesI = (p: P) => (
  <I {...p}>
    <path d="M4 15v-3a8 8 0 0 1 16 0v3" />
    <rect x="3" y="14" width="4.5" height="6.5" rx="2" />
    <rect x="16.5" y="14" width="4.5" height="6.5" rx="2" />
  </I>
);
export const TrashI = (p: P) => (
  <I {...p}>
    <path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13" />
  </I>
);
export const PencilI = (p: P) => (
  <I {...p}>
    <path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17z" />
  </I>
);
