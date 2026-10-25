"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { SiteAdminNav } from "./SiteAdminNav";

const SHEET = "rounded-[28px] bg-white p-5 text-base leading-normal text-ink shadow-lift sm:p-8";

/**
 * The light sheet the app's pages sit on inside the website frame. Admin pages get the desktop layout: the admin
 * sidebar next to a wide sheet, where the pages' phone-width caps (max-w-lg … max-w-4xl on their outer two levels)
 * are lifted and the app's own section tab strips are hidden (globals.css, [data-site-admin]).
 */
export function SiteAppShell({ children }: { children: ReactNode }) {
  const admin = usePathname().startsWith("/admin");
  if (!admin) {
    return (
      <div className="mx-auto w-full max-w-[1100px] px-4 pt-8 pb-20 sm:px-6">
        <div className={SHEET}>{children}</div>
      </div>
    );
  }
  return (
    <div className="mx-auto w-full max-w-[1360px] px-4 pt-8 pb-20 sm:px-6 lg:flex lg:items-start lg:gap-6">
      <SiteAdminNav />
      <div data-site-admin className={`min-w-0 flex-1 ${SHEET} lg:p-10 [&>*]:max-w-none! [&>*>*]:max-w-none!`}>
        {children}
      </div>
    </div>
  );
}
