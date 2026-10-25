import type { Metadata } from "next";
import { APP_HOST, installUrl } from "@/lib/host";
import { NOINDEX } from "@/lib/seo";
import { ContinueToApp } from "./ContinueToApp";

export const metadata: Metadata = { title: "KoreaFarsi", robots: NOINDEX };

/**
 * Where apps installed from the website before the split land (their start address /launch is sent here). Inside that
 * old installed app it opens the new app in the same window, so nothing has to be removed or reinstalled; in a normal
 * browser tab it goes to the install page as "Update the app".
 */
export default function ContinuePage() {
  const appHome = `${process.env.NODE_ENV === "production" ? "https" : "http"}://${APP_HOST}/home`;
  return <ContinueToApp appHome={appHome} install={installUrl(true) ?? "/app"} />;
}
