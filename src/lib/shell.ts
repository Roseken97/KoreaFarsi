import "server-only";
import { headers } from "next/headers";
import { hostShell, installGateHost, installUrl } from "./host";

/** The app host's install address when this request is on the website host of a split deployment; null otherwise. */
export async function websiteInstallUrl(): Promise<string | null> {
  return hostShell((await headers()).get("host")) === "site" ? installUrl() : null;
}

/** True when this request is a browser tab on the app host that must install the app first. */
export async function needsInstallGate(): Promise<boolean> {
  return installGateHost((await headers()).get("host"));
}
