import { headers } from "next/headers";
import { AppFrame } from "@/components/shell/AppFrame";
import { BottomNav } from "@/components/shell/BottomNav";
import { UpdatePrompt } from "@/components/shell/UpdatePrompt";
import { PageTransition } from "@/components/motion/PageTransition";
import { SiteAppFrame } from "@/components/site/SiteAppFrame";
import { CartProvider } from "@/lib/bookstore/cart";
import { hostShell } from "@/lib/host";
import { LockedLinksServer } from "@/components/locks/LockedLinksServer";

export default async function AppShellLayout({ children }: LayoutProps<"/">) {
  // On the website host these pages get the website's frame instead of the phone shell (lib/host.ts).
  if (hostShell((await headers()).get("host")) === "site")
    return (
      <SiteAppFrame>
        {children}
        <LockedLinksServer />
      </SiteAppFrame>
    );
  return (
    <CartProvider>
      <AppFrame>
        <main className="kf-approved-main min-w-0 overflow-x-clip px-4 pt-6 pb-32">
          <PageTransition>{children}</PageTransition>
        </main>
        <BottomNav />
        <UpdatePrompt />
        <LockedLinksServer />
      </AppFrame>
    </CartProvider>
  );
}
