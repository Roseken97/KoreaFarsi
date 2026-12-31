import type { ReactNode } from "react";
import "./notice.css";

export function NoticeToast({ children, className = "", tone = "info" }: {
  children: ReactNode; className?: string; tone?: "info" | "locked";
}) {
  return <div role="status" className={`kf-notice-toast ${className}`} data-tone={tone}>
    <span aria-hidden="true" className="kf-notice-toast-icon">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {tone === "locked" ? <><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></> : <><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></>}
      </svg>
    </span>
    <span dir="auto">{children}</span>
  </div>;
}
