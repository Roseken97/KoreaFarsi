"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { LogoMark } from "@/components/brand/Logo";
import { useI18n } from "@/lib/i18n/client";
import { isIOS, isInAppBrowser, isInstalledApp, promptInstall, subscribeDisplayMode } from "@/lib/install-client";


type Step = "ready" | "waiting" | "done" | "ios" | "inApp" | "unavailable";

/** One big button: it opens the device's install window (Chrome/Edge), or shows the two iPhone steps, or explains what to do in an in-app browser. */
export function InstallScreen({ mode }: { mode: "install" | "update" }) {
  const { m } = useI18n();
  const t = m.installScreen;
  const installed = useSyncExternalStore(subscribeDisplayMode, isInstalledApp, () => false);
  const [step, setStep] = useState<Step>("ready");
  const [copied, setCopied] = useState(false);
  const update = mode === "update";

  useEffect(() => {
    const onInstalled = () => setStep("done");
    window.addEventListener("kf-installed", onInstalled);
    return () => window.removeEventListener("kf-installed", onInstalled);
  }, []);

  async function install() {
    if (isInAppBrowser()) return setStep("inApp");
    if (isIOS()) return setStep("ios");
    setStep("waiting");
    const outcome = await promptInstall();
    setStep(outcome === "accepted" ? "done" : outcome === "dismissed" ? "ready" : "unavailable");
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      // Clipboard blocked: the address bar still has the link.
    }
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-[#140E26] px-6 py-12 text-center text-[#F4EEFF]">
      <LogoMark size={84} priority />
      <h1 className="m-0 text-[clamp(26px,6vw,34px)] font-black text-white">{update ? t.titleUpdate : t.titleInstall}</h1>

      {installed ? (
        <>
          <p className="m-0 max-w-md text-base leading-8 text-[#C9BEE3]">{t.installed}</p>
          <Link href="/home" className="rounded-full bg-[#34D399] px-8 py-3.5 text-lg font-black text-[#052E1C]">
            {t.open}
          </Link>
        </>
      ) : step === "done" ? (
        <>
          <p className="m-0 max-w-md text-base leading-8 text-[#C9BEE3]">{t.done}</p>
          {update && <p className="m-0 max-w-md text-sm leading-7 text-[#A99FC4]">{t.removeOld}</p>}
          <Link href="/home" className="rounded-full border border-white/20 bg-white/[0.06] px-6 py-2.5 text-sm font-bold text-white">
            {t.open}
          </Link>
        </>
      ) : (
        <>
          <p className="m-0 max-w-md text-base leading-8 text-[#C9BEE3]">{update ? t.bodyUpdate : t.bodyInstall}</p>
          <button
            type="button"
            onClick={install}
            disabled={step === "waiting"}
            className="inline-flex min-h-[60px] items-center gap-3 rounded-full bg-[#34D399] px-10 text-[19px] font-black text-[#052E1C] shadow-[0_10px_30px_rgba(52,211,153,0.4)] transition hover:bg-[#4ADEA8] disabled:opacity-70"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 4v12M6 11l6 6 6-6M5 20h14" />
            </svg>
            {step === "waiting" ? t.waiting : update ? t.update : t.install}
          </button>

          {step === "ios" && (
            <div className="max-w-md rounded-2xl border border-white/15 bg-white/[0.06] p-5 text-start">
              <p className="m-0 font-extrabold text-white">{t.iosTitle}</p>
              <ol className="m-0 mt-2 list-decimal ps-5 text-[15px] leading-8 text-[#E4DAF7]">
                {t.iosSteps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </div>
          )}
          {step === "inApp" && (
            <div className="flex max-w-md flex-col items-center gap-3 rounded-2xl border border-[#FFB72B]/40 bg-[#FFB72B]/10 p-5">
              <p className="m-0 text-sm leading-7 text-[#FFE3A8]">{m.installGate.inApp}</p>
              <button type="button" onClick={copyLink} className="rounded-full bg-white/90 px-5 py-2 text-sm font-extrabold text-[#1C1336]">
                {copied ? t.copied : t.copyLink}
              </button>
            </div>
          )}
          {step === "unavailable" && <p className="m-0 max-w-md rounded-2xl border border-white/15 bg-white/[0.06] p-4 text-sm leading-7 text-[#E4DAF7]">{t.unavailable}</p>}
          {update && step === "ready" && <p className="m-0 max-w-md text-sm leading-7 text-[#A99FC4]">{t.removeOld}</p>}
        </>
      )}
    </main>
  );
}
