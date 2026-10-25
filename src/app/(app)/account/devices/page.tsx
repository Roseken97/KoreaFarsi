import type { Metadata } from "next";
import { ShieldIcon } from "@/components/icons";
import { SubPageHeader } from "@/components/shell/SubPageHeader";
import { ListGroup } from "@/components/ui/ListRow";
import { CONTACT, CONTACT_LINKS } from "@/config/contact";
import { describeDevice } from "@/lib/devices/describe";
import { licenceLimitText } from "@/lib/devices/limits";
import { deviceRequestInfo, getMyDevices } from "@/lib/devices/server";
import { fmt } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/server";
import { getMyLicence } from "@/lib/licences/server";
import { CopyButton } from "@/components/ui/CopyButton";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getMessages();
  return { title: m.devices.page.metaTitle };
}

/** The account's licence: who it is issued to, its code, and the device(s) it is active on. */
export default async function LicencePage() {
  const [{ m, locale }, licence, devices, { deviceId }] = await Promise.all([getMessages(), getMyLicence(), getMyDevices(), deviceRequestInfo()]);
  const t = m.devices.page;
  const dateFmt = (iso: string) => new Date(iso).toLocaleDateString(locale === "fa" ? "fa-IR" : "en-US");

  return (
    <div className="animate-fade-up max-w-lg">
      <SubPageHeader title={t.title} backHref="/account" backLabel={m.account.title} />
      {!licence ? (
        <p className="rounded-card border border-dashed border-line p-6 text-sm leading-6 text-ink-soft">{t.none}</p>
      ) : (
        <>
          <p className="mb-4 text-sm leading-6 text-ink-soft">{fmt(t.intro, { limit: licenceLimitText(m, licence.max_devices, licence.platform_mode) })}</p>
          <dl className="mb-4 grid gap-3 rounded-card bg-surface p-4 shadow-soft text-sm">
            <div>
              <dt className="text-xs text-ink-soft">{t.holder}</dt>
              <dd className="font-semibold text-ink">{licence.holder_name}</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-soft">{t.code}</dt>
              <dd className="flex items-center justify-between gap-3">
                <span className="font-mono font-semibold tracking-wide text-ink" dir="ltr">
                  {licence.code}
                </span>
                <CopyButton value={licence.code} label={m.common.copyText} copiedLabel={m.common.copiedText} />
              </dd>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-3">
              <div>
                <dt className="text-xs text-ink-soft">{t.status}</dt>
                <dd className={`font-semibold ${licence.status === "active" ? "text-teal-deep" : "text-danger"}`}>{t.statusLabel[licence.status]}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-soft">{t.issued}</dt>
                <dd className="font-semibold text-ink">{dateFmt(licence.issued_at)}</dd>
              </div>
            </div>
          </dl>
          <p className="mb-2 text-xs font-semibold text-ink-soft">{fmt(t.devicesUsed, { used: String(devices.length), max: String(licence.max_devices) })}</p>
          {devices.length > 0 && (
            <ListGroup>
              {devices.map((device) => (
              <li key={device.id} className="flex items-center gap-3 px-4 py-3.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-cream-deep text-ink">
                  <ShieldIcon width={20} height={20} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="flex items-center gap-2 font-semibold text-ink">
                    {describeDevice(device.user_agent) || t.unknown}
                    {device.platform && <span className="rounded-full bg-cream-deep px-2 py-0.5 text-[11px] text-ink-soft">{m.devices.platform[device.platform]}</span>}
                    {device.device_id === deviceId && <span className="rounded-full bg-sage-soft px-2 py-0.5 text-[11px] text-teal-deep">{t.thisDevice}</span>}
                  </span>
                  <span className="text-xs text-ink-soft">
                    {fmt(t.added, { date: dateFmt(device.created_at) })} · {fmt(t.lastSeen, { date: dateFmt(device.last_seen_at) })}
                  </span>
                </span>
              </li>
              ))}
            </ListGroup>
          )}
          <p className="mt-4 text-sm leading-6 text-ink-soft">{t.changeDevice}</p>
          <p className="mt-2 flex gap-4 text-sm font-semibold">
            {CONTACT.telegram && (
              <a href={CONTACT_LINKS.telegram(CONTACT.telegram)} target="_blank" rel="noreferrer" className="text-violet-deep hover:underline">
                Telegram
              </a>
            )}
            {CONTACT.email && (
              <a href={CONTACT_LINKS.email(CONTACT.email)} className="text-violet-deep hover:underline">
                {CONTACT.email}
              </a>
            )}
          </p>
        </>
      )}
    </div>
  );
}
