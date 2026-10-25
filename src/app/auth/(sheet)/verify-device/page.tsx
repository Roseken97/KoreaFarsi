import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { safeNext } from "@/lib/auth/validation";
import { describeDevice } from "@/lib/devices/describe";
import { devicePlatform } from "@/lib/devices/limits";
import { deviceRequestInfo, getMyDevices } from "@/lib/devices/server";
import { getMessages } from "@/lib/i18n/server";
import { getMyLicence } from "@/lib/licences/server";
import { getCurrentUser } from "@/lib/supabase/server";
import { VerifyDeviceForm } from "./VerifyDeviceForm";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.devices.verify.metaTitle, robots: { index: false } };
}

/** The proxy sends a licensed account here from any browser its licence is not active on. */
export default async function VerifyDevicePage(props: PageProps<"/auth/verify-device">) {
  const [user, { next }] = await Promise.all([getCurrentUser(), props.searchParams]);
  if (!user) redirect("/auth/login");
  const target = safeNext(typeof next === "string" ? next : null);
  const [licence, devices, { userAgent }] = await Promise.all([getMyLicence(), getMyDevices(), deviceRequestInfo()]);
  if (!licence) redirect(target);

  return (
    <VerifyDeviceForm
      next={target}
      holderName={licence.holder_name}
      revoked={licence.status !== "active"}
      thisDevice={describeDevice(userAgent)}
      maxDevices={licence.max_devices}
      platformMode={licence.platform_mode}
      thisPlatform={devicePlatform(userAgent)}
      activeDevices={devices.map((d) => describeDevice(d.user_agent))}
    />
  );
}
