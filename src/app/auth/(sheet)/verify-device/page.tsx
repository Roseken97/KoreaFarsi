import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { safeNext } from "@/lib/auth/validation";
import { describeDevice } from "@/lib/devices/describe";
import { getMyDevices } from "@/lib/devices/server";
import { getMessages } from "@/lib/i18n/server";
import { getCurrentUser } from "@/lib/supabase/server";
import { VerifyDeviceForm } from "./VerifyDeviceForm";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.devices.verify.metaTitle, robots: { index: false } };
}

/** The proxy sends a signed-in browser here when it holds no device seat on the account. */
export default async function VerifyDevicePage(props: PageProps<"/auth/verify-device">) {
  const [user, { next }] = await Promise.all([getCurrentUser(), props.searchParams]);
  if (!user?.email) redirect("/auth/login");
  const { devices, replacementsUsed } = await getMyDevices();

  return (
    <VerifyDeviceForm
      email={user.email}
      next={safeNext(typeof next === "string" ? next : null)}
      devices={devices.map((d) => ({ id: d.id, label: describeDevice(d.user_agent), lastSeenAt: d.last_seen_at }))}
      replacementsUsed={replacementsUsed}
    />
  );
}
