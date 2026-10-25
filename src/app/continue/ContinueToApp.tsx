"use client";

import { useEffect } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { isInstalledApp } from "@/lib/install-client";

/** Decides in the browser, where the display mode is known: installed old app → the new app; browser tab → install page. */
export function ContinueToApp({ appHome, install }: { appHome: string; install: string }) {
  useEffect(() => {
    window.location.replace(isInstalledApp() ? appHome : install);
  }, [appHome, install]);

  return (
    <main className="grid min-h-dvh place-items-center bg-[#140E26]">
      <div className="flex flex-col items-center gap-5">
        <LogoMark size={84} priority />
        <span className="size-7 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-hidden="true" />
      </div>
    </main>
  );
}
