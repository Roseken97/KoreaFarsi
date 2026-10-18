import type { Metadata } from "next";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { describeDevice } from "@/lib/devices/describe";
import { DEVICE_REPLACEMENTS, DEVICE_SLOTS } from "@/lib/devices/limits";
import { deviceRequestInfo, getMyDevices } from "@/lib/devices/server";
import { fmt, formatNumber } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/server";
import { DeviceList } from "./DeviceList";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.devices.page.metaTitle };
}

/** The account's device seats (the "licence"): which browsers hold one, and how many changes are left this month. */
export default async function DevicesPage() {
  const [{ m, locale }, { devices, replacementsUsed }, { deviceId }] = await Promise.all([getMessages(), getMyDevices(), deviceRequestInfo()]);
  const t = m.devices.page;
  const dateFmt = (iso: string) => new Date(iso).toLocaleDateString(locale === "fa" ? "fa-IR" : "en-US");

  return (
    <div className="animate-fade-up max-w-lg">
      <SubPageHeader title={t.title} backHref="/account" backLabel={m.account.title} />
      <p className="mb-4 text-sm leading-6 text-ink-soft">{fmt(t.intro, { slots: formatNumber(DEVICE_SLOTS, locale) })}</p>
      <ul className="mb-4 flex flex-wrap gap-2 text-xs font-semibold">
        <li className="rounded-full bg-sage-soft px-3 py-1.5 text-teal-deep">
          {fmt(t.seats, { used: formatNumber(devices.length, locale), slots: formatNumber(DEVICE_SLOTS, locale) })}
        </li>
        <li className="rounded-full bg-cream-deep px-3 py-1.5 text-ink">
          {fmt(t.changesLeft, { left: formatNumber(Math.max(0, DEVICE_REPLACEMENTS - replacementsUsed), locale) })}
        </li>
      </ul>
      <DeviceList
        devices={devices.map((d) => ({
          id: d.id,
          label: describeDevice(d.user_agent),
          added: fmt(t.added, { date: dateFmt(d.created_at) }),
          lastSeen: fmt(t.lastSeen, { date: dateFmt(d.last_seen_at) }),
          current: d.device_id === deviceId,
        }))}
      />
    </div>
  );
}
