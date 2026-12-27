"use client";

import { useEffect } from "react";

/** Refresh an installed app when production starts serving a newer deployment. */
export function DeploymentVersionCheck({ initialVersion }: { initialVersion: string }) {
  useEffect(() => {
    if (!initialVersion) return;
    let checking = false;
    async function check() {
      if (checking || document.visibilityState !== "visible") return;
      checking = true;
      try {
        const response = await fetch("/api/deployment-version", { cache: "no-store" });
        if (!response.ok) return;
        const { version } = await response.json() as { version?: string };
        if (!version || version === initialVersion) return;
        const key = "kf-reload-version";
        if (sessionStorage.getItem(key) === version) return;
        sessionStorage.setItem(key, version);
        window.location.reload();
      } catch {
        // Offline users continue with their current app until connectivity returns.
      } finally {
        checking = false;
      }
    }
    const onVisible = () => { if (document.visibilityState === "visible") void check(); };
    document.addEventListener("visibilitychange", onVisible);
    const interval = window.setInterval(() => void check(), 60_000);
    void check();
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(interval);
    };
  }, [initialVersion]);
  return null;
}
