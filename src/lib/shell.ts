import "server-only";
import { headers } from "next/headers";
import { hostShell, installPromptMode, installUrl, type InstallPromptMode } from "./host";

/** The app host's install address when this request is on the website host of a split deployment; null otherwise. */
export async function websiteInstallUrl(): Promise<string | null> {
  return hostShell((await headers()).get("host")) === "site" ? installUrl() : null;
}

/** How this request's browser tab is asked to install the app (lib/host.ts installPromptMode). */
export async function requestInstallPromptMode(): Promise<InstallPromptMode> {
  return installPromptMode((await headers()).get("host"));
}
