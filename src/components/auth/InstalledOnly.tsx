"use client";

import Link from "next/link";
import { useSyncExternalStore, type ReactNode } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { useI18n } from "@/lib/i18n/client";
import type { InstallPromptMode } from "@/lib/host";
import { isInstalledApp, subscribeDisplayMode } from "@/lib/install-client";

/**
 * Sign-up and log-in happen only inside the installed app. On the app host, a browser tab (not the installed
 * app) sees the install card instead of the form. Other hosts and single-host setups (mode "off") are unchanged.
 * Only a tab known to be a browser is blocked: while the display mode is still unknown, the form renders.
 *
 * This is a product gate, not a security boundary: the sign-in API is public and a browser can call it directly.
 */
export function InstalledOnly({ mode, children }: { mode: InstallPromptMode; children: ReactNode }) {
  const { m } = useI18n();
  const installed = useSyncExternalStore(subscribeDisplayMode, isInstalledApp, () => undefined);

  if (mode === "off" || installed !== false) return <>{children}</>;

  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-5 px-2 text-center">
      <LogoMark size={56} />
      <h1 className="m-0 font-display text-[26px] font-bold text-ink">{m.installGate.title}</h1>
      <p className="m-0 max-w-xs text-[15px] leading-7 text-ink-soft">{m.installGate.body}</p>
      <Link
        href="/install"
        className="inline-flex h-14 w-full max-w-xs items-center justify-center rounded-full bg-ink text-[15px] font-semibold text-white shadow-[0_14px_28px_-12px_rgb(30_35_64/0.6)]"
      >
        {m.installScreen.install}
      </Link>
      <p className="m-0 max-w-xs text-sm leading-6 text-ink-faint">{m.installGate.already}</p>
    </section>
  );
}
