import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";

/**
 * Screen header: action icons at the start, logo at the end (logo alone at the start when there are no actions).
 * The app is phone-width on every device, so the logo always shows.
 */
export function PageHeader({ actions }: { actions?: ReactNode }) {
  return (
    // With actions: the icons sit at the start (right in Persian) and the logo at the end; without, the logo leads.
    <header className="mb-6 flex items-center justify-between gap-4">
      {actions && <div className="flex items-center gap-2">{actions}</div>}
      <Link href="/home" aria-label="KoreaFarsi">
        <Logo size={34} />
      </Link>
    </header>
  );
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
