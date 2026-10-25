import type { ReactNode } from "react";
import { SitePage } from "./SitePage";

/**
 * The app's account, support, licence and admin pages as they appear on the website host: the website's
 * header, background and footer around the page, with the page itself on a wide light sheet. Same pages,
 * same data as in the app; only the frame differs (see lib/host.ts).
 */
export function SiteAppFrame({ children }: { children: ReactNode }) {
  return (
    <SitePage>
      <div className="mx-auto w-full max-w-[1100px] px-4 pt-8 pb-20 sm:px-6">
        <div className="rounded-[28px] bg-white p-5 text-base leading-normal text-ink shadow-lift sm:p-8">{children}</div>
      </div>
    </SitePage>
  );
}
