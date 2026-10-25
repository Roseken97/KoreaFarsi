import type { Metadata } from "next";
import { getMessages } from "@/lib/i18n/server";
import { NOINDEX } from "@/lib/seo";
import { getCurrentUser } from "@/lib/supabase/server";
import { InstallScreen } from "./InstallScreen";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.installScreen.titleInstall, robots: NOINDEX };
}

/** Accounts made before the website/app split already had the old app: for them this page is an update. */
const SPLIT_AT = "2026-10-25T09:00:00Z";

/**
 * The one place the app is installed (on the app host; the website and the app send everyone here). "Update the app"
 * for people moving from the old app (?update=1, or an account older than the split), "Install the app" otherwise.
 * The button opens the device's own install window on the first tap.
 */
export default async function InstallPage(props: PageProps<"/install">) {
  const [{ update }, user] = await Promise.all([props.searchParams, getCurrentUser()]);
  const isUpdate = update === "1" || Boolean(user && user.created_at < SPLIT_AT);
  return <InstallScreen mode={isUpdate ? "update" : "install"} />;
}
