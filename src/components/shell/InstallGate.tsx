"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { InstallCta } from "@/components/homepage/InstallCta";
import { useI18n } from "@/lib/i18n/client";

/** Display modes an installed app runs in (desktop installs can be standalone, minimal-ui or window-controls-overlay). */
const INSTALLED_QUERIES = ["(display-mode: standalone)", "(display-mode: fullscreen)", "(display-mode: minimal-ui)", "(display-mode: window-controls-overlay)"];

function isInstalledApp() {
  const nav = navigator as Navigator & { standalone?: boolean };
  return INSTALLED_QUERIES.some((q) => window.matchMedia(q).matches) || Boolean(nav.standalone) || document.referrer.startsWith("android-app://");
}

function subscribe(onChange: () => void) {
  const lists = INSTALLED_QUERIES.map((q) => window.matchMedia(q));
  lists.forEach((l) => l.addEventListener("change", onChange));
  return () => lists.forEach((l) => l.removeEventListener("change", onChange));
}

/** Paths that must work in a normal tab: the sign-in callback has to finish before anything else. */
const OPEN_PATHS = ["/auth/callback"];

/**
 * On the app host, a browser tab shows this full-screen "install the app" page instead of the app; the installed
 * app (and nothing else) gets through. This is a front-end gate, not a security boundary: access to the data
 * itself is still decided by sign-in, licences and the database. It is only rendered when the server says so
 * (lib/host.ts installGateHost) and shows nothing until the display mode is known, so the installed app never flashes it.
 */
export function InstallGate({ enabled }: { enabled: boolean }) {
  const { m } = useI18n();
  const pathname = usePathname();
  // undefined on the server and during hydration, then the real answer.
  const installed = useSyncExternalStore(subscribe, isInstalledApp, () => undefined);
  if (!enabled || installed !== false || OPEN_PATHS.some((p) => pathname.startsWith(p))) return null;

  const t = m.installGate;
  return (
    <div role="dialog" aria-modal="true" aria-label={t.title} className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-5 overflow-y-auto bg-[#140E26] px-6 py-10 text-center text-[#F4EEFF]">
      <LogoMark size={72} priority />
      <h1 className="m-0 text-3xl font-black text-white">{t.title}</h1>
      <p className="m-0 max-w-md text-base leading-8 text-[#C9BEE3]">{t.body}</p>
      <InstallCta
        label={m.homepage.hero.download}
        iosTitle={m.homepage.hero.iosTitle}
        iosInstructions={m.marketing.hero.install.iosInstructions}
        closeLabel={m.homepage.hero.close}
        unavailable={<p className="m-0 max-w-md rounded-2xl border border-white/15 bg-white/[0.06] p-4 text-sm leading-7 text-[#E4DAF7]">{t.unsupported}</p>}
      />
      <p className="m-0 max-w-md text-sm leading-7 text-[#A99FC4]">{t.already}</p>
      <Link href={`${process.env.NEXT_PUBLIC_SITE_URL ?? "https://koreafarsi.ir"}/app`} className="text-sm font-bold text-[#6FF3EE] hover:underline">
        {t.website}
      </Link>
    </div>
  );
}
