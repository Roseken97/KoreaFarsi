import type { ReactNode } from "react";
import { SiteAppShell } from "./SiteAppShell";
import { SitePage } from "./SitePage";

/**
 * The app's account, support, licence and admin pages as they appear on the website host: the website's header,
 * background and footer around the page, the page itself on a light sheet, and for admin pages a desktop layout
 * with a sidebar. Same pages, same data as in the app; only the frame differs (see lib/host.ts).
 */
export function SiteAppFrame({ children }: { children: ReactNode }) {
  return (
    <SitePage>
      <SiteAppShell>{children}</SiteAppShell>
    </SitePage>
  );
}
