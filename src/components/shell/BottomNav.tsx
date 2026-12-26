"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/lib/i18n/client";
import { NAV_ITEMS, isActive } from "./nav-items";
import { approvedNavArt, approvedNavColors } from "./approved-nav-art";

export function BottomNav() {
  const pathname = usePathname();
  const { m } = useI18n();
  if (/^\/courses\/[^/]+\/lessons\/[^/]+\/practice/.test(pathname)) return null;
  if (pathname === "/ai-hub" || pathname.startsWith("/ai-hub/")) return null;

  return (
    <nav aria-label={m.nav.label} className="pb-safe fixed inset-x-0 bottom-0 z-40 mx-auto max-w-app px-3 pb-3">
      <ul className="grid grid-cols-5 items-end gap-0.5 rounded-[23px] border border-[#eceaf2] bg-white/95 px-1 pt-2.5 pb-2 shadow-[0_8px_24px_#2e315123,0_2px_5px_#3029480d] backdrop-blur-xl">
        {NAV_ITEMS.map(({ href, labelKey }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href} className="min-w-0">
              <Link
                href={href}
                prefetch={href === "/planner" ? false : undefined}
                aria-current={active ? "page" : undefined}
                className="relative flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet"
                style={{ color: "#737589" }}
              >
                <span className="grid size-6 place-items-center" style={{ color: active ? approvedNavColors[labelKey] : "#737589" }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: approvedNavArt[labelKey] }} />
                <span className="whitespace-nowrap">{m.nav[labelKey]}</span>
                <span aria-hidden="true" className={`absolute -bottom-1 h-[3px] w-[13px] rounded-full ${active ? "" : "invisible"}`} style={{ backgroundColor: approvedNavColors[labelKey] }} />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
