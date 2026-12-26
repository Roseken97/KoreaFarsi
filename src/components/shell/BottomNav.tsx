"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/lib/i18n/client";
import { NAV_ITEMS, isActive } from "./nav-items";
import { approvedNavArt, approvedNavColors } from "./approved-nav-art";
import "@/components/home/approved-home.css";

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
      <nav id="kf-approved-nav" aria-label={m.nav.label} className="kf-approved-nav">
        {NAV_ITEMS.map(({ href, labelKey }) => {
          const active = isActive(pathname, href);
          return (
            <Link key={href} href={href} prefetch={href === "/planner" ? false : undefined}
              aria-current={active ? "page" : undefined}
              className={`kf-approved-nav-item ${labelKey}`}
              style={{ color: active ? approvedNavColors[labelKey] : "#737589" }}>
              <span className="kf-approved-nav-svg" aria-hidden="true" dangerouslySetInnerHTML={{ __html: approvedNavArt[labelKey] }} />
              <span className="kf-nav-label">{m.nav[labelKey]}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
