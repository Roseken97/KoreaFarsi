import Link from "next/link";
import type { ReactNode } from "react";

/** Action icons on section pages; the approved layout reserves the wordmark for Home and auth. */
export function PageHeader({ actions }: { actions?: ReactNode }) {
  if (!actions) return null;
  return <header className="mb-6 flex items-center gap-2">{actions}</header>;
}

export function HeaderIconLink({ href, label, children, badge = false }: { href: string; label: string; children: ReactNode; badge?: boolean }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className={`relative grid size-10 place-items-center rounded-full border shadow-soft transition ${
        badge ? "border-danger/40 bg-danger-soft text-danger" : "border-line bg-surface text-ink-soft hover:text-ink"
      }`}
    >
      <span className={`grid place-items-center ${badge ? "kf-bell-ring" : ""}`}>{children}</span>
      {badge && (
        <span className="absolute end-1 top-1 flex size-2.5" aria-hidden="true">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-danger opacity-70 motion-reduce:animate-none" />
          <span className="relative inline-flex size-2.5 rounded-full bg-danger ring-2 ring-surface" />
        </span>
      )}
    </Link>
  );
}
