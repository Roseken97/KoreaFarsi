"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/lib/i18n/client";
import { NAV_ITEMS, isActive } from "./nav-items";
import { NAV_PALETTE, NavIcon3D } from "./NavIcon3D";
import "@/components/home/approved-home.css";
import "./compact-nav.css";

export function BottomNav() {
  const pathname = usePathname();
  const { m } = useI18n();
  // The approved phone design hides the five-tab bar on deep lesson, chat,
  // vocabulary, guide and notifications surfaces; main tabs retain their routes.
  if (/^\/courses\/[^/]+(?:\/|$)/.test(pathname)) return null;
  if (pathname === "/ai-hub" || pathname.startsWith("/ai-hub/")) return null;
  if (pathname === "/vocab" || pathname.startsWith("/vocab/") || pathname === "/notifications" || pathname.startsWith("/account/help/guide")) return null;

  return (
    <div className="kf-approved-nav-shell">
      <nav id="kf-approved-nav" aria-label={m.nav.label} className="kf-approved-nav kf-compact-nav">
        {NAV_ITEMS.map(({ href, labelKey }) => {
          const active = isActive(pathname, href);
          const content = <>
            <span className="kf-approved-nav-svg" aria-hidden="true"><NavIcon3D name={labelKey} active={active} size={24} compact /></span>
            <span className="kf-nav-label">{m.nav[labelKey]}</span>
          </>;
          const props = {
            "aria-current": active ? "page" as const : undefined,
            className: `kf-approved-nav-item ${labelKey}`,
            style: { color: active ? NAV_PALETTE[labelKey].deep : "#737589" },
          };
          // Planner depends on live account data. A document navigation avoids
          // reusing a stale App Router segment after a plan or session changes.
          return href === "/planner"
            ? <a key={href} href={href} {...props}>{content}</a>
            : <Link key={href} href={href} {...props}>{content}</Link>;
        })}
      </nav>
    </div>
  );
}
